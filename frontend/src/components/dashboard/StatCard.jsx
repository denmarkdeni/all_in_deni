import DashboardCard from "./DashboardCard";

export default function StatCard({ icon, title, value, subtitle, className = "" }) {
  return (
    <DashboardCard className={`stat-card ${className}`}>
      <div className="stat-icon" aria-hidden="true">{icon}</div>
      <div>
        <h3 className="stat-value">{value}</h3>
        <p className="stat-label">{title}</p>
        {subtitle && <p className="stat-sub">{subtitle}</p>}
      </div>
    </DashboardCard>
  );
}
