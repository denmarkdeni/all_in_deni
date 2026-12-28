import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaArrowLeft, FaCheckCircle, FaClock, FaSave } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";

const TakeQuiz = () => {
  const { showAlert, showConfirm } = useAlert();
  const navigate = useNavigate();
  const { quizId } = useParams();
  const [username, setUsername] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const user = localStorage.getItem("username");
    if (!user) {
      navigate("/quizmaster/login");
      return;
    }
    setUsername(user);
  }, [navigate]);

  useEffect(() => {
    if (username && quizId) {
      fetchQuiz();
    }
  }, [username, quizId]);
  
  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0 && !submitted) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeRemaining, submitted]);

  const fetchQuiz = async () => {
    if (!username || !quizId) return;
    
    setLoading(true);
    try {
      const response = await api.get(`/quizmaster/quiz/${quizId}/get/?username=${username}`);
      const data = response.data;
      if (response.status >= 200 && response.status < 300) {
        setQuiz(data.quiz);
        setAnswers(new Array(data.quiz.questions.length).fill(null));
        
        // Start the quiz attempt
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/e96703f0-0784-4b75-a281-3e425ac96b14',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'TakeQuiz.jsx:65',message:'Starting quiz POST request',data:{url:'http://127.0.0.1:8000/api/quizmaster/quizzes/start/',method:'POST',username,quiz_id:quizId},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        const startResponse = await api.post('/quizmaster/quiz/start/', {
          username,
          quiz_id: quizId,
        });
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/e96703f0-0784-4b75-a281-3e425ac96b14',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'TakeQuiz.jsx:73',message:'Quiz start response received',data:{status:startResponse.status,statusText:startResponse.statusText,ok:startResponse.ok},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        const startData = startResponse.data;
        if (startResponse.status >= 200 && startResponse.status < 300) {
          
          setStartedAt(new Date(startData.started_at));
          setTimeRemaining(startData.duration_minutes * 60);
        } else {
          showAlert("error", "Error", startResponse.data.error || "Error starting quiz");
        }
      } else {
        alert(data.error || "Error loading quiz");
        navigate("/quizmaster/quizzes");
        
      }
    }catch (error) {
      showAlert( "error", "Loading Failed", error.response?.data?.error || error.message || "Error loading quiz" );
      navigate("/quizmaster/quizzes");
    }finally {
      setLoading(false);
    }
  };


  const handleAnswerChange = (questionIndex, answerIndex) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answerIndex;
    setAnswers(newAnswers);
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
    
    setSubmitting(true);
    try {
      // Fill any unanswered questions with -1
      const finalAnswers = answers.map((ans) => (ans === null ? -1 : ans));

      const response = await api.post('/quizmaster/quiz/submit/', {
        username,
        quiz_id: quizId,
        answers: finalAnswers,
      });

      const data = await response.data;

      if (response.status >= 200 && response.status < 300) {
        setSubmitted(true);
        setResult(data);
      } else {
        showAlert( "error", "Submission Failed", data.error || "Error submitting quiz" );
      }
    } catch (error) {
      showAlert( "error", "Submission Failed", error.message || "Error submitting quiz" );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (submitted) return;
    
    const finalAnswers = answers.map((ans) => (ans === null ? -1 : ans));
    
    try {
      const response = await api.post('/quizmaster/quiz/submit/', {
        username,
        quiz_id: quizId,
        answers: finalAnswers,
      });

      const data = response.data;
      if (response.status >= 200 && response.status < 300) {
        setSubmitted(true);
        setResult(data);
        showAlert(
          "success",
          "Time's Up!",
          "Your quiz has been submitted automatically."
        );
      } else {
        showAlert(
          "error",
          "Submission Failed",
          data.error || "Error auto-submitting quiz"
        );
      }
    } catch (error) {
      console.error("Error auto-submitting:", error);
    }
  };

  if (loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading quiz...</p>
        </DashboardCard>
      </div>
    );
  }

  if (!quiz) {
    return null;
  }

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
                <p className="text-2xl font-bold" style={{ color: "var(--text-color)" }}>
                  Score: {result.score} / {result.total_points}
                </p>
                <p className="text-xl mt-2" style={{ color: "var(--text-color)" }}>
                  Percentage: {result.percentage.toFixed(2)}%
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
                onClick={() => navigate(`/quizmaster/quiz/${quizId}/results`)}
              >
                View Detailed Results
              </ActionButton>
            </div>
          </DashboardCard>
        </div>
      </div>
    );
  }

  const answeredCount = answers.filter((ans) => ans !== null).length;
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
            <div className="text-sm opacity-70" style={{ color: "var(--text-color)" }}>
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
                  <span className="font-semibold" style={{ color: "var(--text-color)" }}>
                    Question {qIndex + 1}:
                  </span>
                  <span className="text-sm opacity-70" style={{ color: "var(--text-color)" }}>
                    ({question.points} point{question.points !== 1 ? "s" : ""})
                  </span>
                </div>
                <p className="text-lg mb-4" style={{ color: "var(--text-color)" }}>
                  {question.question_text}
                </p>
              </div>

              <div className="space-y-2">
                {question.options.map((option, oIndex) => (
                  <label
                    key={oIndex}
                    className={`option-choice ${answers[qIndex] === oIndex ? "is-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name={`question_${qIndex}`}
                      checked={answers[qIndex] === oIndex}
                      onChange={() => handleAnswerChange(qIndex, oIndex)}
                      className="w-4 h-4"
                    />
                    <span style={{ color: "var(--text-color)" }}>{option}</span>
                  </label>
                ))}
              </div>
            </DashboardCard>
          ))}
        </div>

        {/* Submit Button */}
        <div className="action-row">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/quizzes")}
            className="flex-1"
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

