import { Link } from "react-router-dom";

const projectName = import.meta.env.VITE_PROJECT_NAME || "All in Deni";

export default function Logo() {
  return (
    <Link to="/" className="brand" aria-label={`${projectName} home`}>
      <img src="/logo.jpeg" alt="" />
      <span className="brand-copy">
        <span className="brand-name">{projectName}</span>
        <span className="brand-kicker">Studio</span>
      </span>
    </Link>
  );
}
