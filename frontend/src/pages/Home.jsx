import { useNavigate } from "react-router-dom";
import { FaBrain, FaLightbulb, FaChartLine } from "react-icons/fa";

const projectName = import.meta.env.VITE_PROJECT_NAME;

export default function Home() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <FaBrain />,
      title: "Quiz Master",
      description: "A quiz game that lets you test your knowledge across topics.",
      route: () => {
        const student = localStorage.getItem("student");
        navigate(student ? "/quizmaster/home" : "/quizmaster/login");
      },
    },
    {
      icon: <FaLightbulb />,
      title: "New Ideas",
      description: "Got an idea? Turn it into a project and start building.",
      route: () => navigate("/ideas"),
    },
    {
      icon: <FaChartLine />,
      title: "Dashboard",
      description: "Monitor progress and project insights in one place.",
      route: () => navigate("/dashboard"),
    },
  ];

  return (
    <div className="app-page">
      <header className="hero">
        <p className="eyebrow">Every idea becomes a project</p>
        <h1>Welcome to {projectName}</h1>
        <p className="lede">
          Quizzes, ideas, and progress — laid out so it stays readable on a phone, a tablet, or a laptop.
        </p>
      </header>

      <div className="feature-grid">
        {features.map((feature) => (
          <article
            key={feature.title}
            onClick={feature.route}
            className="glass-card dashboard-card feature-card"
          >
            <div className="feature-icon">{feature.icon}</div>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </div>

      <footer className="site-footer">
        copyright &copy; {new Date().getFullYear()} {projectName}. All rights reserved.
      </footer>
    </div>
  );
}
