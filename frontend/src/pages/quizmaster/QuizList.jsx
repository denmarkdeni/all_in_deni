import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaPlay,
  FaClock,
  FaBook,
  FaCalendar,
  FaEdit,
  FaTrash,
  FaPlus,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const QuizList = () => {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);

  const userType = user?.role?.toUpperCase();
  const isAdmin = userType === "ADMIN";
  const isStudent = userType === "STUDENT";

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/quizmaster/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Fetch batches for admin filtering
  const fetchBatches = useCallback(async () => {
    try {
      const response = await api.get("/quizmaster/batches/");
      setBatches(response.data.batches || []);
    } catch (error) {
      showAlert(
        "error",
        "Error Fetching Batches",
        error.response?.data?.error || "Unable to fetch batches."
      );
    }
  }, [showAlert]);

  // Fetch quizzes
  const fetchQuizzes = useCallback(async (batch = "") => {
    setLoading(true);

    try {
      const params = {};

      // Only admins can filter quizzes by batch.
      // Students' batches are determined by request.user on the backend.
      if (isAdmin && batch) {
        params.batch = batch;
      }

      const response = await api.get("/quizmaster/quizzes/", {
        params,
      });

      setQuizzes(response.data.quizzes || []);

    } catch (error) {
      setQuizzes([]);

      showAlert(
        "error",
        "Error Fetching Quizzes",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to fetch quizzes."
      );

    } finally {
      setLoading(false);
    }
  }, [isAdmin, showAlert]);

  // Load data after authentication
  useEffect(() => {
    if (authLoading || !user) return;

    if (isAdmin) {
      fetchBatches();
    }

    fetchQuizzes();
  }, [authLoading, user, isAdmin, fetchBatches, fetchQuizzes]);

  const handleBatchChange = (e) => {
    const batch = e.target.value;

    setSelectedBatch(batch);
    fetchQuizzes(batch);
  };

  const handleStartQuiz = (quizId) => {
    navigate(`/quizmaster/take-quiz/${quizId}`);
  };

  const handleDeleteQuiz = async (quiz) => {
    const confirmed = await showConfirm(
      "Delete Quiz?",
      `Are you sure you want to delete "${quiz.title}"?`
    );
    if (!confirmed) return;

    try {
      await api.delete(`/quizmaster/quiz/${quiz.id}/delete/`);
      setQuizzes((prev) => prev.filter((item) => item.id !== quiz.id));
      showAlert("success", "Deleted", "Quiz deleted successfully.");
    } catch (error) {
      showAlert(
        "error",
        "Delete Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to delete quiz."
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not set";

    return new Date(dateString).toLocaleString();
  };

  const isQuizAvailable = (quiz) => {
    const now = new Date();

    if (quiz.start_date && new Date(quiz.start_date) > now) {
      return {
        available: false,
        message: "Not started yet",
      };
    }

    if (quiz.end_date && new Date(quiz.end_date) < now) {
      return {
        available: false,
        message: "Expired",
      };
    }

    return {
      available: true,
      message: "Start Quiz",
    };
  };

  if (authLoading || !user) {
    return (
      <div className="app-page">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>
            Loading...
          </p>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="app-page">
      <div className="max-w-6xl mx-auto">

        {/* Page Header */}
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/dashboard")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">
            {isAdmin ? "Manage Quizzes" : "Available Quizzes"}
          </h1>

          {isAdmin && (
            <ActionButton
              variant="secondary"
              onClick={() => navigate("/quizmaster/create-quiz")}
              className="w-auto shrink-0"
            >
              <FaPlus className="inline mr-2" />
              Create Quiz
            </ActionButton>
          )}
        </div>

        {/* Admin Batch Filter */}
        {isAdmin && (
          <DashboardCard className="mb-6">
            <h2
              className="text-lg font-semibold mb-4"
              style={{ color: "var(--text-color)" }}
            >
              Filter by Batch (Optional)
            </h2>

            <select
              value={selectedBatch}
              onChange={handleBatchChange}
              className="field field-auto"
              style={{ color: "var(--text-color)" }}
            >
              <option value="">All Batches</option>

              {batches.map((batch) => (
                <option
                  key={batch.batch_code}
                  value={batch.batch_code}
                >
                  {batch.name} ({batch.batch_code})
                </option>
              ))}
            </select>
          </DashboardCard>
        )}

        {/* Quiz List */}
        {loading ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>
              Loading quizzes...
            </p>
          </DashboardCard>

        ) : quizzes.length === 0 ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>
              No quizzes available. Kindly update your batch in your Profile.
            </p>
          </DashboardCard>

        ) : (
          <div className="card-grid">

            {quizzes.map((quiz) => {
              const availability = isQuizAvailable(quiz);

              return (
                <DashboardCard key={quiz.id}>

                  <div className="flex justify-between items-start gap-2 mb-4">
                    <div className="flex-1 min-w-0">

                      <h3
                        className="text-xl font-semibold mb-2"
                        style={{ color: "var(--text-color)" }}
                      >
                        {quiz.title}
                      </h3>

                      {quiz.description && (
                        <p
                          className="text-sm opacity-70 mb-2"
                          style={{ color: "var(--text-color)" }}
                        >
                          {quiz.description}
                        </p>
                      )}

                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/quizmaster/quiz/${quiz.id}/edit`)}
                          aria-label={`Edit ${quiz.title}`}
                          title="Edit Quiz"
                          className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] hover:border-[var(--accent)] transition-colors"
                          style={{ color: "var(--text-color)" }}
                        >
                          <FaEdit />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuiz(quiz)}
                          aria-label={`Delete ${quiz.title}`}
                          title="Delete Quiz"
                          className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] text-red-500 hover:border-red-500 transition-colors"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quiz Information */}
                  <div className="space-y-2 mb-4">

                    <div
                      className="flex items-center gap-2 text-sm"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaBook className="opacity-70" />
                      <span>Batch: {quiz.batch}</span>
                    </div>

                    <div
                      className="flex items-center gap-2 text-sm"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaClock className="opacity-70" />
                      <span>
                        {quiz.duration_minutes} minutes
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-2 text-sm"
                      style={{ color: "var(--text-color)" }}
                    >
                      <span className="opacity-70">Points:</span>
                      <span>{quiz.total_points}</span>
                    </div>

                    <div
                      className="flex items-center gap-2 text-sm"
                      style={{ color: "var(--text-color)" }}
                    >
                      <span className="opacity-70">Questions:</span>
                      <span>{quiz.question_count || 0}</span>
                    </div>

                    {quiz.start_date && (
                      <div
                        className="flex items-center gap-2 text-sm"
                        style={{ color: "var(--text-color)" }}
                      >
                        <FaCalendar className="opacity-70" />
                        <span>
                          Starts: {formatDate(quiz.start_date)}
                        </span>
                      </div>
                    )}

                    {quiz.end_date && (
                      <div
                        className="flex items-center gap-2 text-sm"
                        style={{ color: "var(--text-color)" }}
                      >
                        <FaCalendar className="opacity-70" />
                        <span>
                          Ends: {formatDate(quiz.end_date)}
                        </span>
                      </div>
                    )}

                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">

                    {isStudent ? (
                      <ActionButton
                        onClick={() => handleStartQuiz(quiz.id)}
                        className="flex-1"
                        disabled={!availability.available}
                      >
                        <FaPlay className="inline mr-2" />
                        {availability.message}
                      </ActionButton>

                    ) : isAdmin ? (
                      <ActionButton
                        onClick={() =>
                          navigate(
                            `/quizmaster/quiz/${quiz.id}/results`
                          )
                        }
                        className="flex-1"
                        variant="secondary"
                      >
                        View Results
                      </ActionButton>
                    ) : null}

                  </div>

                </DashboardCard>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
};

export default QuizList;