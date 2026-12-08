// Colour-map object for parcel status pill badges
const STATUS_COLORS = {
  booked: { backgroundColor: '#93c5fd', color: '#1e3a8a' },
  'in-transit': { backgroundColor: '#fdba74', color: '#7c2d12' },
  'out-for-delivery': { backgroundColor: '#d8b4fe', color: '#4c1d95' },
  delivered: { backgroundColor: '#86efac', color: '#14532d' },
  cancelled: { backgroundColor: '#d1d5db', color: '#374151' }
};

export function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  const pillStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <div className="parcel-card">
      <div>
        <div className="parcel-header">
          <span className="tracking-id">{trackingId}</span>
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
        </div>

        <div style={{ margin: '10px 0' }}>
          <span className="status-pill" style={pillStyle}>
            {status}
          </span>
        </div>

        <div className="parcel-details">
          <div>
            <strong>Destination:</strong> {destinationCity}
          </div>
          <div>
            <strong>Weight:</strong> {weightKg} kg
          </div>
          <div>
            <strong>Service:</strong> {serviceType}
          </div>
          <div>
            <strong>Charge:</strong> ₹{charge}
          </div>
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="neo-btn neo-btn-danger"
          onClick={function () {
            onCancel(trackingId);
          }}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
