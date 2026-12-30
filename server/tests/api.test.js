import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { seedDatabase } from '../src/scripts/seed.js';

describe('HealthSphere Backend Test Suite', () => {
  beforeAll(async () => {
    process.env.USE_IN_MEMORY_DB = 'true';
    await connectDatabase();
    await seedDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  let doctorCookie = '';
  let hrCookie = '';
  let wasteCookie = '';

  describe('1. Authentication & Session Security', () => {
    it('rejects unauthenticated requests to protected endpoints', async () => {
      const res = await request(app).get('/api/employees');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid login credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'admin@healthsphere.local',
        password: 'WrongPassword123!',
      });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('authenticates Doctor successfully and sets HTTP-only cookie', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'doctor@healthsphere.local',
        password: 'Doctor123!',
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('doctor');

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      doctorCookie = cookies[0];
    });

    it('authenticates HR Manager successfully', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'hr@healthsphere.local',
        password: 'HrManager123!',
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('hr');

      const cookies = res.headers['set-cookie'];
      hrCookie = cookies[0];
    });

    it('authenticates Waste Staff successfully', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'waste@healthsphere.local',
        password: 'WasteStaff123!',
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('waste_staff');

      const cookies = res.headers['set-cookie'];
      wasteCookie = cookies[0];
    });
  });

  describe('2. Clinical Data Confidentiality & RBAC Separation', () => {
    it('allows Doctor to view confidential clinical observations', async () => {
      const res = await request(app)
        .get('/api/health-records')
        .set('Cookie', doctorCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);

      // Doctor sees full clinical observations
      const record = res.body.data[0];
      expect(record.clinicalObservations).toBeDefined();
    });

    it('redacts confidential clinical observations when viewed by HR Manager', async () => {
      const res = await request(app)
        .get('/api/health-records')
        .set('Cookie', hrCookie);

      // HR either has access to sanitized compliance records or is denied clinical notes
      if (res.status === 200) {
        const record = res.body.data[0];
        if (record) {
          expect(record.clinicalObservations).toBeUndefined();
          expect(record._clinicalNotesRedacted).toBe(true);
        }
      } else {
        expect(res.status).toBe(403);
      }
    });
  });

  describe('3. Biomedical Waste Sequential Lifecycle Enforcement', () => {
    it('blocks illegal skipping of lifecycle steps (cannot jump from generated to disposed directly)', async () => {
      // 1. Create a fresh generated waste record
      const createRes = await request(app)
        .post('/api/waste-records')
        .set('Cookie', wasteCookie)
        .send({
          category: 'yellow_infectious',
          description: 'Emergency ward swabs',
          sourceDepartment: 'Occupational Health Clinic',
          quantity: 5.5,
          unit: 'kg',
        });

      expect(createRes.status).toBe(201);
      const recordId = createRes.body.data._id;
      expect(createRes.body.data.currentStatus).toBe('generated');

      // 2. Attempt illegal transition directly to 'disposed'
      const illegalRes = await request(app)
        .post(`/api/waste-records/${recordId}/transition`)
        .set('Cookie', wasteCookie)
        .send({
          targetStatus: 'disposed',
          disposalDetails: { method: 'incineration', facilityName: 'Plant A' },
        });

      expect(illegalRes.status).toBe(400);
      expect(illegalRes.body.message).toMatch(/Cannot skip lifecycle steps/i);

      // 3. Perform correct next step: segregated
      const legalRes = await request(app)
        .post(`/api/waste-records/${recordId}/transition`)
        .set('Cookie', wasteCookie)
        .send({
          targetStatus: 'segregated',
          notes: 'Yellow bag segregated properly',
        });

      expect(legalRes.status).toBe(200);
      expect(legalRes.body.data.currentStatus).toBe('segregated');
    });
  });

  describe('4. Real Database Dashboard Aggregation', () => {
    it('computes real KPI numbers and chart arrays from database', async () => {
      const res = await request(app)
        .get('/api/dashboard/stats')
        .set('Cookie', doctorCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.kpis.totalEmployees).toBeGreaterThanOrEqual(5);
      expect(res.body.charts.monthlyVisits).toBeInstanceOf(Array);
      expect(res.body.widgets.upcomingCheckups).toBeInstanceOf(Array);
    });
  });
});
