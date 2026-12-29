import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaPlus, FaTrash, FaArrowLeft, FaSave } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const toDateTimeLocal = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const EditQuiz = () => {
  const navigate = useNavigate();
  const { quizId } = useParams();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
    batch: "",
    duration_minutes: 30,
    start_date: "",
    end_date: "",
    questions: [],
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role?.toUpperCase() !== "ADMIN") {
      navigate("/quizmaster/dashboard", { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (authLoading || !user || user.role?.toUpperCase() !== "ADMIN" || !quizId) {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      try {
        const [quizRes, batchRes] = await Promise.all([
          api.get(`/quizmaster/quiz/${quizId}/get/`),
          api.get("/quizmaster/batches/"),
        ]);

        const q = quizRes.data.quiz;
        if (!q) {
          throw new Error("Quiz not found.");
        }

        setBatches(batchRes.data.batches || []);
        setQuizData({
          title: q.title || "",
          description: q.description || "",
          batch: q.batch || "",
          duration_minutes: q.duration_minutes || 30,
          start_date: toDateTimeLocal(q.start_date),
          end_date: toDateTimeLocal(q.end_date),
          questions: (q.questions || []).map((item) => ({
            question_text: item.question_text || "",
            options: Array.isArray(item.options) && item.options.length >= 2
              ? item.options
              : ["", ""],
            correct_answer:
              typeof item.correct_answer === "number" ? item.correct_answer : 0,
            points: item.points || 1,
          })),
        });
      } catch (error) {
        showAlert(
          "error",
          "Error Loading Quiz",
          error.response?.data?.error ||
            error.response?.data?.message ||
            error.message ||
            "Unable to load quiz."
        );
        navigate("/quizmaster/quizzes");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [authLoading, user, quizId, navigate, showAlert]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setQuizData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleQuestionChange = (index, field, value) => {
    setQuizData((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) =>
        i === index ? { ...question, [field]: value } : question
      ),
    }));
  };

  const handleOptionChange = (questionIndex, optionIndex, value) => {
    setQuizData((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) =>
        i === questionIndex
          ? {
              ...question,
              options: question.options.map((option, j) =>
                j === optionIndex ? value : option
              ),
            }
          : question
      ),
    }));
  };

  const addQuestion = () => {
    setQuizData((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          question_text: "",
          options: ["", "", "", ""],
          correct_answer: 0,
          points: 1,
        },
      ],
    }));
  };

  const removeQuestion = (index) => {
    setQuizData((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  };

  const addOption = (questionIndex) => {
    setQuizData((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) =>
        i === questionIndex
          ? { ...question, options: [...question.options, ""] }
          : question
      ),
    }));
  };

  const removeOption = (questionIndex, optionIndex) => {
    setQuizData((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => {
        if (i !== questionIndex || question.options.length <= 2) {
          return question;
        }

        const options = question.options.filter((_, j) => j !== optionIndex);
        let correctAnswer = question.correct_answer;

        if (optionIndex < correctAnswer) {
          correctAnswer -= 1;
        } else if (optionIndex === correctAnswer) {
          correctAnswer = Math.min(correctAnswer, options.length - 1);
        }

        return {
          ...question,
          options,
          correct_answer: correctAnswer,
        };
      }),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!quizData.title.trim() || !quizData.batch) {
      showAlert(
        "warning",
        "Missing Fields",
        "Please provide a quiz title and select a batch."
      );
      return;
    }

    if (
      !Number.isInteger(Number(quizData.duration_minutes)) ||
      Number(quizData.duration_minutes) < 1
    ) {
      showAlert(
        "warning",
        "Invalid Duration",
        "Quiz duration must be at least 1 minute."
      );
      return;
    }

    if (quizData.questions.length === 0) {
      showAlert(
        "warning",
        "Missing Questions",
        "Please add at least one question."
      );
      return;
    }

    if (
      quizData.start_date &&
      quizData.end_date &&
      quizData.start_date >= quizData.end_date
    ) {
      showAlert(
        "warning",
        "Invalid Dates",
        "End date must be later than start date."
      );
      return;
    }

    for (let i = 0; i < quizData.questions.length; i++) {
      const question = quizData.questions[i];

      if (!question.question_text.trim()) {
        showAlert(
          "warning",
          "Missing Question",
          `Question ${i + 1} text is required.`
        );
        return;
      }

      if (question.options.length < 2) {
        showAlert(
          "warning",
          "Invalid Options",
          `Question ${i + 1} must have at least two options.`
        );
        return;
      }

      if (question.options.some((option) => !option.trim())) {
        showAlert(
          "warning",
          "Empty Options",
          `Please fill in all options for Question ${i + 1}.`
        );
        return;
      }

      if (
        question.correct_answer < 0 ||
        question.correct_answer >= question.options.length
      ) {
        showAlert(
          "warning",
          "Invalid Answer",
          `Select a correct answer for Question ${i + 1}.`
        );
        return;
      }

      if (
        !Number.isInteger(Number(question.points)) ||
        Number(question.points) < 1
      ) {
        showAlert(
          "warning",
          "Invalid Points",
          `Question ${i + 1} must have at least 1 point.`
        );
        return;
      }
    }

    setSaving(true);

    try {
      const payload = {
        title: quizData.title.trim(),
        description: quizData.description.trim(),
        batch: quizData.batch,
        duration_minutes: Number(quizData.duration_minutes),
        start_date: quizData.start_date
          ? new Date(quizData.start_date).toISOString()
          : null,
        end_date: quizData.end_date
          ? new Date(quizData.end_date).toISOString()
          : null,
        questions: quizData.questions.map((question) => ({
          question_text: question.question_text.trim(),
          options: question.options.map((option) => option.trim()),
          correct_answer: Number(question.correct_answer),
          points: Number(question.points),
        })),
      };

      await api.put(`/quizmaster/quiz/${quizId}/update/`, payload);

      showAlert(
        "success",
        "Quiz Updated!",
        "Your quiz changes were saved successfully.",
        () => navigate("/quizmaster/quizzes")
      );
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Something went wrong while updating the quiz.";

      showAlert("error", "Update Failed", message);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user || user.role?.toUpperCase() !== "ADMIN" || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading quiz...</p>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="app-page app-page-form">
      <div>
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/quizzes")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">Edit Quiz</h1>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Quiz Details */}
          <DashboardCard className="mb-6">
            <h2
              className="text-xl font-semibold mb-4"
              style={{ color: "var(--text-color)" }}
            >
              Quiz Details
            </h2>

            <div className="space-y-4">
              <div>
                <label className="field-label">Quiz Title *</label>
                <input
                  type="text"
                  name="title"
                  value={quizData.title}
                  onChange={handleInputChange}
                  required
                  className="field"
                />
              </div>

              <div>
                <label className="field-label">Description</label>
                <textarea
                  name="description"
                  value={quizData.description}
                  onChange={handleInputChange}
                  rows="3"
                  className="field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Batch *</label>
                  <select
                    name="batch"
                    value={quizData.batch}
                    onChange={handleInputChange}
                    required
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  >
                    <option value="">Select Batch</option>
                    {batches.map((batch) => (
                      <option key={batch.batch_code} value={batch.batch_code}>
                        {batch.name} ({batch.batch_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label">Duration (minutes) *</label>
                  <input
                    type="number"
                    name="duration_minutes"
                    value={quizData.duration_minutes}
                    onChange={handleInputChange}
                    min="1"
                    required
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Start Date (Optional)</label>
                  <input
                    type="datetime-local"
                    name="start_date"
                    value={quizData.start_date}
                    onChange={handleInputChange}
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                </div>

                <div>
                  <label className="field-label">End Date (Optional)</label>
                  <input
                    type="datetime-local"
                    name="end_date"
                    value={quizData.end_date}
                    onChange={handleInputChange}
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                </div>
              </div>
            </div>
          </DashboardCard>

          {/* Questions */}
          <div className="mb-6">
            <div className="page-head">
              <h2
                className="text-xl font-semibold"
                style={{ color: "var(--text-color)" }}
              >
                Questions
              </h2>

              <ActionButton
                variant="secondary"
                onClick={addQuestion}
                type="button"
                className="w-full sm:w-auto shrink-0"
              >
                <FaPlus className="inline mr-2" />
                Add Question
              </ActionButton>
            </div>

            {quizData.questions.map((question, qIndex) => (
              <DashboardCard key={qIndex} className="mb-4">
                <div className="flex justify-between items-start mb-4">
                  <h3
                    className="text-lg font-medium"
                    style={{ color: "var(--text-color)" }}
                  >
                    Question {qIndex + 1}
                  </h3>

                  {quizData.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIndex)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <FaTrash />
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="field-label">Question Text *</label>
                    <textarea
                      value={question.question_text}
                      onChange={(e) =>
                        handleQuestionChange(
                          qIndex,
                          "question_text",
                          e.target.value
                        )
                      }
                      required
                      rows="2"
                      className="field"
                      style={{ color: "var(--text-color)" }}
                    />
                  </div>

                  <div>
                    <label className="field-label">Options *</label>

                    {question.options.map((option, oIndex) => (
                      <div key={oIndex} className="option-row">
                        <input
                          type="radio"
                          name={`correct_${qIndex}`}
                          checked={question.correct_answer === oIndex}
                          onChange={() =>
                            handleQuestionChange(
                              qIndex,
                              "correct_answer",
                              oIndex
                            )
                          }
                          className="w-4 h-4"
                        />

                        <input
                          type="text"
                          value={option}
                          onChange={(e) =>
                            handleOptionChange(qIndex, oIndex, e.target.value)
                          }
                          placeholder={`Option ${oIndex + 1}`}
                          className="field"
                        />

                        {question.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(qIndex, oIndex)}
                            className="text-red-500 hover:text-red-700 px-2"
                          >
                            <FaTrash />
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addOption(qIndex)}
                      className="text-sm text-indigo-500 hover:text-indigo-700 mt-2"
                    >
                      + Add Option
                    </button>
                  </div>

                  <div>
                    <label className="field-label">Points</label>
                    <input
                      type="number"
                      value={question.points}
                      onChange={(e) =>
                        handleQuestionChange(qIndex, "points", e.target.value)
                      }
                      min="1"
                      required
                      className="field field-points"
                    />
                  </div>
                </div>
              </DashboardCard>
            ))}
          </div>

          <div className="action-row">
            <ActionButton
              variant="secondary"
              type="button"
              onClick={() => navigate("/quizmaster/quizzes")}
              className="flex-1"
              disabled={saving}
            >
              Cancel
            </ActionButton>

            <ActionButton
              type="submit"
              className="flex-1"
              disabled={saving}
            >
              <FaSave className="inline mr-2" />
              {saving ? "Saving..." : "Update Quiz"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditQuiz;
