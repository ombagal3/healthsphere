import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { Department } from '../models/Department.js';
import { Employee } from '../models/Employee.js';
import { HealthRecord } from '../models/HealthRecord.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { FitnessAssessment } from '../models/FitnessAssessment.js';
import { DocumentFolder, Document, DocumentVersion } from '../models/Document.js';
import { Medicine, MedicineBatch, InventoryTransaction } from '../models/Medicine.js';
import { Equipment, EquipmentMaintenance, EquipmentAllocation } from '../models/Equipment.js';
import { WasteRecord } from '../models/WasteRecord.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';

export const seedDatabaseIfEmpty = async () => {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    console.log('[Seed] Database already contains records. Skipping auto-seed.');
    return;
  }
  await seedDatabase();
};

export const seedDatabase = async () => {
  console.log('[Seed] Seeding HealthSphere fictional demo data...');

  // 1. Organization
  const org = await Organization.create({
    name: 'HealthSphere Occupational Health & Healthcare Solutions',
    code: 'HS-GLOBAL',
    contactEmail: 'contact@healthsphere.local',
    contactPhone: '+1 (800) 555-0199',
    address: {
      street: '750 Healthcare Blvd, Building 4',
      city: 'Metro City',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
    },
    settings: {
      occupationalHealthCenters: ['OHC Main Campus', 'OHC Logistics Hub', 'OHC Manufacturing Unit 1'],
      workLocations: ['Headquarters', 'Manufacturing Unit 1', 'Warehouse A', 'Research Lab', 'Remote'],
      medicineThresholds: { nearExpiryDays: 60, lowStockDefault: 20 },
      checkupFrequencies: { annual: 365, periodic: 180, preEmployment: 0 },
      wasteCategories: ['yellow_infectious', 'red_plastic', 'white_sharps', 'blue_glassware', 'cytotoxic_hazardous'],
    },
  });

  // 2. Departments
  const departments = await Department.create([
    { name: 'Occupational Health Clinic', code: 'OHC', description: 'Central corporate occupational health facility', headOfDepartment: 'Dr. Evelyn Reed', location: 'Main Clinic Wing' },
    { name: 'Industrial Operations', code: 'OPS', description: 'Heavy machinery and manufacturing floor', headOfDepartment: 'Thomas Wright', location: 'Manufacturing Unit 1' },
    { name: 'Logistics & Warehousing', code: 'LOG', description: 'Supply chain fulfillment and heavy freight handling', headOfDepartment: 'Carlos Mendez', location: 'Warehouse A' },
    { name: 'Research & Laboratory', code: 'RND', description: 'Biotechnology and chemical formulation labs', headOfDepartment: 'Dr. Aris Thorne', location: 'Research Lab' },
    { name: 'Human Resources', code: 'HR', description: 'Personnel administration and employee welfare', headOfDepartment: 'Marcus Vance', location: 'Headquarters Fl 4' },
    { name: 'Facilities & Waste Ops', code: 'FAC', description: 'Hazardous materials and environmental safety', headOfDepartment: 'Robert Hayes', location: 'Utility Bay' },
  ]);

  // 3. Demo Users (All 7 Roles)
  const users = await User.create([
    {
      name: 'Alexander Sterling (Super Admin)',
      email: 'admin@healthsphere.local',
      password: 'Admin123!',
      role: ROLES.SUPER_ADMIN,
      department: 'Corporate IT',
      phone: '+1 (555) 010-0001',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'Dr. Evelyn Reed, MD (Occupational Doctor)',
      email: 'doctor@healthsphere.local',
      password: 'Doctor123!',
      role: ROLES.DOCTOR,
      department: 'Occupational Health Clinic',
      phone: '+1 (555) 010-0002',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'Sarah Jenkins, RN (Lead Nurse)',
      email: 'nurse@healthsphere.local',
      password: 'Nurse123!',
      role: ROLES.NURSE,
      department: 'Occupational Health Clinic',
      phone: '+1 (555) 010-0003',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'Marcus Vance (HR Manager)',
      email: 'hr@healthsphere.local',
      password: 'HrManager123!',
      role: ROLES.HR,
      department: 'Human Resources',
      phone: '+1 (555) 010-0004',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'David Chen (Inventory Manager)',
      email: 'inventory@healthsphere.local',
      password: 'Inventory123!',
      role: ROLES.INVENTORY_MANAGER,
      department: 'Occupational Health Clinic',
      phone: '+1 (555) 010-0005',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'Alex Taylor (Field Operations Employee)',
      email: 'employee@healthsphere.local',
      password: 'Employee123!',
      role: ROLES.EMPLOYEE,
      department: 'Industrial Operations',
      phone: '+1 (555) 010-0006',
      status: 'active',
      preferences: { theme: 'light' },
    },
    {
      name: 'Robert Hayes (Waste Management Specialist)',
      email: 'waste@healthsphere.local',
      password: 'WasteStaff123!',
      role: ROLES.WASTE_STAFF,
      department: 'Facilities & Waste Ops',
      phone: '+1 (555) 010-0007',
      status: 'active',
      preferences: { theme: 'light' },
    },
  ]);

  const [adminUser, docUser, nurseUser, hrUser, invUser, empUser, wasteUser] = users;

  // 4. Employees
  const employees = await Employee.create([
    {
      employeeId: 'EMP-1001',
      userRef: empUser._id,
      firstName: 'Alex',
      lastName: 'Taylor',
      email: 'employee@healthsphere.local',
      phone: '+1 (555) 019-1001',
      department: 'Industrial Operations',
      designation: 'Senior Heavy Machinery Operator',
      workLocation: 'Manufacturing Unit 1',
      workType: 'field',
      joiningDate: new Date('2023-03-15'),
      employmentStatus: 'active',
      assignedOHealthCenter: 'OHC Manufacturing Unit 1',
      bloodGroup: 'O+',
      emergencyContact: { name: 'Morgan Taylor', relationship: 'Spouse', phone: '+1 (555) 019-9001' },
      allergies: ['Penicillin'],
      chronicConditions: ['Mild Asthma'],
    },
    {
      employeeId: 'EMP-1002',
      firstName: 'Samantha',
      lastName: 'Miller',
      email: 'samantha.miller@company.local',
      phone: '+1 (555) 019-1002',
      department: 'Research & Laboratory',
      designation: 'Senior Chemical Analyst',
      workLocation: 'Research Lab',
      workType: 'office',
      joiningDate: new Date('2022-06-10'),
      employmentStatus: 'active',
      assignedOHealthCenter: 'OHC Main Campus',
      bloodGroup: 'A+',
      emergencyContact: { name: 'Lucas Miller', relationship: 'Brother', phone: '+1 (555) 019-9002' },
      allergies: ['Latex'],
    },
    {
      employeeId: 'EMP-1003',
      firstName: 'Brian',
      lastName: 'O\'Connor',
      email: 'brian.oconnor@company.local',
      phone: '+1 (555) 019-1003',
      department: 'Logistics & Warehousing',
      designation: 'Forklift Operator & Rigging Supervisor',
      workLocation: 'Warehouse A',
      workType: 'field',
      joiningDate: new Date('2024-01-08'),
      employmentStatus: 'active',
      assignedOHealthCenter: 'OHC Logistics Hub',
      bloodGroup: 'B+',
      emergencyContact: { name: 'Karen O\'Connor', relationship: 'Mother', phone: '+1 (555) 019-9003' },
    },
    {
      employeeId: 'EMP-1004',
      firstName: 'Priya',
      lastName: 'Nair',
      email: 'priya.nair@company.local',
      phone: '+1 (555) 019-1004',
      department: 'Human Resources',
      designation: 'Talent Acquisition Partner',
      workLocation: 'Headquarters',
      workType: 'hybrid',
      joiningDate: new Date('2023-11-01'),
      employmentStatus: 'active',
      assignedOHealthCenter: 'OHC Main Campus',
      bloodGroup: 'AB+',
      emergencyContact: { name: 'Rohan Nair', relationship: 'Spouse', phone: '+1 (555) 019-9004' },
    },
    {
      employeeId: 'EMP-1005',
      firstName: 'Carlos',
      lastName: 'Delgado',
      email: 'carlos.delgado@company.local',
      phone: '+1 (555) 019-1005',
      department: 'Facilities & Waste Ops',
      designation: 'Hazardous Materials Technician',
      workLocation: 'Manufacturing Unit 1',
      workType: 'field',
      joiningDate: new Date('2021-08-20'),
      employmentStatus: 'active',
      assignedOHealthCenter: 'OHC Manufacturing Unit 1',
      bloodGroup: 'O-',
      emergencyContact: { name: 'Elena Delgado', relationship: 'Spouse', phone: '+1 (555) 019-9005' },
    },
  ]);

  const [emp1, emp2, emp3, emp4, emp5] = employees;

  // 5. Health Records (Clinical)
  await HealthRecord.create([
    {
      recordNumber: 'HR-2026-00001',
      employeeId: emp1._id,
      employeeCode: emp1.employeeId,
      recordType: 'annual_checkup',
      examinationDate: new Date('2026-02-10'),
      clinicianId: docUser._id,
      clinicianName: docUser.name,
      vitals: {
        bloodPressure: '122/78',
        pulseRate: 72,
        temperature: 98.4,
        weight: 76,
        height: 178,
        bmi: 24.0,
        bloodSugarFasting: 92,
        spO2: 99,
        visionLeft: '20/20',
        visionRight: '20/25',
        hearingAssessment: 'Normal threshold bilateral',
        spirometryFVC: 'Normal baseline 96%',
      },
      clinicalObservations: 'Employee shows good cardiovascular endurance. Normal breath sounds. No work-related musculoskeletal pain reported.',
      relevantMedicalHistory: 'History of seasonal mild exercise-induced bronchospasm. Well controlled.',
      treatmentAndMedications: 'Advised maintaining hydration during summer plant operations. Keep emergency inhaler available on site.',
      followUpRecommendations: 'Repeat annual audiometry and spirometry in 12 months.',
      fitnessStatus: 'fit',
      permittedWorkRestrictions: 'None. Certified fit for heavy machinery operation.',
      nextRecommendedCheckupDate: new Date('2027-02-10'),
    },
    {
      recordNumber: 'HR-2026-00002',
      employeeId: emp2._id,
      employeeCode: emp2.employeeId,
      recordType: 'periodic',
      examinationDate: new Date('2026-01-18'),
      clinicianId: docUser._id,
      clinicianName: docUser.name,
      vitals: {
        bloodPressure: '118/74',
        pulseRate: 68,
        temperature: 98.2,
        weight: 62,
        height: 165,
        bmi: 22.8,
        spO2: 98,
        visionLeft: '20/20',
        visionRight: '20/20',
      },
      clinicalObservations: 'Routine solvent exposure medical surveillance. Liver function and complete blood count within normal physiological limits.',
      relevantMedicalHistory: 'Latex allergy - strictly provide nitrile PPE.',
      treatmentAndMedications: 'Topical barrier cream for laboratory chemical handling.',
      fitnessStatus: 'fit',
      permittedWorkRestrictions: 'Must use non-latex nitrile gloves during chemical testing.',
      nextRecommendedCheckupDate: new Date('2026-07-18'),
    },
    {
      recordNumber: 'HR-2026-00003',
      employeeId: emp3._id,
      employeeCode: emp3.employeeId,
      recordType: 'ergonomic',
      examinationDate: new Date('2026-03-04'),
      clinicianId: docUser._id,
      clinicianName: docUser.name,
      vitals: {
        bloodPressure: '130/84',
        pulseRate: 78,
        weight: 88,
        height: 182,
        bmi: 26.6,
      },
      clinicalObservations: 'Reports mild lumbosacral strain after prolonged warehouse inventory cycle. Straight leg raise negative.',
      treatmentAndMedications: 'Ibuprofen 400mg twice daily for 5 days. Core strengthening exercise leaflet provided.',
      fitnessStatus: 'fit_with_restrictions',
      permittedWorkRestrictions: 'No manual lifting exceeding 15kg for 2 weeks. Forklift vibration damping seat adjusted.',
      nextRecommendedCheckupDate: new Date('2026-04-04'),
    },
  ]);

  // 6. Medical Visits
  await MedicalVisit.create([
    {
      visitNumber: 'MV-2026-00001',
      employeeId: emp1._id,
      employeeCode: emp1.employeeId,
      employeeName: `${emp1.firstName} ${emp1.lastName}`,
      clinicianId: nurseUser._id,
      clinicianName: nurseUser.name,
      visitDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      visitType: 'first_aid',
      symptoms: 'Superficial 2cm abrasion on left forearm while loading steel brackets.',
      vitals: { temperature: 98.6, bloodPressure: '124/80', pulse: 74, spO2: 99 },
      diagnosis: 'Superficial abrasion forearm, clean wound.',
      clinicalNotes: 'Cleaned with chlorhexidine antiseptic solution. Applied sterile non-adherent dressing. Tetanus toxoid booster confirmed up to date.',
      treatmentGiven: 'Antiseptic wash, sterile bandage.',
      prescribedMedicines: [{ medicineName: 'Povidone Iodine Ointment', dosage: 'Apply twice daily', quantityDispensed: 1 }],
      followUpRequired: true,
      nextVisitDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      followUpStatus: 'pending',
      occupationalInjuryReported: true,
      injuryDetails: {
        locationOnBody: 'Left Forearm',
        incidentLocation: 'Assembly Floor Section B',
        severity: 'minor',
        lostWorkDays: 0,
      },
    },
    {
      visitNumber: 'MV-2026-00002',
      employeeId: emp4._id,
      employeeCode: emp4.employeeId,
      employeeName: `${emp4.firstName} ${emp4.lastName}`,
      clinicianId: docUser._id,
      clinicianName: docUser.name,
      visitDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      visitType: 'routine',
      symptoms: 'Tension headache and eye fatigue after extensive display terminal use.',
      vitals: { temperature: 98.1, bloodPressure: '115/72', pulse: 70, spO2: 99 },
      diagnosis: 'Computer vision syndrome and tension headache.',
      clinicalNotes: 'Refraction check recommended. 20-20-20 screen rule discussed.',
      treatmentGiven: 'Paracetamol 500mg single dose in clinic.',
      followUpStatus: 'completed',
    },
  ]);

  // 7. Health Checkups (Scheduled, Confirmed, Completed, Overdue)
  const now = new Date();
  await HealthCheckup.create([
    {
      checkupNumber: 'CHK-2026-00001',
      employeeId: emp1._id,
      employeeCode: emp1.employeeId,
      employeeName: `${emp1.firstName} ${emp1.lastName}`,
      department: emp1.department,
      checkupType: 'annual',
      scheduledDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      timeSlot: '09:00 - 10:00 AM',
      status: 'confirmed',
      healthCenter: 'OHC Manufacturing Unit 1',
      outcomeSummary: 'Scheduled for Annual Heavy Machinery Fitness Check',
      reminderSent: true,
    },
    {
      checkupNumber: 'CHK-2026-00002',
      employeeId: emp2._id,
      employeeCode: emp2.employeeId,
      employeeName: `${emp2.firstName} ${emp2.lastName}`,
      department: emp2.department,
      checkupType: 'hazardous_exposure',
      scheduledDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      timeSlot: '11:00 - 12:00 PM',
      status: 'scheduled',
      healthCenter: 'OHC Main Campus',
      outcomeSummary: 'Periodic Chemical Exposure Biomarker Screen',
      reminderSent: false,
    },
    {
      checkupNumber: 'CHK-2026-00003',
      employeeId: emp3._id,
      employeeCode: emp3.employeeId,
      employeeName: `${emp3.firstName} ${emp3.lastName}`,
      department: emp3.department,
      checkupType: 'periodic',
      scheduledDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // Overdue
      timeSlot: '02:00 - 03:00 PM',
      status: 'scheduled',
      healthCenter: 'OHC Logistics Hub',
      outcomeSummary: 'Overdue: Rescheduling required for Forklift Ergonomics',
      reminderSent: true,
    },
    {
      checkupNumber: 'CHK-2026-00004',
      employeeId: emp5._id,
      employeeCode: emp5.employeeId,
      employeeName: `${emp5.firstName} ${emp5.lastName}`,
      department: emp5.department,
      checkupType: 'annual',
      scheduledDate: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
      timeSlot: '10:00 - 11:00 AM',
      status: 'completed',
      completedDate: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
      clinicianId: docUser._id,
      clinicianName: docUser.name,
      outcomeSummary: 'Fit for Hazardous Materials Handling with Respiratory Protection',
      fitnessStatus: 'fit',
    },
  ]);

  // 8. Work Fitness Assessments
  await FitnessAssessment.create([
    {
      assessmentNumber: 'FA-2026-00001',
      employeeId: emp1._id,
      employeeCode: emp1.employeeId,
      employeeName: `${emp1.firstName} ${emp1.lastName}`,
      department: emp1.department,
      assessmentDate: new Date('2026-02-10'),
      fitnessOutcome: 'fit',
      workRestrictions: 'None. Authorized for all industrial machinery categories.',
      reviewDate: new Date('2027-02-10'),
      approvingClinicianId: docUser._id,
      approvingClinicianName: docUser.name,
      purpose: 'routine_fitness',
    },
    {
      assessmentNumber: 'FA-2026-00002',
      employeeId: emp3._id,
      employeeCode: emp3.employeeId,
      employeeName: `${emp3.firstName} ${emp3.lastName}`,
      department: emp3.department,
      assessmentDate: new Date('2026-03-04'),
      fitnessOutcome: 'fit_with_restrictions',
      workRestrictions: 'No manual lifting exceeding 15kg for 14 days.',
      reviewDate: new Date('2026-03-18'),
      approvingClinicianId: docUser._id,
      approvingClinicianName: docUser.name,
      purpose: 'routine_fitness',
    },
  ]);

  // 9. Document Folders & Documents
  const rootFolder1 = await DocumentFolder.create({
    name: 'Medical Policies & Guidelines',
    path: '/Medical Policies & Guidelines',
    createdBy: adminUser._id,
  });

  const rootFolder2 = await DocumentFolder.create({
    name: 'Health Checkup Records',
    path: '/Health Checkup Records',
    createdBy: docUser._id,
  });

  const rootFolder3 = await DocumentFolder.create({
    name: 'Waste Transfer Manifests',
    path: '/Waste Transfer Manifests',
    createdBy: wasteUser._id,
  });

  const doc1 = await Document.create({
    title: 'Occupational Health and Safety Protocol 2026',
    originalName: 'OHC_Safety_Protocol_2026.pdf',
    storageKey: 'sample-ohc-protocol.pdf',
    mimeType: 'application/pdf',
    size: 245000,
    folderId: rootFolder1._id,
    category: 'policy',
    tags: ['safety', 'compliance', 'guidelines'],
    currentVersion: 1,
    ownerId: adminUser._id,
    ownerName: adminUser.name,
    status: 'approved',
    isConfidential: false,
    comments: [
      { userId: docUser._id, userName: docUser.name, text: 'Updated section 4.2 for hazardous dust thresholds.' },
    ],
  });

  await DocumentVersion.create({
    documentId: doc1._id,
    versionNumber: 1,
    storageKey: 'sample-ohc-protocol.pdf',
    originalName: 'OHC_Safety_Protocol_2026.pdf',
    mimeType: 'application/pdf',
    size: 245000,
    editedBy: adminUser._id,
    editorName: adminUser.name,
    changeSummary: 'Approved annual revision',
  });

  const doc2 = await Document.create({
    title: 'Biomedical Waste Disposal Manifest - Q1',
    originalName: 'BMW_Disposal_Manifest_Q1.pdf',
    storageKey: 'sample-waste-manifest.pdf',
    mimeType: 'application/pdf',
    size: 182000,
    folderId: rootFolder3._id,
    category: 'waste_manifest',
    tags: ['waste', 'manifest', 'regulatory'],
    currentVersion: 1,
    ownerId: wasteUser._id,
    ownerName: wasteUser.name,
    status: 'approved',
    isConfidential: false,
  });

  await DocumentVersion.create({
    documentId: doc2._id,
    versionNumber: 1,
    storageKey: 'sample-waste-manifest.pdf',
    originalName: 'BMW_Disposal_Manifest_Q1.pdf',
    mimeType: 'application/pdf',
    size: 182000,
    editedBy: wasteUser._id,
    editorName: wasteUser.name,
    changeSummary: 'Q1 regulatory upload',
  });

  // 10. Medicines Inventory
  const medicines = await Medicine.create([
    {
      medicineCode: 'MED-001',
      name: 'Paracetamol 500mg',
      genericName: 'Acetaminophen',
      category: 'analgesic',
      manufacturer: 'Apex Pharma',
      supplier: 'MedPlus Wholesale Supply',
      unit: 'tablets',
      purchasePrice: 0.15,
      storageLocation: 'Pharmacy Shelf A-1',
      minThreshold: 100,
      currentStock: 450,
      status: 'in_stock',
    },
    {
      medicineCode: 'MED-002',
      name: 'Amoxicillin 500mg',
      genericName: 'Amoxicillin Trihydrate',
      category: 'antibiotic',
      manufacturer: 'BioCure Labs',
      supplier: 'MedPlus Wholesale Supply',
      unit: 'strips',
      purchasePrice: 2.40,
      storageLocation: 'Pharmacy Shelf B-2',
      minThreshold: 30,
      currentStock: 18, // Low stock!
      status: 'low_stock',
    },
    {
      medicineCode: 'MED-003',
      name: 'Povidone Iodine 10% Ointment',
      genericName: 'Povidone-Iodine',
      category: 'antiseptic',
      manufacturer: 'SurgiCare Ltd',
      supplier: 'Global Health Distributors',
      unit: 'tubes',
      purchasePrice: 3.25,
      storageLocation: 'First Aid Emergency Kit Bay',
      minThreshold: 20,
      currentStock: 45,
      status: 'in_stock',
    },
    {
      medicineCode: 'MED-004',
      name: 'Salbutamol Inhaler 100mcg',
      genericName: 'Albuterol Sulfate',
      category: 'respiratory',
      manufacturer: 'AeroHealth Inc',
      supplier: 'Global Health Distributors',
      unit: 'bottles',
      purchasePrice: 12.50,
      storageLocation: 'Emergency Crash Cart',
      minThreshold: 10,
      currentStock: 0, // Out of stock!
      status: 'out_of_stock',
    },
    {
      medicineCode: 'MED-005',
      name: 'Ibuprofen 400mg',
      genericName: 'Ibuprofen',
      category: 'analgesic',
      manufacturer: 'ReliefCorp',
      supplier: 'MedPlus Wholesale Supply',
      unit: 'tablets',
      purchasePrice: 0.20,
      storageLocation: 'Pharmacy Shelf A-2',
      minThreshold: 80,
      currentStock: 320,
      status: 'in_stock',
    },
  ]);

  const [medPara, medAmox, medIodine, medSal, medIbu] = medicines;

  // Medicine Batches (including near-expiry batch for alerts)
  const batch1 = await MedicineBatch.create({
    batchNumber: 'BATCH-AP-2024A',
    medicineId: medPara._id,
    manufacturingDate: new Date('2024-05-01'),
    expiryDate: new Date('2027-05-01'),
    quantityReceived: 500,
    availableQuantity: 450,
    unitCost: 0.15,
    supplierName: 'MedPlus Wholesale Supply',
    status: 'active',
  });

  const batch2 = await MedicineBatch.create({
    batchNumber: 'BATCH-BC-2024E',
    medicineId: medAmox._id,
    manufacturingDate: new Date('2024-03-01'),
    expiryDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // Expiring in 25 days!
    quantityReceived: 50,
    availableQuantity: 18,
    unitCost: 2.40,
    supplierName: 'MedPlus Wholesale Supply',
    status: 'near_expiry',
  });

  // Inventory Transactions
  await InventoryTransaction.create([
    {
      transactionNumber: 'TX-2026-00001',
      medicineId: medPara._id,
      medicineName: medPara.name,
      batchNumber: batch1.batchNumber,
      transactionType: 'receipt',
      quantity: 500,
      remainingStock: 500,
      reason: 'Initial quarterly procurement stock receipt',
      performedBy: invUser._id,
      performedByName: invUser.name,
      referenceNumber: 'PO-98214',
    },
    {
      transactionNumber: 'TX-2026-00002',
      medicineId: medPara._id,
      medicineName: medPara.name,
      batchNumber: batch1.batchNumber,
      transactionType: 'issue',
      quantity: 50,
      remainingStock: 450,
      reason: 'Clinic stock replenishment for First Aid Stations',
      performedBy: invUser._id,
      performedByName: invUser.name,
      referenceNumber: 'DISP-0012',
    },
  ]);

  // 11. Medical Equipment
  const eq1 = await Equipment.create({
    equipmentCode: 'EQ-DIAG-01',
    name: 'Welch Allyn Digital Otoscope & Ophthalmoscope',
    category: 'diagnostic',
    manufacturer: 'Welch Allyn',
    model: 'MacroView 3.5V',
    serialNumber: 'WA-772910-X',
    purchaseDate: new Date('2023-04-12'),
    purchaseCost: 1450,
    supplier: 'MedTech Instrumentations',
    assignedLocation: 'Main Clinic Exam Room 1',
    status: 'available',
    maintenanceSchedule: 'biannual',
    lastMaintenanceDate: new Date('2025-10-15'),
    nextMaintenanceDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    calibrationDueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
  });

  const eq2 = await Equipment.create({
    equipmentCode: 'EQ-EMRG-02',
    name: 'Zoll AED Plus Automated External Defibrillator',
    category: 'emergency_rescue',
    manufacturer: 'Zoll Medical',
    model: 'AED Plus CPR-D',
    serialNumber: 'ZL-99120-AED',
    purchaseDate: new Date('2022-09-01'),
    purchaseCost: 2800,
    supplier: 'SafetyFirst Direct',
    assignedLocation: 'Manufacturing Plant Floor Central Station',
    status: 'available',
    maintenanceSchedule: 'monthly',
    lastMaintenanceDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
    nextMaintenanceDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    calibrationDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
  });

  const eq3 = await Equipment.create({
    equipmentCode: 'EQ-DIAG-03',
    name: 'Spirolab Desktop Spirometer with Oximetry',
    category: 'diagnostic',
    manufacturer: 'MIR Diagnostics',
    model: 'Spirolab IV',
    serialNumber: 'MIR-44102-S',
    purchaseDate: new Date('2023-01-15'),
    purchaseCost: 3200,
    supplier: 'MedTech Instrumentations',
    assignedLocation: 'Occupational Health Surveillance Suite',
    status: 'under_maintenance',
    maintenanceSchedule: 'quarterly',
    lastMaintenanceDate: new Date('2025-12-01'),
    nextMaintenanceDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Maintenance due
    calibrationDueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  });

  await EquipmentMaintenance.create({
    maintenanceNumber: 'MNT-2026-00001',
    equipmentId: eq1._id,
    maintenanceType: 'preventive',
    performedDate: new Date('2025-10-15'),
    performedBy: 'Certified Biomedical Tech LLC',
    serviceProvider: 'MedTech Service Network',
    findings: 'Optics cleaned, lithium battery capacity verified at 98%. Calibration test passed.',
    cost: 180,
    nextDueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'completed',
  });

  // 12. Medical Waste Records across full 7-stage lifecycle
  await WasteRecord.create([
    {
      wasteTrackingNumber: 'BMW-2026-00001',
      category: 'yellow_infectious',
      description: 'Soiled surgical gauze, wound dressings, and used PPE from clinic exam rooms',
      sourceDepartment: 'Occupational Health Clinic',
      generatedDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      quantity: 14.5,
      unit: 'kg',
      segregationStatus: 'properly_segregated',
      storageLocation: 'Hazardous Waste Cold Storage Bay 1',
      responsibleStaffId: wasteUser._id,
      responsibleStaffName: wasteUser.name,
      currentStatus: 'disposed',
      transferDetails: {
        authorizedCollector: 'EcoClean BioWaste Logistics Inc',
        collectorLicenseNumber: 'ENV-LIC-88210',
        vehicleNumber: 'NY-COMM-4412',
        transferDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        manifestNumber: 'MAN-2026-0041',
      },
      disposalDetails: {
        method: 'incineration',
        disposalDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        facilityName: 'EcoClean High-Temp Treatment Facility Unit 3',
        certificateDocumentUrl: '/docs/cert-bmw-0041.pdf',
      },
      lifecycleHistory: [
        { status: 'generated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Waste generated from First Aid cases', timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
        { status: 'segregated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Placed in yellow coded non-chlorinated biohazard bags', timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
        { status: 'stored', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Moved to locked cold storage', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
        { status: 'ready_for_collection', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Barcoded and manifested', timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
        { status: 'transferred', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Handed over to licensed driver', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
        { status: 'disposed', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Certified incinerated at 1100°C', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
      ],
    },
    {
      wasteTrackingNumber: 'BMW-2026-00002',
      category: 'white_sharps',
      description: 'Puncture-proof sharps container: single-use needles and blood lancets',
      sourceDepartment: 'Occupational Health Clinic',
      generatedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      quantity: 4.2,
      unit: 'kg',
      segregationStatus: 'properly_segregated',
      storageLocation: 'Secure Sharps Vault',
      responsibleStaffId: wasteUser._id,
      responsibleStaffName: wasteUser.name,
      currentStatus: 'ready_for_collection',
      lifecycleHistory: [
        { status: 'generated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Sharps box filled to 3/4 limit', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
        { status: 'segregated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Lid hermetically sealed', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
        { status: 'stored', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Stored in secure vault', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
        { status: 'ready_for_collection', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Scheduled for Friday licensed pickup', timestamp: new Date() },
      ],
    },
    {
      wasteTrackingNumber: 'BMW-2026-00003',
      category: 'red_plastic',
      description: 'Contaminated IV infusion tubing and plastic sample collection vials',
      sourceDepartment: 'Occupational Health Clinic',
      generatedDate: new Date(),
      quantity: 8.0,
      unit: 'kg',
      segregationStatus: 'properly_segregated',
      storageLocation: 'Red Bin Bay 2',
      responsibleStaffId: wasteUser._id,
      responsibleStaffName: wasteUser.name,
      currentStatus: 'stored',
      lifecycleHistory: [
        { status: 'generated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Plastic clinical waste logged', timestamp: new Date() },
        { status: 'segregated', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Non-chlorinated red bag sealed', timestamp: new Date() },
        { status: 'stored', updatedBy: wasteUser._id, userName: wasteUser.name, notes: 'Moved to storage bay', timestamp: new Date() },
      ],
    },
  ]);

  // 13. Notifications
  await Notification.create([
    {
      targetRole: ROLES.DOCTOR,
      title: 'Upcoming Health Checkup',
      message: 'Alex Taylor (EMP-1001) is scheduled for annual heavy machinery fitness checkup in 2 days.',
      category: 'checkup',
      priority: 'medium',
      link: '/checkups',
    },
    {
      targetRole: ROLES.INVENTORY_MANAGER,
      title: 'Low Stock Alert: Amoxicillin 500mg',
      message: 'Amoxicillin 500mg has reached 18 strips, below the minimum threshold of 30 strips.',
      category: 'inventory',
      priority: 'high',
      link: '/medicines',
    },
    {
      targetRole: ROLES.INVENTORY_MANAGER,
      title: 'Equipment Maintenance Due',
      message: 'Spirolab Desktop Spirometer (EQ-DIAG-03) is due for quarterly calibration.',
      category: 'equipment',
      priority: 'high',
      link: '/equipment',
    },
    {
      targetRole: ROLES.WASTE_STAFF,
      title: 'Biomedical Waste Ready for Collection',
      message: 'Sharps Vault Container BMW-2026-00002 is ready for licensed contractor handover.',
      category: 'waste',
      priority: 'medium',
      link: '/waste-management',
    },
  ]);

  // 14. Initial Security Audit Log
  await AuditLog.create([
    {
      userId: adminUser._id,
      userEmail: adminUser.email,
      userName: adminUser.name,
      userRole: adminUser.role,
      action: 'SYSTEM_INITIALIZATION',
      resourceType: 'System',
      details: { environment: 'Development/Demo', seededCollections: 14 },
      status: 'SUCCESS',
    },
  ]);

  console.log('[Seed] Demonstration data seeded successfully for all 7 roles!');
};

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  import('../config/database.js').then(async ({ connectDatabase, disconnectDatabase }) => {
    await connectDatabase();
    await seedDatabase();
    await disconnectDatabase();
    process.exit(0);
  });
}
