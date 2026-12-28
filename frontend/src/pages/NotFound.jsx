import { useNavigate } from "react-router-dom";
import { FaTools, FaHome, FaExclamationTriangle } from "react-icons/fa";

const NotFound = ({ maintenance = false }) => {
  const navigate = useNavigate();

  return (
    <div className="not-found-container">
      <div className="not-found-card">

        <div className="not-found-icon">
          {maintenance ? (
            <FaTools />
          ) : (
            <FaExclamationTriangle />
          )}
        </div>

        <h1>
          {maintenance ? "Under Maintenance" : "404"}
        </h1>

        <h2>
          {maintenance
            ? "We'll Be Back Soon!"
            : "Page Not Found"}
        </h2>

        <p>
          {maintenance
            ? "We're currently improving this page to provide you with a better experience. Please check back later."
            : "Sorry, the page you're looking for doesn't exist or may have been moved."}
        </p>

        <button
          className="not-found-home-btn"
          onClick={() => navigate("/")}
        >
          <FaHome />
          Back to Home
        </button>

        <span className="not-found-footer">
          Thank you for your patience.
        </span>

      </div>
    </div>
  );
};

export default NotFound;
