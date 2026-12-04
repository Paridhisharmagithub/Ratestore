import { useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Star } from "lucide-react";
import type { Pagination } from "../types";

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div>{action}</div>}</div>;
}
export function StatCard({ label, value, note, icon }: { label: string; value: string | number; note?: string; icon: ReactNode }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}
export function Alert({ message, type = "error" }: { message: string; type?: "error" | "success" }) {
  if (!message) return null;
  return <div className={`alert ${type}`}>{message}</div>;
}
export function Loading({ label = "Loading..." }: { label?: string }) { return <div className="loading"><span className="spinner" />{label}</div>; }
export function EmptyState({ title, description }: { title: string; description?: string }) {
  return <div className="empty-state"><div className="empty-mark">✦</div><h3>{title}</h3>{description && <p>{description}</p>}</div>;
}
export function Stars({ value, interactive = false, onChange }: { value: number; interactive?: boolean; onChange?: (n: number) => void }) {
  return <span className={`stars ${interactive ? "interactive" : ""}`} aria-label={`${value} out of 5 stars`}>
    {[1,2,3,4,5].map((n) => interactive ? <button type="button" key={n} className={n <= value ? "filled" : ""} onClick={() => onChange?.(n)} aria-label={`Rate ${n} stars`}><Star size={19} fill={n <= value ? "currentColor" : "none"}/></button> : <Star key={n} size={16} className={n <= value ? "filled" : ""} fill={n <= value ? "currentColor" : "none"}/>) }
  </span>;
}
export function TableShell({ children }: { children: ReactNode }) { return <div className="table-wrap"><table>{children}</table></div>; }
export function PaginationBar({ pagination, onChange }: { pagination: Pagination | null; onChange: (page: number) => void }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return <div className="pagination"><span>Showing page {pagination.page} of {pagination.totalPages} · {pagination.total} records</span><div><button className="icon-button" disabled={pagination.page <= 1} onClick={() => onChange(pagination.page - 1)}><ChevronLeft size={16}/></button><button className="icon-button" disabled={pagination.page >= pagination.totalPages} onClick={() => onChange(pagination.page + 1)}><ChevronRight size={16}/></button></div></div>;
}
export function SortHeader({ label, field, sortBy, order, onSort }: { label: string; field: string; sortBy: string; order: "asc" | "desc"; onSort: (field: string) => void }) {
  return <th><button className="sort-button" onClick={() => onSort(field)}>{label}{sortBy === field && <ChevronDown size={14} className={order === "asc" ? "sort-up" : ""}/>}</button></th>;
}
export function FormField({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function ConfirmNote({ children }: { children: ReactNode }) { return <p className="form-note">{children}</p>; }
export function useFormSubmit(onSubmit: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try { await onSubmit(); } catch (err) { setError(err instanceof Error ? err.message : "Request failed."); } finally { setBusy(false); }
  };
  return { busy, error, success, setError, setSuccess, submit };
}
