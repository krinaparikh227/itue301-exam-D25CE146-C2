const mongoose = require('mongoose');

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured in environment variables.');
  }

  const connection = await mongoose.connect(mongoUri);
  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`,
  );
  return connection;
}

module.exports = connectDB;
