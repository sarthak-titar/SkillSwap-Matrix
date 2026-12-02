import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';

function MySkills() {
  const navigate = useNavigate();
  const [allSkills, setAllSkills] = useState([]);
  const [mySkills, setMySkills] = useState([]);
  const [skillId, setSkillId] = useState('');
  const [type, setType] = useState('teach');
  const [error, setError] = useState('');

  async function loadMySkills() {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/my-skills', { headers: { Authorization: 'Bearer ' + token } });
      setMySkills(response.data);
    } catch (err) {
      setError('Could not load your skills');
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    async function loadAllSkills() {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get('/skills', { headers: { Authorization: 'Bearer ' + token } });
        setAllSkills(response.data);
      } catch (err) {
        setError('Could not load skills');
      }
    }

    loadAllSkills();
    loadMySkills();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');

    try {
      const token = localStorage.getItem('token');
      await api.post('/my-skills', { skill_id: skillId, type: type }, { headers: { Authorization: 'Bearer ' + token } });
      loadMySkills();
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError('Cannot reach the server');
      }
    }
  }

  async function handleDelete(id) {
    try {
      const token = localStorage.getItem('token');
      await api.delete('/my-skills/' + id, { headers: { Authorization: 'Bearer ' + token } });
      loadMySkills();
    } catch (err) {
      setError('Could not remove the skill');
    }
  }

  return (
    <div>
      <h1>My Skills</h1>

      <form onSubmit={handleAdd} className="form-page">
        <label>Skill</label>
        <select value={skillId} onChange={(e) => setSkillId(e.target.value)}>
          <option value="">-- choose a skill --</option>
          {allSkills.map((skill) => (
            <option key={skill.id} value={skill.id}>{skill.name}</option>
          ))}
        </select>

        <label>I want to</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="teach">Teach this</option>
          <option value="learn">Learn this</option>
        </select>

        {error && <p className="error">{error}</p>}
        <button type="submit">Add skill</button>
      </form>

      <h2>My list</h2>
      {mySkills.length === 0 ? (
        <p className="muted">You have not added any skills yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Skill</th>
              <th>Type</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {mySkills.map((item) => (
              <tr key={item.id}>
                <td>{item.skill_name}</td>
                <td>{item.type}</td>
                <td>
                  <button className="btn-danger" onClick={() => handleDelete(item.id)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default MySkills;
