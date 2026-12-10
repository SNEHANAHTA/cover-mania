// One dashboard figure: a coloured icon tile, a small caption and the value
export default function StatCard({ icon, tone, label, value }) {
  return (
    <div className="order-card d-flex align-items-center gap-3">
      <div className={`admin-stat-icon admin-tone-${tone}`}>{icon}</div>
      <div>
        <div className="text-secondary small fw-bold text-uppercase">{label}</div>
        <div className="fw-bold fs-4">{value}</div>
      </div>
    </div>
  );
}
