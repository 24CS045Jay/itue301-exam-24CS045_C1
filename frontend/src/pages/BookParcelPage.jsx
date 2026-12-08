import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export function BookParcelPage() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  // Derived estimated charge calculated during render (not stored in separate state)
  const numericWeight = Number(weightKg) || 0;
  let calculatedCharge = 50 + 20 * numericWeight;
  if (serviceType === 'express') {
    calculatedCharge = calculatedCharge * 1.5;
  }
  const estimatedCharge = Math.round(calculatedCharge);

  useEffect(function () {
    async function fetchHubs() {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        const data = await res.json();
        if (res.ok && data.hubs) {
          setHubs(data.hubs);
          const firstOperational = data.hubs.find(function (hub) {
            return hub.isOperational;
          });
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          } else if (data.hubs.length > 0) {
            setOriginHubId(data.hubs[0]._id);
          }
        }
      } catch (err) {
        setError('Unable to load pickup hubs.');
      }
    }

    fetchHubs();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBookedTrackingId('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          originHubId: originHubId,
          destinationCity: destinationCity,
          weightKg: Number(weightKg),
          serviceType: serviceType
        })
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Failed to book parcel.');
      } else {
        setBookedTrackingId(data.parcel.trackingId);
        setDestinationCity('');
        setWeightKg('1');
      }
    } catch (err) {
      setError('Network error while booking parcel.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="neo-card" style={{ maxWidth: '580px', margin: '0 auto' }}>
      <h1 className="page-title">Book a Parcel</h1>
      <p className="page-subtitle">
        Select an operational origin hub, enter destination details, and confirm booking.
      </p>

      {error && <div className="alert-box alert-error">{error}</div>}
      {bookedTrackingId && (
        <div className="alert-box alert-success">
          Parcel booked successfully! Your Tracking ID: <strong>{bookedTrackingId}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Origin Hub</label>
          <select
            className="neo-select"
            value={originHubId}
            onChange={function (e) {
              setOriginHubId(e.target.value);
            }}
            required
          >
            <option value="">-- Select Origin Hub --</option>
            {hubs.map(function (hub) {
              return (
                <option key={hub._id} value={hub._id}>
                  {hub.name} ({hub.city}) {hub.isOperational ? '' : '[Not Operational]'}
                </option>
              );
            })}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Destination City</label>
          <input
            type="text"
            className="neo-input"
            value={destinationCity}
            onChange={function (e) {
              setDestinationCity(e.target.value);
            }}
            placeholder="e.g. Rajkot"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Weight (kg) [0.1 - 30]</label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            max="30"
            className="neo-input"
            value={weightKg}
            onChange={function (e) {
              setWeightKg(e.target.value);
            }}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Service Type</label>
          <select
            className="neo-select"
            value={serviceType}
            onChange={function (e) {
              setServiceType(e.target.value);
            }}
          >
            <option value="standard">Standard</option>
            <option value="express">Express (1.5x)</option>
          </select>
        </div>

        <div className="estimate-box">
          Estimated charge: ₹{estimatedCharge}
        </div>

        <button type="submit" className="neo-btn" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Booking Parcel...' : 'Book Parcel'}
        </button>
      </form>
    </div>
  );
}
