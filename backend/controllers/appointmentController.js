const crypto = require('crypto');
const mongoose = require('mongoose');
const appointmentEvents = require('../events/appointmentEvents');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const SlotLock = require('../models/SlotLock');
const User = require('../models/User');
const {
  APPOINTMENT_STATUSES,
  NEXT_STATUS_MAP,
  calculateAppointmentFee,
  normalizeDateUTC,
} = require('../utils/constants');

function generateAppointmentNo() {
  const randomDigits = crypto.randomInt(100000, 999999);
  return `MS${Date.now()}${randomDigits}`;
}

function buildSlotKey(doctorId, normalizedDate, timeSlot) {
  return `${doctorId.toString()}_${normalizedDate.toISOString()}_${timeSlot}`;
}

function isSlotConflictError(err) {
  if (!err) return false;
  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    return keys.includes('slotKey');
  }
  return (
    err.code === 112 ||
    (typeof err.hasErrorLabel === 'function' &&
      err.hasErrorLabel('TransientTransactionError'))
  );
}

function isTransactionUnsupportedError(err) {
  return (
    err?.code === 20 ||
    err?.message?.includes('Transaction numbers are only allowed')
  );
}

async function createAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    // STEP 2: Verify doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.',
      });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable.',
      });
    }

    const normalizedDate = normalizeDateUTC(date);

    // STEP 3: Fast pre-check for duplicate non-cancelled slot
    const existingAppointment = await Appointment.findOne({
      doctorId: doctor._id,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    }).lean();

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message:
          'This doctor already has an appointment at the selected time slot.',
      });
    }

    // STEP 4: Server-side fee calculation (ignores any client-supplied fee)
    const fee = calculateAppointmentFee(doctor.consultationFee, visitType);
    const slotKey = buildSlotKey(doctor._id, normalizedDate, timeSlot);

    // STEP 5 & 6: Atomic slot reservation + Appointment creation inside a MongoDB transaction
    let savedAppointment = null;
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const appointmentNo = generateAppointmentNo();
        const [created] = await Appointment.create(
          [
            {
              appointmentNo,
              patientId: req.user.id,
              doctorId: doctor._id,
              date: normalizedDate,
              timeSlot,
              visitType,
              fee,
              status: 'booked',
            },
          ],
          { session },
        );

        await SlotLock.create(
          [
            {
              slotKey,
              doctorId: doctor._id,
              date: normalizedDate,
              timeSlot,
              appointmentId: created._id,
            },
          ],
          { session },
        );

        savedAppointment = created;
      });
    } catch (txErr) {
      if (isSlotConflictError(txErr)) {
        return res.status(409).json({
          success: false,
          message:
            'This doctor already has an appointment at the selected time slot.',
        });
      }

      if (isTransactionUnsupportedError(txErr)) {
        // Atomic SlotLock fallback for standalone MongoDB deployments without replica sets
        const placeholderLockId = new mongoose.Types.ObjectId();
        try {
          await SlotLock.create({
            slotKey,
            doctorId: doctor._id,
            date: normalizedDate,
            timeSlot,
            appointmentId: placeholderLockId,
          });
        } catch (lockErr) {
          if (lockErr.code === 11000) {
            return res.status(409).json({
              success: false,
              message:
                'This doctor already has an appointment at the selected time slot.',
            });
          }
          throw lockErr;
        }

        try {
          savedAppointment = await Appointment.create({
            appointmentNo: generateAppointmentNo(),
            patientId: req.user.id,
            doctorId: doctor._id,
            date: normalizedDate,
            timeSlot,
            visitType,
            fee,
            status: 'booked',
          });
          await SlotLock.updateOne(
            { slotKey },
            { $set: { appointmentId: savedAppointment._id } },
          );
        } catch (saveErr) {
          await SlotLock.deleteOne({ slotKey });
          throw saveErr;
        }
      } else {
        throw txErr;
      }
    } finally {
      await session.endSession();
    }

    // Emit asynchronous reminder event without blocking the HTTP 201 response
    try {
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: savedAppointment.appointmentNo,
        doctorName: doctor.name,
        date: savedAppointment.date,
        timeSlot: savedAppointment.timeSlot,
      });
    } catch (eventErr) {
      console.error('[REMINDER] emit error:', eventErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointmentNo: savedAppointment.appointmentNo,
      data: savedAppointment,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDoctorAppointments(req, res, next) {
  try {
    const doctorUser = await User.findById(req.user.id).lean();
    let doctor = await Doctor.findOne({ userId: req.user.id }).lean();

    if (!doctor && doctorUser?.name) {
      doctor = await Doctor.findOne({
        name: new RegExp(`^${doctorUser.name.trim()}$`, 'i'),
      }).lean();
    }

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile linked to this account was not found.',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate('patientId', 'name email phone')
      .sort({ date: 1, timeSlot: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status booked can be cancelled.',
      });
    }

    const slotKey = buildSlotKey(
      appointment.doctorId,
      appointment.date,
      appointment.timeSlot,
    );

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        appointment.status = 'cancelled';
        await appointment.save({ session });
        await SlotLock.deleteOne({ slotKey }, { session });
      });
    } catch (txErr) {
      if (isTransactionUnsupportedError(txErr)) {
        appointment.status = 'cancelled';
        await appointment.save();
        await SlotLock.deleteOne({ slotKey });
      } else {
        throw txErr;
      }
    } finally {
      await session.endSession();
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const [doctor, doctorUser] = await Promise.all([
      Doctor.findById(appointment.doctorId).lean(),
      User.findById(req.user.id).lean(),
    ]);

    const ownsAppointment =
      doctor &&
      (doctor.userId
        ? doctor.userId.toString() === req.user.id
        : Boolean(doctorUser) &&
          doctor.name.trim().toLowerCase() ===
            doctorUser.name.trim().toLowerCase());

    if (!ownsAppointment) {
      return res.status(403).json({
        success: false,
        message:
          'Forbidden. You can only update status for your own appointments.',
      });
    }

    const allowedNextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!allowedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Appointments in '${appointment.status}' state cannot be updated further.`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus !== undefined) {
      if (!APPOINTMENT_STATUSES.includes(requestedStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status '${requestedStatus}'.`,
        });
      }
      if (requestedStatus !== allowedNextStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Next allowed status is '${allowedNextStatus}'.`,
        });
      }
    }

    appointment.status = allowedNextStatus;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${appointment.status}'.`,
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
