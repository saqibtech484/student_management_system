// Login session browser mein yahan se save / padhi jati hai
export const getToken = () => localStorage.getItem("sms_token");

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem("sms_user") || "null");
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  if (token) localStorage.setItem("sms_token", token);
  if (user) localStorage.setItem("sms_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("sms_token");
  localStorage.removeItem("sms_user");
}

export const ROLE_LABELS = { admin: "Admin", coadmin: "Co-admin", teacher: "Teacher", staff: "Staff", student: "Student" };
export const isManager = (user) => user?.role === "admin" || user?.role === "coadmin";
