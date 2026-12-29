# All in Deni — QuizMaster Platform

A full-stack quiz, batch management, and student leaderboard web application built with **Django + MongoEngine** (backend) and **React + Vite + Tailwind CSS** (frontend).

---

## Tech Stack

### Backend (`backend/main_center`)
- **Framework**: Django 5.2.7, Django REST Framework 3.14.0
- **Database**: MongoDB via MongoEngine 0.29.1 (`pymongo` 4.15.3)
- **Authentication**: Custom JWT (`PyJWT`) with in-memory access tokens and HttpOnly `refresh_token` cookies (`RefreshSession` rotation)
- **Security & Utilities**: `Werkzeug` password hashing, `django-cors-headers`, `python-dotenv`, `gunicorn`

### Frontend (`frontend`)
- **Framework**: React 19, Vite 7, React Router 7
- **HTTP Client**: Axios (with automatic JWT attachment and refresh-token interceptor)
- **Styling & Icons**: Tailwind CSS v4 (`@tailwindcss/vite`), custom CSS variables (`light`/`dark` themes), `react-icons`

---

## Project Structure

```text
all_in_deni/
├── backend/
│   ├── requirements.txt
│   └── main_center/
│       ├── manage.py
│       ├── main_center/          # Django project settings & root URLs
│       ├── home/                 # Base Django app
│       └── quizmaster/           # Core app: models, auth, views, dashboard_service, urls
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js         # Axios instance & token refresh interceptor
│       ├── context/              # AuthContext & AlertContext (alerts + confirmations)
│       ├── components/           # Shared UI, auth, and dashboard components
│       └── pages/
│           ├── Home.jsx
│           ├── NotFound.jsx
│           └── quizmaster/       # Login, Register, Dashboard, Quizzes, Results, Students, Leaderboard, Profile
├── run_backend.sh
└── README.md
```

---

## Core Features

### Authentication & Roles
- **Registration & Login**: JWT access token (15 min) stored in memory + HttpOnly refresh token cookie (7 days) with atomic single-use rotation.
- **Roles**: `ADMIN` and `STUDENT`.
- **Profile Management**: Students and admins can update their email, full name, batch, education, and additional info (`/quizmaster/profile`).

### Student Features
- **Dashboard (`/quizmaster/dashboard`)**:
  - Four dynamic stat cards with contextual titles and subtitles: **Quizzes Completed**, **Average Marks**, **Your Rank**, and **Points**.
  - Quick actions: **Start Quiz**, **Quiz History**, and **Leaderboard**.
- **Available Quizzes (`/quizmaster/quizzes`)**:
  - Displays only unattempted active quizzes (already-submitted quizzes are excluded).
- **Take Quiz (`/quizmaster/take-quiz/:quizId`)**:
  - Server-synced UTC countdown timer, automatic submission on expiry, `-1` support for unanswered questions, confirmation dialog on manual submit, and atomic conditional submission on the backend to prevent concurrent double submissions.
- **Results & Answer Review (`/quizmaster/results`, `/quizmaster/attempts/:attemptId/review`)**:
  - View scores, percentages, and time taken, plus question-by-question answer review showing whether each answer was correct, wrong, or unanswered alongside the correct answer.
- **Leaderboard (`/quizmaster/leaderboard`)**:
  - **Batch** and **Global** toggle tabs.
  - Students earn **10 points per correct answer** across all quizzes, updated atomically on submission and ranked with competition ranking.

### Admin Features
- **Dashboard (`/quizmaster/dashboard`)**:
  - Four dynamic stat cards: **Total Quizzes**, **Total Students**, **Total Batches**, and **Total Attempts**.
  - Quick actions: **Create Batch**, **Create Quiz**, **Manage Quizzes**, **Manage Students**, and **View Results**.
- **Batch Management (`/quizmaster/create-batch`)**: Create `YYYY-MM` batches with auto-generation support.
- **Quiz Management (`/quizmaster/create-quiz`, `/quizmaster/quizzes`, `/quizmaster/quiz/:quizId/edit`)**:
  - Create, batch-filter, edit (questions, options, correct answers, points, dates, duration), and soft-delete quizzes.
- **Student Management (`/quizmaster/students`, `/quizmaster/students/:studentId`, `/quizmaster/students/:studentId/edit`)**:
  - View full student profiles, edit student details (username is locked), toggle active status, and delete student accounts.
- **Batch & Quiz Results (`/quizmaster/results`)**:
  - Filter results by **Batch** and then by **Quiz**, view summary statistics (total attempts, average, highest, lowest), and review individual student submissions.

---

## API Endpoints (`/api/quizmaster/`)

| Category | Method | Endpoint | Access |
|---|---|---|---|
| Auth | `POST` | `register/`, `login/`, `logout/`, `refresh/` | Public |
| Auth | `GET` | `me/` | Authenticated |
| Profile | `GET`, `PUT/PATCH` | `profile/`, `profile/update/` | Authenticated |
| Batches | `GET` | `batches/` | Authenticated |
| Batches | `POST` | `batches/create/` | Admin |
| Quizzes | `GET` | `quizzes/`, `quiz/<quiz_id>/get/` | Authenticated |
| Quizzes | `POST` | `quiz/create/`, `start-quiz/`, `submit-quiz/` | Admin (`create`) / Auth |
| Quizzes | `PUT/PATCH`, `DELETE` | `quiz/<quiz_id>/update/`, `quiz/<quiz_id>/delete/` | Admin |
| Results | `GET` | `quiz-results/<quiz_id>/`, `attempts/`, `attempts/<attempt_id>/review/`, `student-results/` | Authenticated |
| Results | `GET` | `batch-results/` | Admin |
| Students | `GET`, `PUT/PATCH`, `DELETE` | `students/`, `students/<student_id>/`, `students/<student_id>/update/`, `students/<student_id>/delete/` | Admin |
| Dashboard | `GET` | `dashboard/stats/`, `leaderboard/` | Authenticated |

---

## Local Setup

### 1. Backend
Create `backend/main_center/.env` with:
```env
SECRET_KEY=your-django-secret-key
DEBUG=True
DB_NAME=your_mongo_db_name
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/
JWT_SECRET_KEY=your-jwt-secret-key
```

Install dependencies and run:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd main_center
python3 manage.py runserver
```
(Or run `./run_backend.sh` from the project root.)

### 2. Frontend
Create `frontend/.env` with:
```env
VITE_API_URL=http://localhost:8000/api
VITE_PROJECT_NAME=All in Deni
```

Install dependencies and run:
```bash
cd frontend
npm install
npm run dev
```

---

## Production Readiness Checklist

1. **Fix Refresh Token Cookie & URL Consistency**:
   - In `backend/main_center/quizmaster/views.py`, `refresh_token` sets/deletes the cookie with `path="/api/auth/"`, whereas `login_user` and `logout_user` use `path="/api/quizmaster/"`. Align all three to `/api/quizmaster/`.
   - In `frontend/src/api/client.js`, the 401 response interceptor uses `${import.meta.env.VITE_API_URL}quizmaster/refresh/` (missing `/`); align it with `/quizmaster/refresh/`.
2. **Harden Django `settings.py` for Production**:
   - Set `DEBUG=False` and populate `ALLOWED_HOSTS` from environment variables.
   - Configure `CORS_ALLOWED_ORIGINS` (and `CSRF_TRUSTED_ORIGINS` if needed) for your production domain.
   - Place `corsheaders.middleware.CorsMiddleware` at the top of `MIDDLEWARE` (before `CommonMiddleware`).
   - If frontend and backend are hosted on different domains, use `SameSite="None"` with `Secure=True` on the refresh cookie (or serve both behind one domain via Nginx with `SameSite="Lax"`).
3. **Frontend Route Guards & Small UI Fixes**:
   - Wire `ProtectedRoute.jsx` into `App.jsx` (after updating its fallback routes from `/login` and `/unauthorized` to `/quizmaster/login` and `/quizmaster/dashboard`).
   - Reset `submitting` in `Login.jsx` `catch`/`finally` so users can retry after a failed login.
   - Update `Home.jsx` to check `useAuth()` instead of `localStorage.getItem("student")`.
   - Forward `type` and `disabled` props in `ActionButton.jsx` / `PrimaryButton.jsx`.
4. **Security, Validation & Scalability**:
   - Add DRF throttling (`AnonRateThrottle`, `UserRateThrottle`) on `login/`, `register/`, and `refresh/`.
   - Enforce password complexity/minimum length validation on registration.
   - Add pagination to `list_quizzes`, `list_students`, `get_batch_results`, and `get_leaderboard`.
   - Decide whether `get_quiz` should enforce `user.batch == quiz.batch` (currently commented out).
5. **Automated Tests & CI**:
   - Add backend tests in `backend/main_center/quizmaster/tests.py` covering auth, quiz lifecycle, timer expiry, atomic submission, points, and permissions.
   - Run `npm run lint` and `npm run build` before deploying.
6. **Deployment**:
   - Run Django with `gunicorn` behind **Nginx** with HTTPS (Let's Encrypt / Certbot).
   - Serve the Vite production build (`frontend/dist`) via Nginx or Vercel, and restrict MongoDB Atlas network access.
