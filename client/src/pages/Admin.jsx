import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';

function Admin() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  async function loadUsers() {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/admin/users', { headers: { Authorization: 'Bearer ' + token } });
      setUsers(response.data);
    } catch (err) {
      setError('Could not load users (only admin can see this page)');
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    loadUsers();
  }, []);

  async function handleDelete(id) {
    setError('');
    try {
      const token = localStorage.getItem('token');
      await api.delete('/admin/users/' + id, { headers: { Authorization: 'Bearer ' + token } });
      loadUsers();
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError('Cannot reach the server');
      }
    }
  }

  return (
    <div>
      <h1>Admin - All users</h1>
      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>{user.role}</td>
              <td>
                {user.role === 'student' && (
                  <button className="btn-danger" onClick={() => handleDelete(user.id)}>Delete</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Admin;
