import { Link } from 'react-router-dom';

function Home() {
  const token = localStorage.getItem('token');

  return (
    <div>
      <h1>CDAC SkillSwap</h1>
      <p>Teach the skills you know. Learn the ones you need.</p>
      {token ? (
        <Link to="/matches" className="btn">See my matches</Link>
      ) : (
        <Link to="/register" className="btn">Get started</Link>
      )}
    </div>
  );
}

export default Home;
