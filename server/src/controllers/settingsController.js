import { Organization } from '../models/Organization.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { logAudit } from '../middleware/audit.js';
import { ROLES, ROLE_PERMISSIONS } from '../config/roles.js';

export const getSettings = async (req, res, next) => {
  try {
    let org = await Organization.findOne();
    if (!org) {
      org = await Organization.create({
        name: 'HealthSphere Enterprise',
        code: 'HS-HQ',
      });
    }

    const departments = await Department.find({ isActive: true }).sort({ name: 1 });

    res.status(200).json({
      success: true,
      settings: org,
      departments,
      roles: Object.values(ROLES),
      rolePermissions: ROLE_PERMISSIONS,
    });
  } catch (err) {
    next(err);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    let org = await Organization.findOne();
    if (!org) org = new Organization();

    const { name, code, contactEmail, contactPhone, address, settings } = req.body;
    if (name) org.name = name;
    if (code) org.code = code;
    if (contactEmail) org.contactEmail = contactEmail;
    if (contactPhone) org.contactPhone = contactPhone;
    if (address) org.address = { ...org.address, ...address };
    if (settings) org.settings = { ...org.settings, ...settings };

    await org.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_ORGANIZATION_SETTINGS',
      resourceType: 'Organization',
      resourceId: org._id,
      details: { updatedFields: Object.keys(req.body) },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Organization settings updated successfully.',
      settings: org,
    });
  } catch (err) {
    next(err);
  }
};

export const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.status(200).json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
};

export const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headOfDepartment, location } = req.body;
    const existing = await Department.findOne({
      $or: [{ name }, { code: code.toUpperCase() }],
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Department name or code already exists.' });
    }

    const dept = await Department.create({
      name,
      code: code.toUpperCase(),
      description,
      headOfDepartment,
      location,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_DEPARTMENT',
      resourceType: 'Department',
      resourceId: dept._id,
      details: { name: dept.name, code: dept.code },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, message: 'Department created.', data: dept });
  } catch (err) {
    next(err);
  }
};

// User Management
export const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, role, status, search = '' } = req.query;
    const query = {};

    if (role && role !== 'all') query.role = role;
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: users,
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

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, department, phone, employeeId } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists.' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: password || 'Password123!',
      role: role || ROLES.EMPLOYEE,
      department,
      phone,
      employeeId,
      status: 'active',
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_USER',
      resourceType: 'User',
      resourceId: user._id,
      details: { email: user.email, role: user.role },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        status: user.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_USER_STATUS',
      resourceType: 'User',
      resourceId: user._id,
      details: { newStatus: status, userEmail: user.email },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `User status updated to ${status}.`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!Object.values(ROLES).includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_USER_ROLE',
      resourceType: 'User',
      resourceId: user._id,
      details: { newRole: role, userEmail: user.email },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `User role changed to ${role}.`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};
