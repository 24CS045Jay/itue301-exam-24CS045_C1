// Validates POST /api/v1/parcels request body before any database call
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string.'
    });
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number.'
    });
  }

  if (serviceType !== undefined && serviceType !== 'standard' && serviceType !== 'express') {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express.'
    });
  }

  next();
}

module.exports = validateParcel;
