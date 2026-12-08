const mongoose = require('mongoose');

/**
 * Auxiliary slot-reservation collection used inside MongoDB transactions to
 * enforce atomic mutual exclusion for active (non-cancelled) doctor slots
 * without making the Appointment compound index unique.
 */
const slotLockSchema = new mongoose.Schema(
  {
    slotKey: {
      type: String,
      required: true,
      unique: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model('SlotLock', slotLockSchema, 'SlotLock');
