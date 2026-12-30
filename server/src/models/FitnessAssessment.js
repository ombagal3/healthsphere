import mongoose from 'mongoose';

const fitnessAssessmentSchema = new mongoose.Schema(
  {
    assessmentNumber: {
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
    },
    employeeName: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    assessmentDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    fitnessOutcome: {
      type: String,
      enum: ['fit', 'fit_with_restrictions', 'temporarily_unfit', 'permanently_unfit'],
      required: true,
      index: true,
    },
    workRestrictions: {
      type: String,
      default: 'None',
    },
    reviewDate: Date,
    approvingClinicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvingClinicianName: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ['pre_employment', 'return_to_work', 'routine_fitness', 'disability_evaluation', 'hazardous_duty'],
      default: 'routine_fitness',
    },
    notes: String,
  },
  { timestamps: true }
);

export const FitnessAssessment = mongoose.model('FitnessAssessment', fitnessAssessmentSchema);
