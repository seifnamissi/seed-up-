const requireRoles = (...allowedRoles) => (req, res, next) => {
  const userRoles = req.user?.roles || [];
  const allowed = allowedRoles.some((role) => userRoles.includes(role));
  if (!allowed) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  return next();
};

module.exports = { requireRoles };
