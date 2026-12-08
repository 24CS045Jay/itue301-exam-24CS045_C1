// 404 handler for unknown routes
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

// Global error handler: maps Mongoose errors to clean JSON with no stack trace
function errorHandler(err, req, res, next) {
  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = [];
    for (const key in err.errors) {
      messages.push(err.errors[key].message);
    }
    return res.status(400).json({
      success: false,
      message: messages.join(', '),
      errors: messages
    });
  }

  // MongoDB duplicate key error (e.g. email or trackingId already exists)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `${duplicateField} already exists.`
    });
  }

  // Mongoose invalid ObjectId error
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format.'
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  return res.status(statusCode).json({
    success: false,
    message: message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
