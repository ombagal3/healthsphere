import mongoose from 'mongoose';

const prescribedMedicineSchema = new mongoose.Schema(
  {
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine' },
    medicineName: String,
    dosage: String,
    frequency: String,
    durationDays: Number,
    quantityDispensed: Number,
  },
  { _id: false }
);

const medicalVisitSchema = new mongoose.Schema(
  {
    visitNumber: {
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
    clinicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    clinicianName: {
      type: String,
      required: true,
    },
    visitDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    visitType: {
      type: String,
      enum: ['routine', 'first_aid', 'work_injury', 'chronic_followup', 'consultation', 'emergency'],
      default: 'routine',
      index: true,
    },
    symptoms: {
      type: String,
      required: true,
    },
    vitals: {
      temperature: Number,
      bloodPressure: String,
      pulse: Number,
      spO2: Number,
    },
    // CONFIDENTIAL
    diagnosis: {
      type: String,
      default: '',
    },
    clinicalNotes: {
      type: String,
      default: '',
    },
    treatmentGiven: {
      type: String,
      default: '',
    },
    prescribedMedicines: [prescribedMedicineSchema],
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    nextVisitDate: Date,
    followUpStatus: {
      type: String,
      enum: ['pending', 'completed', 'missed', 'not_required'],
      default: 'not_required',
      index: true,
    },
    occupationalInjuryReported: {
      type: Boolean,
      default: false,
    },
    injuryDetails: {
      locationOnBody: String,
      incidentLocation: String,
      severity: { type: String, enum: ['minor', 'moderate', 'severe', 'critical'] },
      lostWorkDays: { type: Number, default: 0 },
    },
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        mimeType: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const MedicalVisit = mongoose.model('MedicalVisit', medicalVisitSchema);
