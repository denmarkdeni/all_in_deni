export default function AuthInput({ label, icon, ...rest }) {
  return (
    <div className="mb-4">
      <label className="field-label">{label}</label>
      <div className="auth-field">
        <span className="text-lg text-[var(--accent)]" aria-hidden="true">{icon}</span>
        <input
          {...rest}
          className="field"
          required
          autoComplete="off"
        />
      </div>
    </div>
  );
}
