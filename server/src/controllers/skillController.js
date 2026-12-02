const db = require('../config/db');

// GET /api/skills
async function getSkills(req, res) {
  try {
    const [rows] = await db.query('SELECT id, name FROM skills ORDER BY name');
    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// GET /api/my-skills
async function getMySkills(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT user_skills.id, user_skills.type, skills.name AS skill_name
       FROM user_skills
       JOIN skills ON skills.id = user_skills.skill_id
       WHERE user_skills.user_id = ?`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// POST /api/my-skills
async function addMySkill(req, res) {
  try {
    const skillId = req.body.skill_id;
    const type = req.body.type;

    if (!skillId || (type !== 'teach' && type !== 'learn')) {
      return res.status(400).json({ message: 'Choose a skill and teach or learn' });
    }

    const [existing] = await db.query(
      'SELECT id FROM user_skills WHERE user_id = ? AND skill_id = ? AND type = ?',
      [req.user.id, skillId, type]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'You already added this skill' });
    }

    await db.query('INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, ?)', [
      req.user.id,
      skillId,
      type,
    ]);
    res.status(201).json({ message: 'Skill added' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// DELETE /api/my-skills/:id
async function deleteMySkill(req, res) {
  try {
    await db.query('DELETE FROM user_skills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Skill removed' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

// GET /api/matches
async function getMatches(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT users.id AS user_id, users.name AS user_name, skills.id AS skill_id, skills.name AS skill_name
       FROM user_skills AS mine
       JOIN user_skills AS theirs ON theirs.skill_id = mine.skill_id AND theirs.type = 'teach'
       JOIN users ON users.id = theirs.user_id
       JOIN skills ON skills.id = mine.skill_id
       WHERE mine.user_id = ? AND mine.type = 'learn' AND theirs.user_id != ?`,
      [req.user.id, req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}

module.exports = { getSkills, getMySkills, addMySkill, deleteMySkill, getMatches };
