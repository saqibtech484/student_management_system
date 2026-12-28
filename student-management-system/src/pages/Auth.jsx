import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, ArrowRight } from "lucide-react";
import api, { errorText } from "../services/api";
import { setSession } from "../services/session";

export default function Auth() {
  const [setup, setSetup] = useState(null); // null = abhi check ho raha hai
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", setupKey: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  // Pehli dafa (koi admin nahi) to "Create admin account" form dikhao
  useEffect(() => {
    api.get("/auth/setup-status")
      .then(({ data }) => setSetup(data))
      .catch(err => { setSetup({ needsSetup: false }); setError(errorText(err)); });
  }, []);
  const firstTime = Boolean(setup?.needsSetup);

  async function submit(e) {
    e.preventDefault(); setError("");
    if (firstTime && form.password !== form.confirm) { setError("Dono password same nahi hain"); return; }
    setLoading(true);
    try {
      const { data } = await api.post(firstTime ? "/auth/setup" : "/auth/login", form);
      setSession(data.token, data.user);
      navigate("/");
    } catch (err) { setError(errorText(err)); }
    finally { setLoading(false); }
  }

  return <div className="auth-page"><div className="auth-card">
    <div className="auth-brand"><span className="brand-icon"><GraduationCap size={25}/></span><span>Campus<span className="brand-light">Desk</span></span></div>
    {!setup ? <p className="auth-note">Loading...</p> : <>
      <div className="auth-heading"><p className="eyebrow">{firstTime ? "FIRST TIME SETUP" : "ADMIN · TEACHER · STAFF · STUDENT"}</p><h1>{firstTime ? "Create admin account" : "Welcome back"}</h1><p>{firstTime ? "Yeh system ka main admin hoga." : "Sign in to continue to your portal."}</p></div>
      <form onSubmit={submit} className="form-stack">
        {firstTime && <label>Full name<input name="name" required value={form.name} onChange={change}/></label>}
        <label>Email<input name="email" type="email" required autoComplete="username" value={form.email} onChange={change}/></label>
        <label>Password<input name="password" required type="password" minLength={firstTime ? 8 : undefined} autoComplete={firstTime ? "new-password" : "current-password"} value={form.password} onChange={change} placeholder={firstTime ? "8+ characters, letters aur number" : ""}/></label>
        {firstTime && <label>Password dobara<input name="confirm" required type="password" autoComplete="new-password" value={form.confirm} onChange={change}/></label>}
        {firstTime && setup.needsKey && <label>Setup code<input name="setupKey" required type="password" value={form.setupKey} onChange={change} placeholder="Server .env ka SETUP_KEY"/></label>}
        {error && <div className="alert-error">{error}</div>}
        <button className="primary-button full-button" disabled={loading}>{loading ? "Please wait..." : firstTime ? "Create admin account" : "Sign in"} <ArrowRight size={17}/></button>
      </form>
      {!firstTime && <>
        <p className="auth-switch"><Link to="/forgot-password">Password bhool gaye?</Link></p>
        {/* >>> SELF-REGISTRATION (neeche wali line se comment hatayein)
        <p className="auth-switch">New user? <Link to="/register">Create account</Link></p>
        <<< SELF-REGISTRATION */}
        <p className="auth-note">Account admin se milta hai.</p>
      </>}
    </>}
  </div></div>;
}
