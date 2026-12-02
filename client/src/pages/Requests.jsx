import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';

function Requests() {
  const navigate = useNavigate();
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [error, setError] = useState('');
  const [shownId, setShownId] = useState(null);

  async function loadRequests() {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/requests', { headers: { Authorization: 'Bearer ' + token } });
      setSent(response.data.sent);
      setReceived(response.data.received);
    } catch (err) {
      setError('Could not load requests');
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    loadRequests();
  }, []);

  async function handleAnswer(id, status) {
    try {
      const token = localStorage.getItem('token');
      await api.put('/requests/' + id, { status: status }, { headers: { Authorization: 'Bearer ' + token } });
      loadRequests();
    } catch (err) {
      setError('Could not update the request');
    }
  }

  return (
    <div>
      <h1>Requests</h1>
      {error && <p className="error">{error}</p>}

      <h2>Requests I received</h2>
      {received.length === 0 ? (
        <p className="muted">No requests received.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>From</th>
              <th>Skill</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {received.map((item) => (
              <tr key={item.id}>
                <td>{item.other_name}</td>
                <td>{item.skill_name}</td>
                <td>{item.status}</td>
                <td>
                  {item.status === 'pending' && (
                    <>
                      <button onClick={() => handleAnswer(item.id, 'accepted')}>Accept</button>{' '}
                      <button className="btn-danger" onClick={() => handleAnswer(item.id, 'rejected')}>Reject</button>
                    </>
                  )}
                  {item.status === 'accepted' && (
                    shownId === item.id ? (
                      <span>{item.other_email}</span>
                    ) : (
                      <button onClick={() => setShownId(item.id)}>See contact details</button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Requests I sent</h2>
      {sent.length === 0 ? (
        <p className="muted">No requests sent.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>To</th>
              <th>Skill</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sent.map((item) => (
              <tr key={item.id}>
                <td>{item.other_name}</td>
                <td>{item.skill_name}</td>
                <td>{item.status}</td>
                <td>
                  {item.status === 'accepted' && (
                    shownId === item.id ? (
                      <span>{item.other_email}</span>
                    ) : (
                      <button onClick={() => setShownId(item.id)}>See contact details</button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Requests;
