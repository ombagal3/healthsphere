import { Employee } from '../models/Employee.js';
import { HealthRecord } from '../models/HealthRecord.js';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { EquipmentAllocation } from '../models/Equipment.js';
import { Document } from '../models/Document.js';
import { logAudit } from '../middleware/audit.js';
import { sanitizeClinicalRecord } from '../middleware/rbac.js';
import { ROLES } from '../config/roles.js';

export const getEmployees = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      department,
      workLocation,
      employmentStatus,
      workType,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const query = { isArchived: false };

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }

    if (department && department !== 'all') {
      query.department = department;
    }
    if (workLocation && workLocation !== 'all') {
      query.workLocation = workLocation;
    }
    if (employmentStatus && employmentStatus !== 'all') {
      query.employmentStatus = employmentStatus;
    }
    if (workType && workType !== 'all') {
      query.workType = workType;
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;
    const sortOrder = order === 'asc' ? 1 : -1;

    const [employees, total] = await Promise.all([
      Employee.find(query)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      Employee.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: employees,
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

export const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    // Role-based filtering of tabs
    const isClinicalUser = [ROLES.DOCTOR, ROLES.NURSE, ROLES.SUPER_ADMIN].includes(req.user.role);

    // Fetch linked records in parallel
    const [rawHealthRecords, checkups, visits, allocations, documents] = await Promise.all([
      HealthRecord.find({ employeeId: employee._id, isArchived: false }).sort({ examinationDate: -1 }),
      HealthCheckup.find({ employeeId: employee._id }).sort({ scheduledDate: -1 }),
      MedicalVisit.find({ employeeId: employee._id }).sort({ visitDate: -1 }),
      EquipmentAllocation.find({ employeeId: employee._id, status: 'active' }).populate('equipmentId'),
      Document.find({ employeeId: employee._id, isDeleted: false }),
    ]);

    // Sanitize clinical records if user is non-clinical (e.g. HR)
    const healthRecords = rawHealthRecords.map((rec) => sanitizeClinicalRecord(rec, req.user.role));
    const sanitizedVisits = visits.map((v) => sanitizeClinicalRecord(v, req.user.role));

    // Non-clinical summary stats
    const complianceSummary = {
      totalCheckups: checkups.length,
      lastCheckupDate: checkups.find((c) => c.status === 'completed')?.completedDate || null,
      upcomingCheckup: checkups.find((c) => c.status === 'scheduled' || c.status === 'confirmed') || null,
      activeFitnessOutcome: healthRecords[0]?.fitnessStatus || 'Fit',
    };

    res.status(200).json({
      success: true,
      employee,
      healthRecords: isClinicalUser ? healthRecords : healthRecords.map(r => ({
        _id: r._id,
        recordNumber: r.recordNumber,
        recordType: r.recordType,
        examinationDate: r.examinationDate,
        fitnessStatus: r.fitnessStatus,
        nextRecommendedCheckupDate: r.nextRecommendedCheckupDate,
      })),
      checkups,
      visits: isClinicalUser ? sanitizedVisits : sanitizedVisits.map(v => ({
        _id: v._id,
        visitNumber: v.visitNumber,
        visitDate: v.visitDate,
        visitType: v.visitType,
        clinicianName: v.clinicianName,
        followUpStatus: v.followUpStatus,
      })),
      allocations,
      documents,
      complianceSummary,
    });
  } catch (err) {
    next(err);
  }
};

export const createEmployee = async (req, res, next) => {
  try {
    const {
      employeeId,
      firstName,
      lastName,
      email,
      phone,
      department,
      designation,
      workLocation,
      workType,
      joiningDate,
      employmentStatus,
      assignedOHealthCenter,
      bloodGroup,
      emergencyContact,
    } = req.body;

    const existing = await Employee.findOne({
      $or: [{ employeeId: employeeId.toUpperCase() }, { email: email.toLowerCase() }],
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An employee with this Employee ID or Email already exists.',
      });
    }

    const employee = await Employee.create({
      employeeId: employeeId.toUpperCase(),
      firstName,
      lastName,
      email: email.toLowerCase(),
      phone,
      department,
      designation,
      workLocation,
      workType,
      joiningDate: joiningDate || new Date(),
      employmentStatus: employmentStatus || 'active',
      assignedOHealthCenter: assignedOHealthCenter || 'OHC Main Campus',
      bloodGroup: bloodGroup || 'Unknown',
      emergencyContact,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_EMPLOYEE',
      resourceType: 'Employee',
      resourceId: employee._id,
      details: { employeeId: employee.employeeId, name: employee.fullName },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: employee,
    });
  } catch (err) {
    next(err);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_EMPLOYEE',
      resourceType: 'Employee',
      resourceId: employee._id,
      details: { updatedFields: Object.keys(req.body) },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      data: employee,
    });
  } catch (err) {
    next(err);
  }
};

export const archiveEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { isArchived: true, employmentStatus: 'archived' },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ARCHIVE_EMPLOYEE',
      resourceType: 'Employee',
      resourceId: employee._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Employee archived successfully',
    });
  } catch (err) {
    next(err);
  }
};

export const exportEmployeesCSV = async (req, res, next) => {
  try {
    const employees = await Employee.find({ isArchived: false }).sort({ employeeId: 1 });

    const headers = [
      'Employee ID',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Department',
      'Designation',
      'Work Location',
      'Work Type',
      'Joining Date',
      'Status',
      'OHC Center',
      'Blood Group',
    ];

    const rows = employees.map((e) => [
      e.employeeId,
      `"${e.firstName}"`,
      `"${e.lastName}"`,
      e.email,
      e.phone,
      `"${e.department}"`,
      `"${e.designation}"`,
      `"${e.workLocation}"`,
      e.workType,
      e.joiningDate ? e.joiningDate.toISOString().split('T')[0] : '',
      e.employmentStatus,
      `"${e.assignedOHealthCenter}"`,
      e.bloodGroup,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'EXPORT_EMPLOYEES_CSV',
      resourceType: 'Employee',
      details: { count: employees.length },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="healthsphere-employees.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};

export const importEmployeesCSV = async (req, res, next) => {
  try {
    const { csvData } = req.body;
    if (!csvData) {
      return res.status(400).json({ success: false, message: 'CSV data string is required.' });
    }

    const lines = csvData.trim().split(/\r?\n/);
    if (lines.length < 2) {
      return res.status(400).json({ success: false, message: 'CSV must contain a header and at least one row.' });
    }

    let importedCount = 0;
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());

      const [empId, fName, lName, email, phone, dept, desig, loc, wType, joinDate, status] = cols;

      if (!empId || !fName || !email) {
        errors.push(`Row ${i}: Missing required fields`);
        continue;
      }

      try {
        const existing = await Employee.findOne({ employeeId: empId.toUpperCase() });
        if (existing) {
          errors.push(`Row ${i}: Employee ID ${empId} already exists`);
          continue;
        }

        await Employee.create({
          employeeId: empId.toUpperCase(),
          firstName: fName,
          lastName: lName || '',
          email: email.toLowerCase(),
          phone: phone || 'N/A',
          department: dept || 'General',
          designation: desig || 'Staff',
          workLocation: loc || 'Headquarters',
          workType: wType || 'office',
          joiningDate: joinDate ? new Date(joinDate) : new Date(),
          employmentStatus: status || 'active',
        });
        importedCount++;
      } catch (rowErr) {
        errors.push(`Row ${i}: ${rowErr.message}`);
      }
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'IMPORT_EMPLOYEES_CSV',
      resourceType: 'Employee',
      details: { importedCount, errorCount: errors.length },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Successfully imported ${importedCount} employees.`,
      importedCount,
      errors: errors.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
};
