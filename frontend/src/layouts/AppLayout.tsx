import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Store, Users, UserRound, Star, LockKeyhole, LogOut, Plus, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

const roleLabel: Record<Role, string> = { ADMIN: "Administrator", USER: "Customer", STORE_OWNER: "Store owner" };
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = user?.role === "ADMIN" ? [
    { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/admin/stores", label: "Stores", icon: Store },
    { to: "/admin/stores/new", label: "Add store", icon: Plus },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/users/new", label: "Add user", icon: UserRound }
  ] : user?.role === "STORE_OWNER" ? [
    { to: "/owner/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/owner/ratings", label: "Customer ratings", icon: Star }
  ] : [
    { to: "/user/dashboard", label: "Discover stores", icon: Store },
    { to: "/user/ratings", label: "My ratings", icon: Star }
  ];
  const handleLogout = async () => { try { await logout(); } finally { navigate("/login", { replace: true }); } };
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Star size={17} fill="currentColor"/></div><span>rate<span className="brand-light">store</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Icon size={18}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="nav-divider"/><NavLink to="/account/password" className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}><LockKeyhole size={18}/><span>Change password</span></NavLink><button className="nav-link logout-link" onClick={handleLogout}><LogOut size={18}/><span>Sign out</span></button></div>
      <div className="sidebar-foot"><ShieldCheck size={15}/> Secure workspace</div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="topbar-eyebrow">RATESTORE / WORKSPACE</span><span className="topbar-role">{roleLabel[user?.role ?? "USER"]}</span></div><div className="profile-chip"><div className="avatar">{user?.name?.slice(0,1).toUpperCase()}</div><div><strong>{user?.name}</strong><small>{user?.email}</small></div></div></header><section className="content"><Outlet/></section><footer className="app-footer">RateStore <span>·</span> Store ratings, made simple</footer></main>
  </div>;
}
