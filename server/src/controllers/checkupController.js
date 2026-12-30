import { HealthCheckup } from '../models/HealthCheckup.js';
import { FitnessAssessment } from '../models/FitnessAssessment.js';
import { Employee } from '../models/Employee.js';
import { logAudit } from '../middleware/audit.js';
import { ROLES } from '../config/roles.js';

export const getCheckups = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      employeeId,
      department,
      checkupType,
      status,
      startDate,
      endDate,
      search = '',
    } = req.query;

    const query = {};

    if (req.user.role === ROLES.EMPLOYEE) {
      const emp = await Employee.findOne({ email: req.user.email });
      if (!emp) return res.status(200).json({ success: true, data: [], pagination: { total: 0 } });
      query.employeeId = emp._id;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }

    if (department && department !== 'all') query.department = department;
    if (checkupType && checkupType !== 'all') query.checkupType = checkupType;
    if (status && status !== 'all') query.status = status;
    if (startDate || endDate) {
      query.scheduledDate = {};
      if (startDate) query.scheduledDate.$gte = new Date(startDate);
      if (endDate) query.scheduledDate.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { checkupNumber: { $regex: search, $options: 'i' } },
        { employeeName: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [checkups, total] = await Promise.all([
      HealthCheckup.find(query)
        .populate('employeeId', 'designation workLocation phone bloodGroup')
        .sort({ scheduledDate: 1 })
        .skip(skip)
        .limit(limitNum),
      HealthCheckup.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: checkups,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createCheckup = async (req, res, next) => {
  try {
    const {
      employeeId,
      department,
      scheduleForDepartment,
      checkupType,
      scheduledDate,
      timeSlot,
      healthCenter,
      recurringInterval,
      notes,
    } = req.body;

    // Support scheduling for an entire department
    if (scheduleForDepartment && department) {
      const employees = await Employee.find({ department, employmentStatus: 'active', isArchived: false });
      if (employees.length === 0) {
        return res.status(400).json({ success: false, message: 'No active employees found in this department.' });
      }

      const created = [];
      for (const emp of employees) {
        const count = await HealthCheckup.countDocuments();
        const checkupNumber = `CHK-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
        const item = await HealthCheckup.create({
          checkupNumber,
          employeeId: emp._id,
          employeeCode: emp.employeeId,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          department: emp.department,
          checkupType: checkupType || 'annual',
          scheduledDate: scheduledDate || new Date(),
          timeSlot: timeSlot || '09:00 - 10:00 AM',
          healthCenter: healthCenter || 'OHC Main Campus',
          recurringInterval: recurringInterval || 'annual',
          notes,
        });
        created.push(item);
      }

      await logAudit({
        userId: req.user._id,
        userEmail: req.user.email,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'SCHEDULE_DEPARTMENT_CHECKUPS',
        resourceType: 'HealthCheckup',
        details: { department, count: created.length },
        ipAddress: req.ip,
      });

      return res.status(201).json({
        success: true,
        message: `Scheduled checkups for ${created.length} employees in ${department}.`,
        count: created.length,
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const count = await HealthCheckup.countDocuments();
    const checkupNumber = `CHK-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const checkup = await HealthCheckup.create({
      checkupNumber,
      employeeId: employee._id,
      employeeCode: employee.employeeId,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      department: employee.department,
      checkupType: checkupType || 'annual',
      scheduledDate: scheduledDate || new Date(),
      timeSlot: timeSlot || '09:00 - 10:00 AM',
      healthCenter: healthCenter || 'OHC Main Campus',
      recurringInterval: recurringInterval || 'annual',
      notes,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'SCHEDULE_HEALTH_CHECKUP',
      resourceType: 'HealthCheckup',
      resourceId: checkup._id,
      details: { checkupNumber, employeeCode: employee.employeeId },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Health checkup scheduled successfully.',
      data: checkup,
    });
  } catch (err) {
    next(err);
  }
};

export const updateCheckupStatus = async (req, res, next) => {
  try {
    const { status, outcomeSummary, fitnessStatus, completedDate, notes } = req.body;
    const checkup = await HealthCheckup.findById(req.params.id);

    if (!checkup) {
      return res.status(404).json({ success: false, message: 'Health checkup not found.' });
    }

    if (status) checkup.status = status;
    if (outcomeSummary) checkup.outcomeSummary = outcomeSummary;
    if (fitnessStatus) checkup.fitnessStatus = fitnessStatus;
    if (notes) checkup.notes = notes;
    if (status === 'completed') {
      checkup.completedDate = completedDate || new Date();
      checkup.clinicianId = req.user._id;
      checkup.clinicianName = req.user.name;
    }

    await checkup.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_CHECKUP_STATUS',
      resourceType: 'HealthCheckup',
      resourceId: checkup._id,
      details: { status: checkup.status, outcome: checkup.outcomeSummary },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Checkup updated successfully.',
      data: checkup,
    });
  } catch (err) {
    next(err);
  }
};

// Work Fitness Assessment endpoints
export const getFitnessAssessments = async (req, res, next) => {
  try {
    const { employeeId, fitnessOutcome } = req.query;
    const query = {};

    if (employeeId) query.employeeId = employeeId;
    if (fitnessOutcome && fitnessOutcome !== 'all') query.fitnessOutcome = fitnessOutcome;

    const assessments = await FitnessAssessment.find(query).sort({ assessmentDate: -1 });

    res.status(200).json({
      success: true,
      data: assessments,
    });
  } catch (err) {
    next(err);
  }
};

export const createFitnessAssessment = async (req, res, next) => {
  try {
    const {
      employeeId,
      assessmentDate,
      fitnessOutcome,
      workRestrictions,
      reviewDate,
      purpose,
      notes,
    } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const count = await FitnessAssessment.countDocuments();
    const assessmentNumber = `FA-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const assessment = await FitnessAssessment.create({
      assessmentNumber,
      employeeId: employee._id,
      employeeCode: employee.employeeId,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      department: employee.department,
      assessmentDate: assessmentDate || new Date(),
      fitnessOutcome,
      workRestrictions: workRestrictions || 'None',
      reviewDate,
      approvingClinicianId: req.user._id,
      approvingClinicianName: req.user.name,
      purpose: purpose || 'routine_fitness',
      notes,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_FITNESS_ASSESSMENT',
      resourceType: 'FitnessAssessment',
      resourceId: assessment._id,
      details: { assessmentNumber, outcome: fitnessOutcome, employeeCode: employee.employeeId },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Work fitness assessment recorded successfully.',
      data: assessment,
    });
  } catch (err) {
    next(err);
  }
};
