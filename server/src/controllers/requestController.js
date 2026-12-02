const db = require('../config/db');

// POST /api/requests
async function sendRequest(req, res) {
  try {
    const toUserId = req.body.to_user_id;
    const skillId = req.body.skill_id;

    if (!toUserId || !skillId) {
      return res.status(400).json({ message: 'to_user_id and skill_id are required' });
    }
    if (toUserId == req.user.id) {
      return res.status(400).json({ message: 'You cannot send a request to yourself' });
    }

    const [old] = await db.query(
      'SELECT id FROM requests WHERE from_user_id = ? AND to_user_id = ? AND skill_id = ?',
      [req.user.id, toUserId, skillId]
    );
    if (old.length > 0) {
      return res.status(400).json({ message: 'You already sent this request' });
    }

    await db.query('INSERT INTO requests (from_user_id, to_user_id, skill_id) VALUES (?, ?, ?)', [
      req.user.id,
      toUserId,
      skillId,
    ]);
    res.status(201).json({ message: 'Request sent' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// GET /api/requests
async function getRequests(req, res) {
  try {
    const [sent] = await db.query(
      `SELECT requests.id, requests.status, users.name AS other_name, skills.name AS skill_name,
       IF(requests.status = 'accepted', users.email, NULL) AS other_email
       FROM requests
       JOIN users ON users.id = requests.to_user_id
       JOIN skills ON skills.id = requests.skill_id
       WHERE requests.from_user_id = ?`,
      [req.user.id]
    );

    const [received] = await db.query(
      `SELECT requests.id, requests.status, users.name AS other_name, skills.name AS skill_name,
       IF(requests.status = 'accepted', users.email, NULL) AS other_email
       FROM requests
       JOIN users ON users.id = requests.from_user_id
       JOIN skills ON skills.id = requests.skill_id
       WHERE requests.to_user_id = ?`,
      [req.user.id]
    );

    res.json({ sent: sent, received: received });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// PUT /api/requests/:id
async function updateRequest(req, res) {
  try {
    const status = req.body.status;
    if (status !== 'accepted' && status !== 'rejected') {
      return res.status(400).json({ message: 'Status must be accepted or rejected' });
    }

    const [result] = await db.query('UPDATE requests SET status = ? WHERE id = ? AND to_user_id = ?', [
      status,
      req.params.id,
      req.user.id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(403).json({ message: 'You cannot change this request' });
    }
    res.json({ message: 'Request ' + status });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

module.exports = { sendRequest, getRequests, updateRequest };
