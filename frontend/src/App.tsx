import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";
import { LoginPage, SignupPage } from "./pages/AuthPages";
import { AdminDashboard, AdminStores, AdminUsers, AdminUserDetail, CreateStore, CreateUser } from "./pages/AdminPages";
import { UserStores, MyRatings } from "./pages/UserPages";
import { OwnerDashboard, OwnerRatings } from "./pages/OwnerPages";
import { ChangePassword } from "./pages/AccountPage";
import { Loading } from "./components/UI";
import type { Role } from "./types";

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace/>;
  const paths: Record<Role, string> = { ADMIN: "/admin/dashboard", USER: "/user/dashboard", STORE_OWNER: "/owner/dashboard" };
  return <Navigate to={paths[user.role]} replace/>;
}
function Protected({ roles, children }: { roles?: Role[]; children: JSX.Element }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading label="Restoring your session..."/>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace/>;
  if (roles && !roles.includes(user.role)) return <HomeRedirect/>;
  return children;
}
function LayoutRoute({ roles }: { roles?: Role[] }) {
  return <Protected roles={roles}><AppLayout/></Protected>;
}
export default function App() {
  const { loading, user } = useAuth();
  if (loading) return <div className="boot-screen"><div className="brand-mark"><span>★</span></div><p>Loading RateStore...</p></div>;
  return <Routes>
    <Route path="/" element={<HomeRedirect/>}/>
    <Route path="/login" element={user ? <HomeRedirect/> : <LoginPage/>}/>
    <Route path="/signup" element={user ? <HomeRedirect/> : <SignupPage/>}/>
    <Route element={<LayoutRoute roles={["ADMIN"]}/> }>
      <Route path="/admin/dashboard" element={<AdminDashboard/>}/>
      <Route path="/admin/stores" element={<AdminStores/>}/>
      <Route path="/admin/stores/new" element={<CreateStore/>}/>
      <Route path="/admin/users" element={<AdminUsers/>}/>
      <Route path="/admin/users/new" element={<CreateUser/>}/>
      <Route path="/admin/users/:id" element={<AdminUserDetail/>}/>
    </Route>
    <Route element={<LayoutRoute roles={["USER"]}/> }>
      <Route path="/user/dashboard" element={<UserStores/>}/>
      <Route path="/user/ratings" element={<MyRatings/>}/>
    </Route>
    <Route element={<LayoutRoute roles={["STORE_OWNER"]}/> }>
      <Route path="/owner/dashboard" element={<OwnerDashboard/>}/>
      <Route path="/owner/ratings" element={<OwnerRatings/>}/>
    </Route>
    <Route element={<Protected><AppLayout/></Protected>}><Route path="/account/password" element={<ChangePassword/>}/></Route>
    <Route path="*" element={<HomeRedirect/>}/>
  </Routes>;
}
