import React, { useEffect, useState } from "react";
import api, { errorText } from "../services/api";
import { getUser, setSession, ROLE_LABELS } from "../services/session";

const emptyPassword = { currentPassword: "", newPassword: "", confirm: "" };

export default function Profile() {
  const [user, setUser] = useState(getUser());
  const [emailForm, setEmailForm] = useState({ email: "", password: "" });
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [passwords, setPasswords] = useState(emptyPassword);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get("/auth/me").then(({ data }) => { setSession(null, data.user); setUser(data.user); }).catch(() => {}); }, []);
  // Login email pehle se field mein ho, taake sirf verify karna pare
  useEffect(() => { if (!user.emailVerified && user.email) setEmailForm(f => (f.email ? f : { ...f, email: user.email })); }, [user.email, user.emailVerified]);

  async function run(action) {
    setError(""); setMessage(""); setBusy(true);
    try { await action(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }

  const sendCode = e => { e.preventDefault(); run(async () => {
    const { data } = await api.post("/auth/email/request", emailForm);
    setMessage(data.message); setCodeSent(true);
  }); };

  const verify = e => { e.preventDefault(); run(async () => {
    const { data } = await api.post("/auth/email/verify", { code });
    setSession(null, data.user); setUser(data.user); setMessage(data.message);
    setCodeSent(false); setCode(""); setEmailForm({ email: "", password: "" });
  }); };

  const changePassword = e => { e.preventDefault(); run(async () => {
    if (passwords.newPassword !== passwords.confirm) { setError("Dono naye password same nahi hain"); return; }
    const { data } = await api.post("/auth/change-password", passwords);
    setSession(data.token, null); setMessage(data.message); setPasswords(emptyPassword);
  }); };

  const changePw = e => setPasswords({ ...passwords, [e.target.name]: e.target.value });

  return <div className="page-wrap narrow">
    <div className="page-heading"><div><p className="eyebrow">SECURITY</p><h1>My account</h1><p className="muted">{user.name} · {ROLE_LABELS[user.role]}</p></div></div>
    {message && <div className="alert-success">{message}</div>}{error && <div className="alert-error">{error}</div>}

    <section className="panel">
      <div className="panel-heading"><div><h2>1. Email verification</h2><p>Login email: {user.email || "set nahi"}</p></div>
        <span className={`status ${user.emailVerified ? "status-active" : "status-pending"}`}>{user.emailVerified ? "Verified" : "Not verified"}</span></div>
      <form onSubmit={sendCode} className="inline-form">
        <label>{user.emailVerified ? "Nayi email (login bhi isi se hoga)" : "Email"}<input type="email" required value={emailForm.email} onChange={e => setEmailForm({ ...emailForm, email: e.target.value })}/></label>
        <label>Current password<input type="password" required autoComplete="current-password" value={emailForm.password} onChange={e => setEmailForm({ ...emailForm, password: e.target.value })}/></label>
        <button className="primary-button" disabled={busy}>Code bhejein</button>
      </form>
      {codeSent && <form onSubmit={verify} className="inline-form code-form">
        <label>6 digit code<input required inputMode="numeric" maxLength="6" value={code} onChange={e => setCode(e.target.value)}/></label>
        <button className="primary-button" disabled={busy}>Verify email</button>
      </form>}
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h2>2. Password change</h2><p>{user.emailVerified ? "Kam az kam 8 characters, letters aur number." : "Pehle upar apni email verify karein."}</p></div></div>
      <form onSubmit={changePassword} className="inline-form">
        <label>Current password<input name="currentPassword" type="password" required disabled={!user.emailVerified} value={passwords.currentPassword} onChange={changePw}/></label>
        <label>Naya password<input name="newPassword" type="password" minLength="8" required autoComplete="new-password" disabled={!user.emailVerified} value={passwords.newPassword} onChange={changePw}/></label>
        <label>Naya password dobara<input name="confirm" type="password" minLength="8" required autoComplete="new-password" disabled={!user.emailVerified} value={passwords.confirm} onChange={changePw}/></label>
        <button className="primary-button" disabled={busy || !user.emailVerified}>Password change karein</button>
      </form>
    </section>
  </div>;
}
