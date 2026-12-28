// SELF-REGISTRATION page (abhi BAND hai). Chalu karne ke liye README dekhein.
// Neeche ki har line ka comment hatana hai (VS Code: select karke Ctrl + /).
// >>> SELF-REGISTRATION
// import React, { useState } from "react";
// import { Link } from "react-router-dom";
// import api, { errorText } from "../services/api";
//
// export default function Register() {
//   const [form, setForm] = useState({ role: "student", name: "", email: "", password: "" });
//   const [error, setError] = useState("");
//   const [message, setMessage] = useState("");
//   const change = e => setForm({ ...form, [e.target.name]: e.target.value });
//
//   async function submit(e) {
//     e.preventDefault(); setError("");
//     try {
//       const { data } = await api.post("/auth/register", form);
//       setMessage(data.message);
//     } catch (err) { setError(errorText(err)); }
//   }
//
//   return <div className="auth-page"><div className="auth-card">
//     <div className="auth-heading"><h1>Create account</h1><p>Admin ki approval ke baad account chalu hoga.</p></div>
//     {message ? <div className="alert-success">{message}</div> : <form onSubmit={submit} className="form-stack">
//       <label>Main hoon<select name="role" className="status-select" value={form.role} onChange={change}><option value="student">Student</option><option value="teacher">Teacher</option><option value="staff">Staff</option></select></label>
//       {form.role !== "student" && <label>Full name<input name="name" required value={form.name} onChange={change}/></label>}
//       <label>Email<input name="email" type="email" required value={form.email} onChange={change}/></label>
//       <label>Password<input name="password" required type="password" minLength="8" value={form.password} onChange={change}/></label>
//       {error && <div className="alert-error">{error}</div>}
//       <button className="primary-button full-button">Create account</button>
//     </form>}
//     <p className="auth-switch"><Link to="/login">Sign in par wapas</Link></p>
//   </div></div>;
// }
// <<< SELF-REGISTRATION
