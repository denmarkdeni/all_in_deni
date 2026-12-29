import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaTrophy,
  FaUser,
  FaCalendar,
  FaChartLine,
} from "react-icons/fa";

import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const ViewResults = () => {
  const navigate = useNavigate();
  const { quizId } = useParams();

  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState("");
  const [quizzesLoading, setQuizzesLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [quizTitle, setQuizTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("quiz");

  const userType = user?.role?.toUpperCase();
  const isAdmin = userType === "ADMIN";
  const isStudent = userType === "STUDENT";

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/quizmaster/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Fetch student's own results
  const fetchStudentResults = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get(
        "/quizmaster/student-results/"
      );

      setResults(response.data.results || []);

    } catch (error) {
      setResults([]);

      showAlert(
        "error",
        "Error Loading Results",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load your results."
      );

    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  // Fetch batches for admin
  const fetchBatches = useCallback(async () => {
    try {
      const response = await api.get(
        "/quizmaster/batches/"
      );

      setBatches(response.data.batches || []);

    } catch (error) {
      showAlert(
        "error",
        "Error Fetching Batches",
        error.response?.data?.error ||
          "Unable to fetch batches."
      );
    }
  }, [showAlert]);

  // Fetch individual quiz results
  const fetchQuizResults = useCallback(async (qId) => {
    setLoading(true);

    try {
      const response = await api.get(
        `/quizmaster/quiz-results/${qId}/`
      );

      setQuizTitle(response.data.quiz_title || "Quiz Results");
      setResults(response.data.results || []);

    } catch (error) {
      setResults([]);

      showAlert(
        "error",
        "Error Loading Results",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load quiz results."
      );

    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  // Fetch quizzes for selected batch (Admin only)
  const fetchBatchQuizzes = useCallback(async (batch) => {
    if (!batch) {
      setQuizzes([]);
      return;
    }

    setQuizzesLoading(true);
    try {
      const response = await api.get("/quizmaster/quizzes/", {
        params: { batch },
      });
      setQuizzes(response.data.quizzes || []);
    } catch (error) {
      setQuizzes([]);
      showAlert(
        "error",
        "Error Fetching Quizzes",
        error.response?.data?.error ||
          "Unable to fetch quizzes for the selected batch."
      );
    } finally {
      setQuizzesLoading(false);
    }
  }, [showAlert]);

  // Fetch admin batch results
  const fetchBatchResults = useCallback(async (batch = "", selectedQId = "") => {
    setLoading(true);

    try {
      const params = {};
      if (batch) params.batch = batch;
      if (selectedQId) params.quiz_id = selectedQId;

      const response = await api.get(
        "/quizmaster/batch-results/",
        { params }
      );

      const batchResults = response.data.batch_results || [];

      // Flatten grouped results for display
      const flattenedResults = [];

      batchResults.forEach((batchResult) => {
        Object.values(batchResult.quizzes || {}).forEach(
          (quizResults) => {
            quizResults.forEach((result) => {
              flattenedResults.push({
                ...result,
                batch: batchResult.batch,
              });
            });
          }
        );
      });

      setResults(flattenedResults);

    } catch (error) {
      setResults([]);

      showAlert(
        "error",
        "Error Loading Batch Results",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load batch results."
      );

    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  // Load results based on role and route
  useEffect(() => {
    if (authLoading || !user) return;

    if (quizId) {
      setViewMode("quiz");
      fetchQuizResults(quizId);

    } else if (isAdmin) {
      setViewMode("batch");
      fetchBatches();
      fetchBatchResults();

    } else if (isStudent) {
      setViewMode("student");
      fetchStudentResults();

    } else {
      navigate("/quizmaster/dashboard", { replace: true });
    }

  }, [
    authLoading,
    user,
    quizId,
    isAdmin,
    isStudent,
    fetchQuizResults,
    fetchBatchResults,
    fetchStudentResults,
    fetchBatches,
    navigate,
  ]);

  // Handle admin batch filter
  const handleBatchChange = (e) => {
    const batch = e.target.value;

    setSelectedBatch(batch);
    setSelectedQuiz("");
    fetchBatchQuizzes(batch);
    fetchBatchResults(batch, "");
  };

  // Handle admin quiz filter
  const handleQuizChange = (e) => {
    const qId = e.target.value;

    setSelectedQuiz(qId);
    fetchBatchResults(selectedBatch, qId);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";

    return new Date(dateString).toLocaleString();
  };

  const getGradeColor = (percentage) => {
    if (percentage >= 80) return "text-green-500";
    if (percentage >= 60) return "text-yellow-500";

    return "text-red-500";
  };

  // Loading state
  if (authLoading || !user || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>
            Loading results...
          </p>
        </DashboardCard>
      </div>
    );
  }

  // Calculate summary statistics safely
  const percentages = results.map(
    (result) => Number(result.percentage) || 0
  );

  const averageScore = percentages.length
    ? percentages.reduce((sum, value) => sum + value, 0) /
      percentages.length
    : 0;

  const highestScore = percentages.length
    ? Math.max(...percentages)
    : 0;

  const lowestScore = percentages.length
    ? Math.min(...percentages)
    : 0;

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
            {viewMode === "quiz"
              ? quizTitle || "Quiz Results"
              : viewMode === "batch"
              ? "Batch Results"
              : "My Results"}
          </h1>

        </div>

        {/* Admin Batch & Quiz Filters */}
        {isAdmin && viewMode === "batch" && batches.length > 0 && (
          <DashboardCard className="mb-6">

            <h2
              className="text-lg font-semibold mb-4"
              style={{ color: "var(--text-color)" }}
            >
              Filter Results
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Batch</label>
                <select
                  value={selectedBatch}
                  onChange={handleBatchChange}
                  className="field"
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
              </div>

              <div>
                <label className="field-label">Quiz</label>
                <select
                  value={selectedQuiz}
                  onChange={handleQuizChange}
                  disabled={!selectedBatch || quizzesLoading}
                  className="field"
                  style={{ color: "var(--text-color)" }}
                >
                  <option value="">
                    {!selectedBatch
                      ? "Select a batch first"
                      : quizzesLoading
                      ? "Loading quizzes..."
                      : "All Quizzes"}
                  </option>

                  {quizzes.map((quiz) => (
                    <option key={quiz.id} value={quiz.id}>
                      {quiz.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

          </DashboardCard>
        )}

        {/* Results */}
        {results.length === 0 ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>
              No results found.
            </p>
          </DashboardCard>

        ) : (
          <div className="space-y-4">

            {results.map((result, index) => {
              const percentage = Number(result.percentage) || 0;

              return (
                <DashboardCard key={result.id || index}>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                    {/* Student Information */}
                    <div className="flex-1">

                      <div className="result-id mb-2">

                        <FaUser
                          className="opacity-70"
                          style={{ color: "var(--text-color)" }}
                        />

                        <h3
                          className="text-lg font-semibold"
                          style={{ color: "var(--text-color)" }}
                        >
                          {result.student_username || user.username}
                        </h3>

                        {result.batch && (
                          <span className="chip">
                            Batch: {result.batch}
                          </span>
                        )}

                      </div>

                      {result.quiz_title && (
                        <p
                          className="text-sm opacity-70 mb-2"
                          style={{ color: "var(--text-color)" }}
                        >
                          Quiz: {result.quiz_title}
                        </p>
                      )}

                      {result.submitted_at && (
                        <div
                          className="flex items-center gap-2 text-sm opacity-70"
                          style={{ color: "var(--text-color)" }}
                        >
                          <FaCalendar />
                          <span>
                            Submitted: {formatDate(result.submitted_at)}
                          </span>
                        </div>
                      )}

                    </div>

                    {/* Score Information */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">

                      <div className="text-center sm:text-right">

                        <div className="flex items-center gap-2 mb-1">

                          <FaChartLine
                            className="opacity-70"
                            style={{ color: "var(--text-color)" }}
                          />

                          <span
                            className="text-sm opacity-70"
                            style={{ color: "var(--text-color)" }}
                          >
                            Score:
                          </span>

                        </div>

                        <div
                          className={`text-2xl font-bold ${getGradeColor(percentage)}`}
                        >
                          {result.score} / {result.total_points}
                        </div>

                        <div
                          className={`text-lg font-semibold ${getGradeColor(percentage)}`}
                        >
                          {percentage.toFixed(2)}%
                        </div>

                      </div>

                      {result.time_taken_minutes !== undefined && (
                        <div className="text-center sm:text-right">

                          <div
                            className="text-sm opacity-70 mb-1"
                            style={{ color: "var(--text-color)" }}
                          >
                            Time Taken:
                          </div>

                          <div
                            className="text-lg font-semibold"
                            style={{ color: "var(--text-color)" }}
                          >
                            {result.time_taken_minutes} min
                          </div>

                        </div>
                      )}

                      <div className="flex items-center justify-center">

                        <FaTrophy
                          className={`text-3xl ${
                            percentage >= 80
                              ? "text-yellow-500"
                              : percentage >= 60
                              ? "text-gray-400"
                              : "text-gray-600"
                          }`}
                        />

                      </div>

                      {result.id && (
                        <Link
                          to={`/quizmaster/attempts/${result.id}/review`}
                          className="min-h-11 inline-flex items-center justify-center px-4 py-2.5 rounded-xl font-semibold border border-[var(--line)] bg-[var(--field)] hover:border-[var(--accent)] transition-colors duration-200 text-sm"
                          style={{ color: "var(--text-color)" }}
                        >
                          {isAdmin ? "Review Answers" : "Review My Answers"}
                        </Link>
                      )}

                    </div>

                  </div>

                </DashboardCard>
              );
            })}

          </div>
        )}

        {/* Admin Summary Statistics */}
        {isAdmin && results.length > 0 && (
          <DashboardCard className="mt-6">

            <h2
              className="text-xl font-semibold mb-4"
              style={{ color: "var(--text-color)" }}
            >
              Summary Statistics
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">

              <div>
                <div
                  className="text-sm opacity-70"
                  style={{ color: "var(--text-color)" }}
                >
                  Total Attempts
                </div>

                <div
                  className="text-2xl font-bold"
                  style={{ color: "var(--text-color)" }}
                >
                  {results.length}
                </div>
              </div>

              <div>
                <div
                  className="text-sm opacity-70"
                  style={{ color: "var(--text-color)" }}
                >
                  Average Score
                </div>

                <div
                  className="text-2xl font-bold"
                  style={{ color: "var(--text-color)" }}
                >
                  {averageScore.toFixed(2)}%
                </div>
              </div>

              <div>
                <div
                  className="text-sm opacity-70"
                  style={{ color: "var(--text-color)" }}
                >
                  Highest Score
                </div>

                <div className="text-2xl font-bold text-green-500">
                  {highestScore.toFixed(2)}%
                </div>
              </div>

              <div>
                <div
                  className="text-sm opacity-70"
                  style={{ color: "var(--text-color)" }}
                >
                  Lowest Score
                </div>

                <div className="text-2xl font-bold text-red-500">
                  {lowestScore.toFixed(2)}%
                </div>
              </div>

            </div>

          </DashboardCard>
        )}

      </div>
    </div>
  );
};

export default ViewResults;