import { Link, NavLink, useNavigate } from 'react-router-dom';

function Navbar() {
  const navigate = useNavigate();

  const userText = localStorage.getItem('user');
  let user = null;
  if (userText) {
    user = JSON.parse(userText);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">CDAC SkillSwap</Link>
        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>

          {user && <NavLink to="/my-skills">My Skills</NavLink>}
          {user && <NavLink to="/matches">Matches</NavLink>}
          {user && <NavLink to="/requests">Requests</NavLink>}
          {user && user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}

          {user ? (
            <>
              <span className="muted">{user.name}</span>
              <button type="button" className="link-button" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
