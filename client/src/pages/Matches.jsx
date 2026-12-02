import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';

function Matches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    async function loadMatches() {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get('/matches', { headers: { Authorization: 'Bearer ' + token } });
        setMatches(response.data);
      } catch (err) {
        setError('Could not load matches');
      }
    }

    loadMatches();
  }, []);

  async function handleRequest(match) {
    setMessage('');
    setError('');

    try {
      const token = localStorage.getItem('token');
      await api.post('/requests', { to_user_id: match.user_id, skill_id: match.skill_id }, { headers: { Authorization: 'Bearer ' + token } });
      setMessage('Request sent to ' + match.user_name);
    } catch (err) {
      if (err.response && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Could not send the request');
      }
    }
  }

  return (
    <div>
      <h1>Matches</h1>
      <p>These students can teach you a skill you want to learn.</p>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      {matches.length === 0 ? (
        <p className="muted">No matches yet. Add some skills you want to learn on the My Skills page.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Can teach</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {matches.map((match) => (
              <tr key={match.user_id + '-' + match.skill_id}>
                <td>{match.user_name}</td>
                <td>{match.skill_name}</td>
                <td>
                  <button onClick={() => handleRequest(match)}>Send request</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Matches;
