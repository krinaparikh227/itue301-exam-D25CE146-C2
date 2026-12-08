const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function getAdminOverview(req, res, next) {
  try {
    const [users, doctors, appointments] = await Promise.all([
      User.find({}, '_id name email phone role createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      Doctor.find({}, '_id name specialization consultationFee isAvailable')
        .sort({ name: 1 })
        .lean(),
      Appointment.find({})
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name specialization')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        users,
        doctors,
        appointments,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminOverview,
};
