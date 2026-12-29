import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Register from "./pages/quizmaster/Register";
import Login from "./pages/quizmaster/Login";
import QuizDashboard from "./pages/quizmaster/QuizDashboard";
import CreateBatch from "./pages/quizmaster/CreateBatch";
import ManageBatches from "./pages/quizmaster/ManageBatches";
import EditBatch from "./pages/quizmaster/EditBatch";
import CreateQuiz from "./pages/quizmaster/CreateQuiz";
import EditQuiz from "./pages/quizmaster/EditQuiz";
import QuizList from "./pages/quizmaster/QuizList";
import TakeQuiz from "./pages/quizmaster/TakeQuiz";
import ViewResults from "./pages/quizmaster/ViewResults";
import ReviewAnswers from "./pages/quizmaster/ReviewAnswers";
import ManageStudents from "./pages/quizmaster/ManageStudents";
import StudentDetail from "./pages/quizmaster/StudentDetail";
import Leaderboard from "./pages/quizmaster/Leaderboard";
import Profile from "./pages/quizmaster/Profile";
import ThemeToggle from "./components/ThemeToggle";
import Logo from "./components/Logo";
import { AlertProvider } from "./context/AlertContext";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <AlertProvider>
      <Router>
        <div className="app-shell">
        <header className="app-header">
          <Logo />
          <ThemeToggle />
        </header>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quizmaster/register" element={<Register />} />
          <Route path="/quizmaster/login" element={<Login />} />
          <Route path="/quizmaster/home" element={<QuizDashboard />} />
          <Route path="/quizmaster/dashboard" element={<QuizDashboard />} />
          <Route path="/quizmaster/create-batch" element={<CreateBatch />} />
          <Route path="/quizmaster/batches" element={<ManageBatches />} />
          <Route path="/quizmaster/batches/:batchCode/edit" element={<EditBatch />} />
          <Route path="/quizmaster/create-quiz" element={<CreateQuiz />} />
          <Route path="/quizmaster/quiz/:quizId/edit" element={<EditQuiz />} />
          <Route path="/quizmaster/quizzes" element={<QuizList />} />
          <Route path="/quizmaster/students" element={<ManageStudents />} />
          <Route path="/quizmaster/students/:studentId" element={<StudentDetail mode="view" />} />
          <Route path="/quizmaster/students/:studentId/edit" element={<StudentDetail mode="edit" />} />
          <Route path="/quizmaster/take-quiz/:quizId" element={<TakeQuiz />} />
          <Route path="/quizmaster/quiz/:quizId/results" element={<ViewResults />} />
          <Route path="/quizmaster/results" element={<ViewResults />} />
          <Route path="/quizmaster/leaderboard" element={<Leaderboard />} />
          <Route path="/quizmaster/attempts/:attemptId/review" element={<ReviewAnswers />} />
          <Route path="/quizmaster/profile" element={<Profile />} />
          <Route path="/maintenance" element={<NotFound maintenance={true} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
      </Router>
    </AlertProvider>
  );
}

export default App;
