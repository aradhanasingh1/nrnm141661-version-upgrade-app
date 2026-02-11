const { verify } = require('../services/jwt');

module.exports = function (requiredRoles = []) {
  return function (req, res, next) {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
      const decoded = verify(token);
      req.user = decoded;

      // Authorization Check
      if (requiredRoles.length > 0 && !requiredRoles.includes(decoded.role)) {
        return res.status(403).json({ message: 'Forbidden: You do not have permission' });
      }

      next();
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
  };
};