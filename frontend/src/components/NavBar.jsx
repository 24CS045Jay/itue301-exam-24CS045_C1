import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export function NavBar() {
  const { token, role, customer, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        SwiftParcel
      </Link>

      <div className="nav-links">
        {!token && (
          <Link to="/" className="nav-link">
            Login
          </Link>
        )}

        {token && role === 'customer' && (
          <>
            <Link to="/book" className="nav-link">
              Book Parcel
            </Link>
            <Link to="/my-parcels" className="nav-link">
              My Parcels
            </Link>
          </>
        )}

        {token && role === 'agent' && (
          <Link to="/agent" className="nav-link">
            Agent Panel
          </Link>
        )}

        {token && role === 'admin' && (
          <Link to="/my-parcels" className="nav-link">
            Dashboard
          </Link>
        )}

        {token && (
          <>
            <span style={{ fontWeight: 800, padding: '0 6px' }}>
              Hi, {customer ? customer.name : role}
              <span className="role-badge">{role}</span>
            </span>
            <button type="button" onClick={handleLogout} className="neo-btn neo-btn-danger">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
