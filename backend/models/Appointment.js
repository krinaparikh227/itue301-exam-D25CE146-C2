const mongoose = require('mongoose');
const {
  ALLOWED_TIME_SLOTS,
  APPOINTMENT_STATUSES,
  VISIT_TYPES,
} = require('../utils/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required.'],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required.'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required.'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required.'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required.'],
      enum: {
        values: ALLOWED_TIME_SLOTS,
        message: 'Time slot must be one of the 8 allowed morning slots.',
      },
    },
    visitType: {
      type: String,
      enum: {
        values: VISIT_TYPES,
        message: 'Visit type must be in-person or video.',
      },
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: [true, 'Consultation fee is required.'],
      min: [0, 'Fee cannot be negative.'],
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message: 'Invalid appointment status.',
      },
      default: 'booked',
    },
  },
  {
    timestamps: true,
  },
);

// Non-unique compound index so cancelled slots can be re-booked for the same doctor/date/timeSlot
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
// Optimizes GET /api/v1/appointments/my filtered by patientId and sorted newest first
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model(
  'Appointment',
  appointmentSchema,
  'Appointment',
);
