import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage } from "../api/client";
import { Alert, FormField } from "../components/UI";
import type { Role } from "../types";

function goToRole(navigate: ReturnType<typeof useNavigate>, role: Role, from?: string) {
  const destination: Record<Role, string> = { ADMIN: "/admin/dashboard", USER: "/user/dashboard", STORE_OWNER: "/owner/dashboard" };
  navigate(from || destination[role], { replace: true });
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const user = await login(email, password); goToRole(navigate, user.role, from); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };
  return <AuthShell eyebrow="WELCOME BACK" title="Sign in to your account" description="Your neighborhood's store ratings, all in one place.">
    <form onSubmit={submit} className="form-stack">
      <Alert message={error}/>
      <FormField label="Email address"><input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}/></FormField>
      <FormField label="Password"><input type="password" required autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)}/></FormField>
      <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}<ArrowRight size={17}/></button>
      <p className="auth-switch">New to RateStore? <Link to="/signup">Create an account</Link></p>
    </form>
  </AuthShell>;
}

export function SignupPage() {
  const { signup, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", address: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { await signup(form); const user = await login(form.email, form.password); goToRole(navigate, user.role); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };
  return <AuthShell eyebrow="JOIN RATESTORE" title="Create your account" description="Sign up to discover stores and share your experience.">
    <form onSubmit={submit} className="form-stack">
      <Alert message={error}/>
      <FormField label="Full name" hint="20–60 characters, as required by the platform rules."><input required minLength={20} maxLength={60} placeholder="Your full name" value={form.name} onChange={(e) => update("name", e.target.value)}/></FormField>
      <FormField label="Email address"><input type="email" required placeholder="you@example.com" value={form.email} onChange={(e) => update("email", e.target.value)}/></FormField>
      <FormField label="Address"><textarea required maxLength={400} rows={2} placeholder="Your address" value={form.address} onChange={(e) => update("address", e.target.value)}/></FormField>
      <FormField label="Password" hint="8–16 characters, including an uppercase letter and a special character."><input type="password" required minLength={8} maxLength={16} placeholder="Create a password" value={form.password} onChange={(e) => update("password", e.target.value)}/></FormField>
      <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Creating account..." : "Create account"}<ArrowRight size={17}/></button>
      <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
    </form>
  </AuthShell>;
}

function AuthShell({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: ReactNode }) {
  return <div className="auth-page"><div className="auth-aside"><div className="auth-brand"><div className="brand-mark"><Star size={18} fill="currentColor"/></div>rate<span>store</span></div><div className="auth-aside-copy"><div className="eyebrow-light">THE COMMUNITY STORE GUIDE</div><h2>Good experiences<br/>deserve <em>to be shared.</em></h2><p>Discover local stores, learn from real customer experiences, and help others choose with confidence.</p><div className="auth-trust"><ShieldCheck size={17}/> A better way to find your next favorite store</div></div><div className="auth-aside-foot">RateStore · Store ratings, made simple</div></div><div className="auth-main"><div className="auth-card"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="auth-description">{description}</p>{children}<p className="auth-legal">By continuing, you agree to use RateStore respectfully and honestly.</p></div></div></div>;
}
