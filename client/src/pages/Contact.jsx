import { useState } from 'react';
import api from '../services/api.js';

function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await api.post('/contact', { name: name, email: email, message: message });
      setSuccess(response.data.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError('Cannot reach the server');
      }
    }
  }

  return (
    <div className="form-page">
      <h1>Contact us</h1>
      <form onSubmit={handleSubmit}>
        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />

        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label>Message</label>
        <textarea rows="4" value={message} onChange={(e) => setMessage(e.target.value)} />

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

export default Contact;
