import PrimaryButton from "../ui/PrimaryButton";

export default function ActionButton({ children, onClick, variant = "primary", className = "" }) {
  if (variant === "secondary") {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`min-h-11 w-auto px-4 py-2.5 rounded-xl font-semibold
                   border border-[var(--line)] bg-[var(--field)]
                   hover:border-[var(--accent)] transition-colors duration-200
                   ${className}`}
        style={{ color: "var(--text-color)" }}
      >
        {children}
      </button>
    );
  }

  return (
    <div onClick={onClick} className={className}>
      <PrimaryButton>{children}</PrimaryButton>
    </div>
  );
}
