import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaTimesCircle,
  FaMinusCircle,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const ReviewAnswers = () => {
  const navigate = useNavigate();
  const { attemptId } = useParams();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/quizmaster/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  const fetchReview = useCallback(async () => {
    if (!attemptId) return;

    setLoading(true);

    try {
      const response = await api.get(
        `/quizmaster/attempts/${attemptId}/review/`
      );

      setReview(response.data.review || null);
    } catch (error) {
      showAlert(
        "error",
        "Error Loading Review",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load answer review."
      );
      navigate("/quizmaster/results");
    } finally {
      setLoading(false);
    }
  }, [attemptId, navigate, showAlert]);

  useEffect(() => {
    if (!authLoading && user && attemptId) {
      fetchReview();
    }
  }, [authLoading, user, attemptId, fetchReview]);

  if (authLoading || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>
            Loading answer review...
          </p>
        </DashboardCard>
      </div>
    );
  }

  if (!user || !review) {
    return null;
  }

  return (
    <div className="app-page app-page-form">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="page-head">
            <ActionButton
              variant="secondary"
              onClick={() => navigate(-1)}
              className="w-auto shrink-0"
            >
              <FaArrowLeft className="inline mr-2" />
              Back
            </ActionButton>

            <div className="min-w-0 flex-1">
              <h1 className="page-title">{review.quiz_title}</h1>
              {review.quiz_description && (
                <p className="page-kicker">{review.quiz_description}</p>
              )}
            </div>
          </div>

          <DashboardCard className="mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="result-id">
                <span className="chip">
                  Score: {review.score} / {review.total_points}
                </span>
                <span className="chip">
                  Percentage: {Number(review.percentage).toFixed(2)}%
                </span>
                {review.time_taken_minutes !== undefined && (
                  <span className="chip">
                    Time: {review.time_taken_minutes} min
                  </span>
                )}
              </div>
              {review.batch && (
                <span className="chip">Batch: {review.batch}</span>
              )}
            </div>
          </DashboardCard>
        </div>

        {/* Questions Review */}
        <div className="space-y-6 mb-6">
          {review.questions.map((question, qIndex) => {
            const isUnanswered = question.selected_answer === -1;
            const correctOptionText =
              question.options?.[question.correct_answer] ?? "N/A";

            return (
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

                <div className="space-y-2 mb-4">
                  {question.options.map((option, oIndex) => {
                    const isSelected = question.selected_answer === oIndex;
                    const isCorrectOption = question.correct_answer === oIndex;

                    return (
                      <div
                        key={oIndex}
                        className={`option-choice ${
                          isSelected || isCorrectOption ? "is-selected" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name={`review_question_${qIndex}`}
                          checked={isSelected}
                          readOnly
                          className="w-4 h-4 mt-1"
                        />
                        <span
                          className="flex-1"
                          style={{ color: "var(--text-color)" }}
                        >
                          {option}
                        </span>
                        {isCorrectOption && (
                          <span className="chip text-green-600 font-semibold">
                            Correct Answer
                          </span>
                        )}
                        {isSelected && !isCorrectOption && (
                          <span className="chip text-red-500 font-semibold">
                            Your Answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Answer Feedback */}
                {question.is_correct ? (
                  <div className="flex items-center gap-2 text-green-500 font-semibold">
                    <FaCheckCircle />
                    <span>You are correct!</span>
                  </div>
                ) : isUnanswered ? (
                  <div className="flex items-start gap-2 text-yellow-500 font-semibold">
                    <FaMinusCircle className="mt-1 shrink-0" />
                    <span>
                      You did not answer this question. The correct answer is:{" "}
                      {correctOptionText}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-red-500 font-semibold">
                    <FaTimesCircle className="mt-1 shrink-0" />
                    <span>
                      You are wrong. The correct answer is: {correctOptionText}
                    </span>
                  </div>
                )}
              </DashboardCard>
            );
          })}
        </div>

        <div className="action-row">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/results")}
            className="flex-1"
          >
            Back to Results
          </ActionButton>
        </div>
      </div>
    </div>
  );
};

export default ReviewAnswers;
