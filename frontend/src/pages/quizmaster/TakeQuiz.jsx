import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaClock,
  FaSave,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const TakeQuiz = () => {
  const { showAlert, showConfirm } = useAlert();
  const navigate = useNavigate();
  const { quizId } = useParams();

  const { user, loading: authLoading } = useAuth();

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);

  // Prevent multiple automatic or concurrent submissions
  const autoSubmitTriggered = useRef(false);
  const submittingRef = useRef(false);
  const answersRef = useRef([]);

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/quizmaster/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Keep the latest answers available to the timer callback
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Submit quiz
  const submitQuiz = useCallback(async (isAutomatic = false) => {
    if (submitted || submitting || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const finalAnswers = answersRef.current.map(
        (answer) => answer === null ? -1 : answer
      );

      const response = await api.post(
        "/quizmaster/submit-quiz/",
        {
          quiz_id: quizId,
          answers: finalAnswers,
        }
      );

      setSubmitted(true);
      setResult(response.data);

      if (isAutomatic) {
        showAlert(
          "success",
          "Time's Up!",
          "Your quiz has been submitted automatically."
        );
      }

    } catch (error) {
      showAlert(
        "error",
        "Submission Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to submit your quiz."
      );

    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [quizId, submitted, submitting, showAlert]);

  // Fetch quiz and start attempt
  const fetchQuiz = useCallback(async () => {
    if (!quizId) return;

    setLoading(true);

    try {
      // Fetch quiz details using JWT authentication
      const response = await api.get(
        `/quizmaster/quiz/${quizId}/get/`
      );

      const quizData = response.data.quiz;

      if (!quizData) {
        throw new Error("Quiz details not found.");
      }

      setQuiz(quizData);

      const initialAnswers = new Array(
        quizData.questions.length
      ).fill(null);

      setAnswers(initialAnswers);
      answersRef.current = initialAnswers;

      // Start or resume quiz attempt
      const startResponse = await api.post(
        "/quizmaster/start-quiz/",
        {
          quiz_id: quizId,
        }
      );

      const startData = startResponse.data;

      if (!startData.started_at || !startData.duration_minutes) {
        throw new Error("Invalid quiz start response.");
      }

      const startTime = new Date(startData.started_at);

      setStartedAt(startTime);

      // Calculate remaining time using server-provided start time
      const deadline =
        startTime.getTime() +
        startData.duration_minutes * 60 * 1000;

      const remaining = Math.max(
        0,
        Math.floor((deadline - Date.now()) / 1000)
      );

      setTimeRemaining(remaining);

    } catch (error) {
      showAlert(
        "error",
        "Loading Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Error loading quiz."
      );

      navigate("/quizmaster/quizzes");

    } finally {
      setLoading(false);
    }
  }, [quizId, navigate, showAlert]);

  useEffect(() => {
    if (!authLoading && user && quizId) {
      fetchQuiz();
    }
  }, [authLoading, user, quizId, fetchQuiz]);

  // Quiz timer
  useEffect(() => {
    if (!startedAt || !quiz || submitted) {
      return;
    }

    const deadline =
      startedAt.getTime() +
      (quiz.duration_minutes * 60 * 1000);

    const checkRemaining = () => {
      const remaining = Math.max(
        0,
        Math.floor((deadline - Date.now()) / 1000)
      );

      setTimeRemaining(remaining);

      if (remaining <= 0 && !autoSubmitTriggered.current) {
        autoSubmitTriggered.current = true;
        submitQuiz(true);
        return true;
      }
      return false;
    };

    if (checkRemaining()) {
      return;
    }

    const timer = setInterval(() => {
      if (checkRemaining()) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);

  }, [startedAt, quiz, submitted, submitQuiz]);

  const handleAnswerChange = (questionIndex, answerIndex) => {
    setAnswers((prev) => {
      const updatedAnswers = [...prev];
      updatedAnswers[questionIndex] = answerIndex;
      return updatedAnswers;
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async () => {
    const confirmed = await showConfirm(
      "Submit Quiz?",
      "Are you sure you want to submit? You cannot change your answers after submission."
    );

    if (!confirmed) return;

    await submitQuiz(false);
  };

  if (authLoading || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>
            Loading quiz...
          </p>
        </DashboardCard>
      </div>
    );
  }

  if (!user || !quiz) {
    return null;
  }

  // Submission result
  if (submitted && result) {
    return (
      <div className="app-page app-page-form">
        <div className="max-w-4xl mx-auto">
          <DashboardCard className="text-center">

            <FaCheckCircle className="text-6xl text-green-500 mx-auto mb-4" />

            <h2 className="page-title mb-4">
              Quiz Submitted Successfully!
            </h2>

            <div className="space-y-4 mb-6">
              <div>
                <p
                  className="text-2xl font-bold"
                  style={{ color: "var(--text-color)" }}
                >
                  Score: {result.score} / {result.total_points}
                </p>

                <p
                  className="text-xl mt-2"
                  style={{ color: "var(--text-color)" }}
                >
                  Percentage: {Number(result.percentage).toFixed(2)}%
                </p>
              </div>
            </div>

            <div className="action-row">
              <ActionButton
                variant="secondary"
                onClick={() => navigate("/quizmaster/quizzes")}
              >
                Back to Quizzes
              </ActionButton>

              <ActionButton
                onClick={() =>
                  navigate(`/quizmaster/quiz/${quizId}/results`)
                }
              >
                View Detailed Results
              </ActionButton>
            </div>

          </DashboardCard>
        </div>
      </div>
    );
  }

  const answeredCount = answers.filter(
    (answer) => answer !== null
  ).length;

  const totalQuestions = quiz.questions.length;

  return (
    <div className="app-page app-page-form">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="mb-6">

          <div className="page-head">
            <div className="min-w-0 flex-1">

              <h1 className="page-title">
                {quiz.title}
              </h1>

              {quiz.description && (
                <p className="page-kicker">
                  {quiz.description}
                </p>
              )}

            </div>

            {timeRemaining !== null && (
              <div className="quiz-timer">
                <FaClock />
                <span>{formatTime(timeRemaining)}</span>
              </div>
            )}
          </div>

          <div className="page-head">

            <ActionButton
              variant="secondary"
              onClick={() => navigate("/quizmaster/quizzes")}
              className="w-auto shrink-0"
            >
              <FaArrowLeft className="inline mr-2" />
              Back
            </ActionButton>

            <div
              className="text-sm opacity-70"
              style={{ color: "var(--text-color)" }}
            >
              Progress: {answeredCount} / {totalQuestions} answered
            </div>

          </div>
        </div>

        {/* Questions */}
        <div className="space-y-6 mb-6">

          {quiz.questions.map((question, qIndex) => (
            <DashboardCard key={qIndex}>

              <div className="mb-4">

                <div className="flex items-start gap-2 mb-2">

                  <span
                    className="font-semibold"
                    style={{ color: "var(--text-color)" }}
                  >
                    Question {qIndex + 1}:
                  </span>

                  <span
                    className="text-sm opacity-70"
                    style={{ color: "var(--text-color)" }}
                  >
                    ({question.points} point
                    {question.points !== 1 ? "s" : ""})
                  </span>

                </div>

                <p
                  className="text-lg mb-4"
                  style={{ color: "var(--text-color)" }}
                >
                  {question.question_text}
                </p>

              </div>

              <div className="space-y-2">

                {question.options.map((option, oIndex) => (
                  <label
                    key={oIndex}
                    className={`option-choice ${
                      answers[qIndex] === oIndex
                        ? "is-selected"
                        : ""
                    }`}
                  >

                    <input
                      type="radio"
                      name={`question_${qIndex}`}
                      checked={answers[qIndex] === oIndex}
                      onChange={() =>
                        handleAnswerChange(qIndex, oIndex)
                      }
                      className="w-4 h-4"
                    />

                    <span style={{ color: "var(--text-color)" }}>
                      {option}
                    </span>

                  </label>
                ))}

              </div>

            </DashboardCard>
          ))}

        </div>

        {/* Submit */}
        <div className="action-row">

          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/quizzes")}
            className="flex-1"
            disabled={submitting}
          >
            Cancel
          </ActionButton>

          <ActionButton
            onClick={handleSubmit}
            className="flex-1"
            disabled={submitting}
          >
            <FaSave className="inline mr-2" />
            {submitting ? "Submitting..." : "Submit Quiz"}
          </ActionButton>

        </div>

      </div>
    </div>
  );
};

export default TakeQuiz;