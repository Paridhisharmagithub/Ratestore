import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { Alert, FormField, PageTitle } from "../components/UI";
import { useAuth } from "../context/AuthContext";

export function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [error, setError] = useState(""); const [success, setSuccess] = useState(""); const [busy, setBusy] = useState(false); const { logout } = useAuth(); const navigate = useNavigate();
  const update = (key: keyof typeof form, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (e: FormEvent) => { e.preventDefault(); setError(""); setSuccess(""); if (form.newPassword !== form.confirmPassword) {setError("New password and confirmation do not match.");return;} setBusy(true); try { await api.patch("/auth/change-password", { currentPassword: form.currentPassword, newPassword: form.newPassword }); setSuccess("Password changed. Please sign in again with your new password."); await logout(); setTimeout(() => navigate("/login", { replace: true }), 900); } catch (err) {setError(errorMessage(err));} finally {setBusy(false);} };
  return <><PageTitle title="Change password" description="Keep your account secure by using a strong password."/><div className="form-panel"><form className="form-stack" onSubmit={submit}><Alert message={error}/><Alert message={success} type="success"/><FormField label="Current password"><input type="password" required value={form.currentPassword} onChange={(e) => update("currentPassword", e.target.value)}/></FormField><FormField label="New password" hint="8–16 characters, with at least one uppercase letter and one special character."><input type="password" required minLength={8} maxLength={16} value={form.newPassword} onChange={(e) => update("newPassword", e.target.value)}/></FormField><FormField label="Confirm new password"><input type="password" required value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)}/></FormField><div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Updating..." : "Update password"}</button></div></form></div></>;
}
