export default function AgentPanel() {
  return (
    <div className="neo-card">
      <h1 className="page-title">Delivery Agent Panel</h1>
      <p className="page-subtitle">
        Lazy-loaded operations workspace restricted to users with the <strong>agent</strong> role.
      </p>

      <div className="alert-box alert-info">
        <strong>Status Updates Placeholder:</strong> Delivery agents use{' '}
        <code>PATCH /api/v1/parcels/:id/status</code> to move parcels forward through{' '}
        <code>booked → in-transit → out-for-delivery → delivered</code> and{' '}
        <code>PATCH /api/v1/hubs/:id</code> to toggle hub operational status.
      </div>
    </div>
  );
}
