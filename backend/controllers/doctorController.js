const mongoose = require('mongoose');
const cache = require('../config/cache');
const Doctor = require('../models/Doctor');

async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = cache.get(cache.DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find(
      {},
      '_id name specialization consultationFee isAvailable',
    )
      .sort({ name: 1 })
      .lean();

    cache.set(
      cache.DOCTORS_CACHE_KEY,
      doctors,
      cache.DOCTORS_CACHE_TTL_SECONDS,
    );
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      data: doctors,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateDoctorAvailability(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID format.',
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (req.body?.isAvailable !== undefined) {
      if (typeof req.body.isAvailable !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isAvailable must be a boolean value.',
        });
      }
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    cache.del(cache.DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      data: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDoctors,
  updateDoctorAvailability,
};
