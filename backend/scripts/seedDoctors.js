require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Shah',
    specialization: 'Cardiologist',
    consultationFee: 800,
    isAvailable: true,
    account: {
      email: 'aarav@medislot.in',
      phone: '9876543201',
    },
  },
  {
    name: 'Dr. Meera Patel',
    specialization: 'Dermatologist',
    consultationFee: 600,
    isAvailable: true,
    account: {
      email: 'meera@medislot.in',
      phone: '9876543202',
    },
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Orthopedic',
    consultationFee: 1000,
    isAvailable: false,
    account: {
      email: 'rohan@medislot.in',
      phone: '9876543203',
    },
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
    account: {
      email: 'priya@medislot.in',
      phone: '9876543204',
    },
  },
];

async function seedDoctors() {
  await connectDB();

  const [doctorPasswordHash, patientPasswordHash, adminPasswordHash] =
    await Promise.all([
      bcrypt.hash('DoctorPass123', 10),
      bcrypt.hash('PatientPass123', 10),
      bcrypt.hash('AdminPass123', 10),
    ]);

  // Seed demo Patient and Admin accounts idempotently
  await User.findOneAndUpdate(
    { email: 'patient@medislot.in' },
    {
      $setOnInsert: {
        name: 'Asha Patel',
        email: 'patient@medislot.in',
        password: patientPasswordHash,
        phone: '9876543210',
        role: 'patient',
      },
    },
    { upsert: true, new: true, runValidators: true },
  );

  await User.findOneAndUpdate(
    { email: 'admin@medislot.in' },
    {
      $setOnInsert: {
        name: 'Clinic Administrator',
        email: 'admin@medislot.in',
        password: adminPasswordHash,
        phone: '9876543299',
        role: 'admin',
      },
    },
    { upsert: true, new: true, runValidators: true },
  );

  for (const item of SEED_DOCTORS) {
    const doctorUser = await User.findOneAndUpdate(
      { email: item.account.email },
      {
        $setOnInsert: {
          name: item.name,
          email: item.account.email,
          password: doctorPasswordHash,
          phone: item.account.phone,
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    await Doctor.findOneAndUpdate(
      { name: item.name, specialization: item.specialization },
      {
        $set: {
          consultationFee: item.consultationFee,
          isAvailable: item.isAvailable,
          userId: doctorUser._id,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );
  }

  const totalDoctors = await Doctor.countDocuments();
  console.log(`Seed complete. Total doctors in database: ${totalDoctors}`);
  console.log('Seeded login accounts:');
  console.log('  Patient -> patient@medislot.in / PatientPass123');
  console.log('  Doctor  -> aarav@medislot.in / DoctorPass123');
  console.log('  Admin   -> admin@medislot.in / AdminPass123');

  if (totalDoctors < 3) {
    throw new Error('Expected at least 3 doctors in database after seeding.');
  }

  await mongoose.disconnect();
}

seedDoctors().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
