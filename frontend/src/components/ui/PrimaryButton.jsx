export default function PrimaryButton({ children }) {
  return (
    <button
        className="w-full min-h-11 px-4 py-3 rounded-xl font-semibold
                 bg-[var(--btn)] text-[var(--btn-text)] hover:brightness-110
                 transition-colors duration-200"
      type="submit"
    >
      {children}
    </button>
  );
}
