import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ParcelCard } from '../components/ParcelCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export function MyParcelsPage() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(
    function () {
      async function loadParcels() {
        setLoading(true);
        setError('');

        try {
          const res = await fetch(`${API_URL}/parcels/my`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          if (res.status === 401) {
            logout();
            navigate('/');
            return;
          }

          if (!res.ok) {
            throw new Error('Request failed');
          }

          const data = await res.json();
          setParcels(data.parcels || []);
        } catch (err) {
          setError('Unable to load your parcels. Please try again.');
        } finally {
          setLoading(false);
        }
      }

      loadParcels();
    },
    [token, logout, navigate]
  );

  async function handleCancel(trackingId) {
    const targetParcel = parcels.find(function (item) {
      return item.trackingId === trackingId;
    });

    if (!targetParcel) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/parcels/${targetParcel._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Could not cancel parcel.');
        return;
      }

      // Update only the cancelled parcel in state (no full re-fetch)
      const updatedList = parcels.map(function (item) {
        if (item._id === targetParcel._id) {
          return data.parcel;
        }
        return item;
      });
      setParcels(updatedList);
    } catch (err) {
      setError('Unable to cancel parcel. Please try again.');
    }
  }

  // Filter already-fetched parcels on the client side during render
  const filteredParcels = parcels.filter(function (parcel) {
    if (statusFilter === 'All') {
      return true;
    }
    return parcel.status === statusFilter;
  });

  return (
    <div className="neo-card">
      <div className="toolbar-row">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Track your booked shipments or cancel pending bookings.
          </p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <label className="form-label">Filter by Status</label>
          <select
            className="neo-select"
            value={statusFilter}
            onChange={function (e) {
              setStatusFilter(e.target.value);
            }}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="in-transit">in-transit</option>
            <option value="out-for-delivery">out-for-delivery</option>
            <option value="delivered">delivered</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>
      </div>

      {loading && <div className="alert-box alert-info">Loading your parcels...</div>}

      {!loading && error && <div className="alert-box alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="alert-box alert-info">No parcels found for the selected status.</div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map(function (parcel) {
            return (
              <ParcelCard
                key={parcel._id}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={handleCancel}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
