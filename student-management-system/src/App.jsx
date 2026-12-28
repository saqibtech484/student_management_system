import React from "react"; // JSX ke liye React zaroori hai
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Auth from "./pages/Auth";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Accounts from "./pages/Accounts";
import Attendance from "./pages/Attendance";
import Results from "./pages/Results";
import Fees from "./pages/Fees";
import MyPortal from "./pages/MyPortal";
import Profile from "./pages/Profile";
import ActivityLog from "./pages/ActivityLog";
import { getUser } from "./services/session";
// >>> SELF-REGISTRATION
// import Register from "./pages/Register";
// <<< SELF-REGISTRATION

// Har role ka apna home page
function Home() {
  const role = getUser()?.role;
  if (role === "student") return <MyPortal />;
  if (role === "teacher") return <Navigate to="/attendance" replace />;
  if (role === "staff") return <Navigate to="/fees" replace />;
  return <Dashboard />;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<Auth />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    {/* >>> SELF-REGISTRATION (neeche wali line se comment hatayein)
    <Route path="/register" element={<Register />} />
    <<< SELF-REGISTRATION */}
    <Route element={<ProtectedRoute />}>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/profile" element={<Profile />} />
        <Route element={<ProtectedRoute roles={["admin", "coadmin", "teacher", "staff"]} />}>
          <Route path="/students" element={<Students />} />
        </Route>
        <Route element={<ProtectedRoute roles={["admin", "coadmin", "teacher"]} />}>
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/results" element={<Results />} />
        </Route>
        <Route element={<ProtectedRoute roles={["admin", "coadmin", "staff"]} />}>
          <Route path="/fees" element={<Fees />} />
        </Route>
        <Route element={<ProtectedRoute roles={["admin", "coadmin"]} />}>
          <Route path="/accounts" element={<Accounts />} />
        </Route>
        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="/activity" element={<ActivityLog />} />
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
