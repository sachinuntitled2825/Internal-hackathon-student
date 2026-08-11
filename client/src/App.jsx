import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Spinner from "./components/Spinner";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherClasses from "./pages/teacher/Classes";
import TeacherClassDetail from "./pages/teacher/ClassDetail";
import TeacherAttendance from "./pages/teacher/Attendance";
import TeacherAnalytics from "./pages/teacher/Analytics";
import StudentDashboard from "./pages/student/Dashboard";
import StudentScanner from "./pages/student/Scanner";
import StudentTimetable from "./pages/student/Timetable";
import StudentFreePeriods from "./pages/student/FreePeriods";
import StudentAnalytics from "./pages/student/Analytics";
import ScanLink from "./pages/ScanLink";

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-950">
      <Spinner size={40} />
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={`/${user.role}`} replace />;
  return <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/scan/:payload" element={<ScanLink />} />

      <Route
        path="/teacher"
        element={
          <RequireAuth>
            <RequireRole role="teacher">
              <Layout />
            </RequireRole>
          </RequireAuth>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="classes" element={<TeacherClasses />} />
        <Route path="classes/:classId" element={<TeacherClassDetail />} />
        <Route path="attendance" element={<TeacherAttendance />} />
        <Route path="analytics" element={<TeacherAnalytics />} />
      </Route>

      <Route
        path="/student"
        element={
          <RequireAuth>
            <RequireRole role="student">
              <Layout />
            </RequireRole>
          </RequireAuth>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="scanner" element={<StudentScanner />} />
        <Route path="timetable" element={<StudentTimetable />} />
        <Route path="free-periods" element={<StudentFreePeriods />} />
        <Route path="analytics" element={<StudentAnalytics />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
