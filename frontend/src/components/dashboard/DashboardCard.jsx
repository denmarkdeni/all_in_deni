export default function DashboardCard({ children, className = "", onClick }) {
  return (
    <div
      className={`glass-card dashboard-card transition-colors duration-200 ${
        onClick ? "hover:border-[var(--accent)] cursor-pointer" : ""
      } ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
