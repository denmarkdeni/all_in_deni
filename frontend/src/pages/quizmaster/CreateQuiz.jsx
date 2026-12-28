import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaPlus, FaTrash, FaArrowLeft, FaSave } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";

const CreateQuiz = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const [username, setUsername] = useState("");
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
    batch: "",
    duration_minutes: 30,
    start_date: "",
    end_date: "",
    questions: [
      {
        question_text: "",
        options: ["", "", "", ""],
        correct_answer: 0,
        points: 1,
      },
    ],
  });

  useEffect(() => {
    const user = localStorage.getItem("username");
    const role = localStorage.getItem("role");
    
    if (!user || role?.toLowerCase() !== "admin") {
      navigate("/quizmaster/dashboard");
      return;
    }
    
    setUsername(user);
    fetchBatches();
  }, [navigate]);

  const fetchBatches = async () => {
    try {
      const response = await api.get('/quizmaster/batches/'); 
      const data = await response.data;
      if (response.status >= 200 && response.status < 300) {
        setBatches(data.batches || []);
      } else {
        showAlert("error", "Error fetching batches", response.data.error);
      }
    } catch (error) {
      if (error.response && error.response.data?.error) {
        showAlert("error", "Error fetching batches", error.response.data.error);
      } else {
        showAlert("error", "Error fetching batches", "oops");
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setQuizData({ ...quizData, [name]: value });
  };

  const handleQuestionChange = (index, field, value) => {
    setQuizData(prev => ({
      ...prev,
      questions: prev.questions.map((question, i) =>
        i === index
          ? { ...question, [field]: value }
          : question
      ),
    }));
  };

  const handleOptionChange = (questionIndex, optionIndex, value) => {
    setQuizData(prev => ({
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
          ? {
              ...question,
              options: [...question.options, ""],
            }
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
  
        const options = question.options.filter(
          (_, j) => j !== optionIndex
        );
  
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

    // Validation
    if (!quizData.title || !quizData.batch) {
      showAlert("warning", "Missing Fields", "Please fill in all required fields.");
      return;
    }

    if (quizData.questions.length === 0) {
      showAlert("warning", "Missing Fields", "Please add at least one question");
      setLoading(false);
      return;
    }

    for (let i = 0; i < quizData.questions.length; i++) {
      const q = quizData.questions[i];
    
      if (!q.question_text.trim()) {
        showAlert("warning", "Missing Question", `Question ${i + 1} text is required.`);
        return;
      }
    
      if (q.options.some(opt => !opt.trim())) {
        showAlert("warning", "Empty Options", `Please fill in all options for Question ${i + 1}.`);
        return;
      } 
    
      if (
        q.correct_answer < 0 ||
        q.correct_answer >= q.options.length
      ) {
        showAlert("warning", "Invalid Answer", `Select a correct answer for Question ${i + 1}.`);
        return;
      }
    }

    setLoading(true);

    try {
      const payload = {
        username,
        title: quizData.title,
        description: quizData.description,
        batch: quizData.batch,
        duration_minutes: parseInt(quizData.duration_minutes),
        questions: quizData.questions.map((q) => ({
          question_text: q.question_text,
          options: q.options.filter(opt => opt.trim() !== ""),
          correct_answer: q.correct_answer,
          points: parseInt(q.points) || 1,
        })),
      };

      if (quizData.start_date) {
        payload.start_date = new Date(quizData.start_date).toISOString();
      }
      if (quizData.end_date) {
        payload.end_date = new Date(quizData.end_date).toISOString();
      }

      await api.post("/quizmaster/quiz/create/", payload);

      showAlert(
        "success",
        "Quiz Created!",
        "Your new quiz was created successfully.",
        () => navigate("/quizmaster/dashboard")
      );
    } catch (error) {
      if (error.response && error.response.data?.error) {
        showAlert("error", "Error", error.response.data.error || "Error occurs when creating quiz");
      } else {
        showAlert("error", "Error", "Error occurs when creating quiz");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page app-page-form">
      <div>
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
            Create New Quiz
          </h1>
        </div>

        <form>
          <DashboardCard className="mb-6">
            <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--text-color)" }}>
              Quiz Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="field-label">
                  Quiz Title *
                </label>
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
                <label className="field-label">
                  Description
                </label>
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
                  <label className="field-label">
                    Batch *
                  </label>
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
                  <label className="field-label">
                    Duration (minutes) *
                  </label>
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
                  <label className="field-label">
                    Start Date (Optional)
                  </label>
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
                  <label className="field-label">
                    End Date (Optional)
                  </label>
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
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-color)" }}>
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
                  <h3 className="text-lg font-medium" style={{ color: "var(--text-color)" }}>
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
                    <label className="field-label">
                      Question Text *
                    </label>
                    <textarea
                      value={question.question_text}
                      onChange={(e) => handleQuestionChange(qIndex, "question_text", e.target.value)}
                      required
                      rows="2"
                      className="field"
                      style={{ color: "var(--text-color)" }}
                    />
                  </div>

                  <div>
                    <label className="field-label">
                      Options *
                    </label>
                    {question.options.map((option, oIndex) => (
                      <div key={oIndex} className="option-row">
                        <input
                          type="radio"
                          name={`correct_${qIndex}`}
                          checked={question.correct_answer === oIndex}
                          onChange={() => handleQuestionChange(qIndex, "correct_answer", oIndex)}
                          className="w-4 h-4"
                        />
                        <input
                          type="text"
                          value={option}
                          onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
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
                    <label className="field-label">
                      Points
                    </label>
                    <input
                      type="number"
                      value={question.points}
                      onChange={(e) => handleQuestionChange(qIndex, "points", parseInt(e.target.value) || 1)}
                      min="1"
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
              onClick={() => navigate("/quizmaster/dashboard")}
              className="flex-1"
            >
              Cancel
            </ActionButton>
            <ActionButton
              type="submit"
              onClick={handleSubmit}
              className="flex-1"
              disabled={loading}
            >
              <FaSave className="inline mr-2" />
              {loading ? "Creating..." : "Create Quiz"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuiz;

