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

  const doctorPasswordHash = await bcrypt.hash('DoctorPass123', 10);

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
