import React from "react"; // JSX ke liye React zaroori hai
import { Navigate, Outlet } from "react-router-dom";
import { getToken, getUser } from "../services/session";

// Asal security server par hai; yeh sirf ghalat page khulne se rokta hai
export default function ProtectedRoute({ roles }) {
  const user = getUser();
  if (!getToken() || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
