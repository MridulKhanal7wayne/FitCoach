
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Students from "./pages/Students";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import CoachDashboard from "./pages/CoachDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import StudentProfile from "./pages/StudentProfile";
import LogWorkout from "./pages/LogWorkout";
import LogMeal from "./pages/LogMeal";
function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        Loading FitCoach...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={user.role === "coach" ? "/coach" : "/student"}
      replace
    />
  );
}

function Unauthorized() {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
      <h1 className="text-3xl font-bold">Access Denied</h1>
      <p className="mt-2 text-slate-400">
        You don't have permission to access this page.
      </p>
      <a href="/" className="mt-5 text-blue-400">
        Go Home
      </a>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute allowedRole="coach" />}>
          <Route path="/coach" element={<CoachDashboard />} />
          <Route path="/coach/students" element={<Students />} />
          <Route
            path="/coach/students/:studentId"
            element={<StudentProfile />}
          />
        </Route>
        <Route element={<ProtectedRoute allowedRole="student" />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/log-workout" element={<LogWorkout />} />
          <Route path="/log-meal" element={<LogMeal />} />
        </Route>
        <Route path="/unauthorized" element={<Unauthorized />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
