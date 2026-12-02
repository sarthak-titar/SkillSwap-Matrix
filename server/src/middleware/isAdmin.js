function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can do this' });
  }
  next();
}

module.exports = isAdmin;
