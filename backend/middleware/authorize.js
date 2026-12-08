// Role-based access middleware: returns 403 if user role is not allowed
function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission for this action.'
      });
    }
    next();
  };
}

module.exports = authorize;
