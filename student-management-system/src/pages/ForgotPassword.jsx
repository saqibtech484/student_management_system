import React, { useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import api, { errorText } from "../services/api";

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: "", code: "", newPassword: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      if (step === 1) {
        const { data } = await api.post("/auth/forgot", { email: form.email });
        setMessage(data.message); setStep(2);
      } else {
        const { data } = await api.post("/auth/reset", form);
        setMessage(data.message); setStep(3);
      }
    } catch (err) { setError(errorText(err)); }
    finally { setLoading(false); }
  }

  return <div className="auth-page"><div className="auth-card">
    <div className="auth-brand"><span className="brand-icon"><GraduationCap size={25}/></span><span>Campus<span className="brand-light">Desk</span></span></div>
    <div className="auth-heading"><h1>Password reset</h1><p>Code aap ki verified email par bheja jata hai.</p></div>
    {message && <div className="alert-success auth-message">{message}</div>}
    {step < 3 && <form onSubmit={submit} className="form-stack">
      {step === 1 ? <label>Email<input name="email" type="email" required value={form.email} onChange={change}/></label> : <>
        <label>6 digit code<input name="code" required inputMode="numeric" maxLength="6" value={form.code} onChange={change}/></label>
        <label>Naya password<input name="newPassword" required type="password" minLength="8" autoComplete="new-password" value={form.newPassword} onChange={change} placeholder="8+ characters, letters aur number"/></label>
      </>}
      {error && <div className="alert-error">{error}</div>}
      <button className="primary-button full-button" disabled={loading}>{loading ? "Please wait..." : step === 1 ? "Code bhejein" : "Password reset karein"}</button>
    </form>}
    <p className="auth-switch"><Link to="/login">Sign in par wapas</Link></p>
  </div></div>;
}
