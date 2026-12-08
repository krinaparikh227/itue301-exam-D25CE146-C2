const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { USER_ROLES } = require('../utils/constants');

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body || {};

    // Validate password before hashing, and gather any schema errors on other fields together
    if (!password || String(password).length < 6) {
      const candidate = new User({
        name,
        email,
        phone,
        password: 'placeholder-for-sync-validation',
      });
      const syncErr = candidate.validateSync();
      const errors = syncErr
        ? Object.values(syncErr.errors).map((item) => item.message)
        : [];
      errors.unshift(
        !password
          ? 'Password is required.'
          : 'Password must be at least 6 characters long.',
      );
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    // Role is strictly forced to 'patient'; any client-supplied role is ignored
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'patient',
    });

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (role !== undefined && !USER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${USER_ROLES.join(', ')}.`,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password',
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(
      String(password),
      user.password,
    );
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (role !== undefined && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as '${user.role}', not '${role}'.`,
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );

    return res.status(200).json({
      success: true,
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
};
