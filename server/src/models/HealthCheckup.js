import mongoose from 'mongoose';

const healthCheckupSchema = new mongoose.Schema(
  {
    checkupNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    employeeCode: {
      type: String,
      required: true,
      index: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    checkupType: {
      type: String,
      enum: ['annual', 'pre_employment', 'hazardous_exposure', 'executive', 'periodic'],
      default: 'annual',
      index: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
      index: true,
    },
    timeSlot: {
      type: String,
      default: '09:00 - 10:00 AM',
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'missed', 'rescheduled'],
      default: 'scheduled',
      index: true,
    },
    healthCenter: {
      type: String,
      default: 'OHC Main Campus',
    },
    clinicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    clinicianName: String,
    // Non-confidential compliance summary visible to HR
    outcomeSummary: {
      type: String,
      default: 'Awaiting Examination',
    },
    fitnessStatus: {
      type: String,
      enum: ['pending', 'fit', 'fit_with_restrictions', 'temporarily_unfit', 'permanently_unfit'],
      default: 'pending',
    },
    completedDate: Date,
    healthRecordRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HealthRecord',
    },
    recurringInterval: {
      type: String,
      enum: ['annual', 'biannual', 'quarterly', 'one_time'],
      default: 'annual',
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
    notes: String,
  },
  { timestamps: true }
);

export const HealthCheckup = mongoose.model('HealthCheckup', healthCheckupSchema);
