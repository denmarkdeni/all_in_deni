import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import StatCard from "../../components/dashboard/StatCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { 
  FaUser, 
  FaBook, 
  FaTrophy, 
  FaChartLine, 
  FaPlay, 
  FaHistory,
  FaCog,
  FaSignOutAlt,
  FaUsers,
  FaGraduationCap,
  FaLayerGroup,
  FaStar
} from "react-icons/fa";

import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const QuizDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, logout } = useAuth();
  const userType = user?.role === "ADMIN" ? "admin" : "student";
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
        setLoading(false);
        return;
    }

    const fetchStats = async () => {
        try {
            setLoading(true);

            const response = await api.get(
                "/quizmaster/dashboard/stats/"
            );

            const data = response.data;

            if (data.success) {
                setStats(data.stats);
            }

        } catch (error) {
            console.error("Dashboard API error:", error);

            setError(
              error.response?.data?.error ||
              error.response?.data?.detail ||
              "Failed to load dashboard statistics."
          );

        } finally {
            setLoading(false);
        }
    };

    fetchStats();

  }, [user, authLoading]);

  const handleStartQuiz = () => {
    navigate("/quizmaster/quizzes");
  };

  const handleViewHistory = () => {
    navigate("/quizmaster/results");
  };

  const handleManageQuizzes = () => {
    navigate("/quizmaster/quizzes");
  };

  const handleSettings = () => {
    navigate("/quizmaster/profile");
  };

  const handleLogout = async () => {
    try {
        await logout();
    } finally {
        navigate("/quizmaster/login", { replace: true });
    }
  };

  // Admin-specific actions
  const adminActions = [
    {
      icon: <FaLayerGroup />,
      title: "Create Batch",
      description: "Create a new student batch",
      onClick: () => navigate("/quizmaster/create-batch"),
    },
    {
      icon: <FaBook />,
      title: "Create Quiz",
      description: "Create a new quiz for students",
      onClick: () => navigate("/quizmaster/create-quiz"),
    },
    {
      icon: <FaUsers />,
      title: "Manage Quizzes",
      description: "Edit, delete, and manage quizzes",
      onClick: () => navigate("/quizmaster/quizzes"),
    },
    {
      icon: <FaGraduationCap />,
      title: "Manage Students",
      description: "View, edit, and manage students",
      onClick: () => navigate("/quizmaster/students"),
    },
    {
      icon: <FaChartLine />,
      title: "View Results",
      description: "View batch-wise results and analytics",
      onClick: () => navigate("/quizmaster/results"),
    },
  ];

  // Student-specific actions
  const studentActions = [
    {
      icon: <FaPlay />,
      title: "Start Quiz",
      description: "Begin a new quiz session",
      onClick: handleStartQuiz,
    },
    {
      icon: <FaHistory />,
      title: "Quiz History",
      description: "View your past quiz results",
      onClick: handleViewHistory,
    },
    {
      icon: <FaTrophy />,
      title: "Leaderboard",
      description: "View batch and global rankings",
      onClick: () => navigate("/quizmaster/leaderboard"),
    },
  ];

  if (authLoading){
    return(
      <div className="text-center py-10">
        Checking authentication...
    </div>
    )
  }

  if (!user) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Please log in to access the dashboard.</p>
        </DashboardCard>
      </div>
    );
  }

  if (loading){
    return(
      <div className="text-center py-10">
        Loading dashboard...
    </div>
    )
  }

  if (error) {
    return (
        <div className="app-page app-page-center">
            <DashboardCard>
                <p style={{ color: "var(--text-color)" }}>
                    {error}
                </p>
            </DashboardCard>
        </div>
    );
  }

  return (
    <div className="app-page">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8 animate-fadeIn">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="page-title mb-2">
              Welcome back, {user.full_name || user.username}!
              </h1>
              <p 
                className="text-base sm:text-lg opacity-80"
                style={{ color: "var(--text-color)" }}
              >
                {userType === "admin" ? "Manage your quiz platform" : "Ready to test your knowledge?"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <ActionButton
                variant="secondary"
                onClick={handleSettings}
                className="w-auto px-3 sm:px-4 text-sm sm:text-base flex-1 sm:flex-none"
              >
                <FaCog className="inline mr-1 sm:mr-2" />
                Profile
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={handleLogout}
                className="w-auto px-3 sm:px-4 text-sm sm:text-base flex-1 sm:flex-none"
              >
                <FaSignOutAlt className="inline mr-1 sm:mr-2" />
                Logout
              </ActionButton>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
          {userType === "student" ? (
            <>
              <div className="animate-slideInUp" style={{ animationDelay: "0.1s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaBook />}
                  title={stats.cards?.completed?.title || "Quizzes Completed"}
                  value={stats.cards?.completed?.value ?? stats.quizzes_attempted}
                  subtitle={stats.cards?.completed?.subtitle || `of ${stats.total_quizzes} available`}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.2s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaChartLine />}
                  title={stats.cards?.average?.title || "Average Marks"}
                  value={stats.cards?.average?.value ?? `${stats.average_score}%`}
                  subtitle={stats.cards?.average?.subtitle || "Keep it up!"}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.3s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaTrophy />}
                  title={stats.cards?.rank?.title || "Your Rank"}
                  value={stats.cards?.rank?.value ?? (stats.batch_rank ? `#${stats.batch_rank}` : "N/A")}
                  subtitle={stats.cards?.rank?.subtitle || "Top performer"}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.4s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaStar />}
                  title={stats.cards?.points?.title || "Points"}
                  value={stats.cards?.points?.value ?? (stats.points ?? 0)}
                  subtitle={stats.cards?.points?.subtitle || "10 pts per correct answer"}
                />
              </div>
            </>
          ) : (
            <>
              <div className="animate-slideInUp" style={{ animationDelay: "0.1s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaBook />}
                  title={stats.cards?.quizzes?.title || "Total Quizzes"}
                  value={stats.cards?.quizzes?.value ?? stats.total_quizzes}
                  subtitle={stats.cards?.quizzes?.subtitle || "Created quizzes"}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.2s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaUsers />}
                  title={stats.cards?.students?.title || "Total Students"}
                  value={stats.cards?.students?.value ?? stats.total_students}
                  subtitle={stats.cards?.students?.subtitle || "Registered users"}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.3s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaLayerGroup />}
                  title={stats.cards?.batches?.title || "Total Batches"}
                  value={stats.cards?.batches?.value ?? stats.total_batches}
                  subtitle={stats.cards?.batches?.subtitle || "Active batches"}
                />
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: "0.4s", animationFillMode: "both" }}>
                <StatCard
                  icon={<FaTrophy />}
                  title={stats.cards?.attempts?.title || "Total Attempts"}
                  value={stats.cards?.attempts?.value ?? stats.total_attempts}
                  subtitle={stats.cards?.attempts?.subtitle || "Student attempts"}
                />
              </div>
            </>
          )}
        </div>

        {/* Actions Section */}
        <div className="mb-6 sm:mb-8">
          <h2 
            className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6"
            style={{ color: "var(--text-color)" }}
          >
            Quick Actions
          </h2>
          <div className="card-grid cols-3">
            {(userType === "admin" ? adminActions : studentActions).map((action, index) => (
              <div
                key={index}
                className="animate-slideInUp"
                style={{ 
                  animationDelay: `${0.5 + index * 0.1}s`, 
                  animationFillMode: "both" 
                }}
              >
                <DashboardCard onClick={action.onClick}>
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div 
                      className="text-2xl sm:text-3xl opacity-80 flex-shrink-0" 
                      style={{ color: "var(--text-color)" }}
                    >
                      {action.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 
                        className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2"
                        style={{ color: "var(--text-color)" }}
                      >
                        {action.title}
                      </h3>
                      <p 
                        className="text-xs sm:text-sm opacity-70 break-words"
                        style={{ color: "var(--text-color)" }}
                      >
                        {action.description}
                      </p>
                    </div>
                  </div>
                </DashboardCard>
              </div>
            ))}
          </div>
        </div>

        {/* Main Action Card */}
        <div className="animate-slideInUp" style={{ animationDelay: "0.8s", animationFillMode: "both" }}>
          <DashboardCard className="text-center">
            <div className="mb-4 sm:mb-6">
              <h2 
                className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-3 px-2"
                style={{ color: "var(--text-color)" }}
              >
                {userType === "admin" ? "Manage Your Platform" : "Ready to Start?"}
              </h2>
              <p 
                className="text-base sm:text-lg opacity-80 mb-4 sm:mb-6 px-2"
                style={{ color: "var(--text-color)" }}
              >
                {userType === "admin" 
                  ? "Create and manage quizzes for your students" 
                  : "Take a quiz and test your knowledge 🎯"}
              </p>
            </div>
            <div className="max-w-md mx-auto px-2">
              <ActionButton 
                onClick={userType === "admin" ? handleManageQuizzes : handleStartQuiz}
                className="w-full sm:w-auto"
              >
                {userType === "admin" ? "Manage Quizzes" : "Start Quiz"}
              </ActionButton>
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
};

export default QuizDashboard;
