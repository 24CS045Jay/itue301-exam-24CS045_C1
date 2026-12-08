import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ROLE_INFO = {
  customer: {
    label: 'Customer',
    subtitle: 'Book new parcels, view tracking IDs, and cancel pending shipments.',
    demoEmail: '',
    demoPassword: ''
  },
  agent: {
    label: 'Delivery Agent',
    subtitle: 'Access the lazy-loaded Agent Panel to manage parcel delivery updates.',
    demoEmail: 'agent@swiftparcel.com',
    demoPassword: 'agent123'
  },
  admin: {
    label: 'Admin',
    subtitle: 'Sign in with an administrator account provisioned in MongoDB.',
    demoEmail: 'admin@swiftparcel.com',
    demoPassword: 'admin123'
  }
};

export function LoginPage() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('customer');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function handleRoleChange(newRole) {
    setSelectedRole(newRole);
    setError('');
    setMessage('');

    // Registration is only allowed for customers (role is always 'customer' on backend)
    if (newRole !== 'customer') {
      setIsRegisterMode(false);
    }
  }

  function fillDemoCredentials() {
    const info = ROLE_INFO[selectedRole];
    if (info.demoEmail) {
      setEmail(info.demoEmail);
      setPassword(info.demoPassword);
      setError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (isRegisterMode) {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone })
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || 'Registration failed.');
        } else {
          setMessage('Customer account created! Please login now.');
          setIsRegisterMode(false);
          setPassword('');
        }
      } else {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || 'Login failed.');
        } else {
          if (data.customer.role !== selectedRole) {
            setError(
              `This account has role "${data.customer.role}". Please select the "${ROLE_INFO[data.customer.role]?.label || data.customer.role}" role button.`
            );
            return;
          }

          login(data.customer, data.token);

          if (data.customer.role === 'agent') {
            navigate('/agent');
          } else if (data.customer.role === 'admin') {
            navigate('/my-parcels');
          } else {
            navigate('/my-parcels');
          }
        }
      }
    } catch (err) {
      setError('Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  }

  const activeInfo = ROLE_INFO[selectedRole];

  return (
    <div className="neo-card" style={{ maxWidth: '520px', margin: '0 auto' }}>
      <h1 className="page-title">
        {isRegisterMode ? 'Customer Registration' : `${activeInfo.label} Login`}
      </h1>
      <p className="page-subtitle">{activeInfo.subtitle}</p>

      <div className="form-group">
        <span className="form-label">Select User Role:</span>
        <div className="role-selector">
          <button
            type="button"
            className={`role-tab ${selectedRole === 'customer' ? 'active' : ''}`}
            onClick={function () {
              handleRoleChange('customer');
            }}
          >
            Customer
          </button>
          <button
            type="button"
            className={`role-tab ${selectedRole === 'agent' ? 'active' : ''}`}
            onClick={function () {
              handleRoleChange('agent');
            }}
          >
            Delivery Agent
          </button>
          <button
            type="button"
            className={`role-tab ${selectedRole === 'admin' ? 'active' : ''}`}
            onClick={function () {
              handleRoleChange('admin');
            }}
          >
            Admin
          </button>
        </div>
      </div>

      {!isRegisterMode && activeInfo.demoEmail && (
        <div className="alert-box alert-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span>
            Demo {activeInfo.label}: <strong>{activeInfo.demoEmail}</strong> /{' '}
            <strong>{activeInfo.demoPassword}</strong>
          </span>
          <button
            type="button"
            className="neo-btn neo-btn-warning"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            onClick={fillDemoCredentials}
          >
            Fill Demo
          </button>
        </div>
      )}

      {error && <div className="alert-box alert-error">{error}</div>}
      {message && <div className="alert-box alert-success">{message}</div>}

      <form onSubmit={handleSubmit}>
        {isRegisterMode && (
          <>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="neo-input"
                value={name}
                onChange={function (e) {
                  setName(e.target.value);
                }}
                placeholder="e.g. Jay Ladva"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="neo-input"
                value={phone}
                onChange={function (e) {
                  setPhone(e.target.value);
                }}
                placeholder="e.g. 9876543210"
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            type="email"
            className="neo-input"
            value={email}
            onChange={function (e) {
              setEmail(e.target.value);
            }}
            placeholder={activeInfo.demoEmail || 'e.g. jay@example.com'}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            type="password"
            className="neo-input"
            value={password}
            onChange={function (e) {
              setPassword(e.target.value);
            }}
            placeholder="Enter your password"
            required
          />
        </div>

        <button type="submit" className="neo-btn" disabled={loading} style={{ width: '100%' }}>
          {loading
            ? 'Please wait...'
            : isRegisterMode
              ? 'Register as Customer'
              : `Login as ${activeInfo.label}`}
        </button>
      </form>

      {selectedRole === 'customer' ? (
        <div style={{ marginTop: '18px', textAlign: 'center' }}>
          <button
            type="button"
            className="neo-btn neo-btn-secondary"
            onClick={function () {
              setIsRegisterMode(!isRegisterMode);
              setError('');
              setMessage('');
            }}
          >
            {isRegisterMode ? 'Already have an account? Login' : 'New customer? Create account'}
          </button>
        </div>
      ) : (
        <p style={{ marginTop: '14px', fontSize: '0.88rem', fontWeight: 700, textAlign: 'center' }}>
          Note: {activeInfo.label} accounts are created directly in MongoDB (registration always creates a Customer).
        </p>
      )}
    </div>
  );
}
