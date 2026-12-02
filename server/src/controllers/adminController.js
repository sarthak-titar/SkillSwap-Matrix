const db = require('../config/db');

// GET /api/admin/users
async function getUsers(req, res) {
  try {
    const [rows] = await db.query('SELECT id, name, email, role FROM users');
    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// DELETE /api/admin/users/:id
async function deleteUser(req, res) {
  try {
    if (req.params.id == req.user.id) {
      return res.status(400).json({ message: 'You cannot delete yourself' });
    }
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

module.exports = { getUsers, deleteUser };
