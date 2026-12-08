function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

function getDuplicateKeyMessage(err) {
  const keys = Object.keys(err.keyPattern || err.keyValue || {});
  if (keys.includes('email')) {
    return 'Email already registered.';
  }
  if (keys.includes('slotKey')) {
    return 'This doctor already has an appointment at the selected time slot.';
  }
  if (keys.includes('appointmentNo')) {
    return 'Appointment number conflict. Please retry your booking.';
  }
  return 'A record with these unique details already exists.';
}

function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: errors[0] || 'Validation failed.',
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format provided.',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: getDuplicateKeyMessage(err),
    });
  }

  const statusCode =
    err.statusCode && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? 'Internal server error.'
        : err.message || 'Request could not be completed.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
