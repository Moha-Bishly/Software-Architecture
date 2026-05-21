import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { Layout } from '@/components/Layout';
import { LoginSplit } from '@/pages/LoginSplit';
import { LoginAdmin } from '@/pages/LoginAdmin';
import { LoginUser } from '@/pages/LoginUser';
import { Register } from '@/pages/Register';
import { RegisterAdmin } from '@/pages/RegisterAdmin';
import { WaitingDashboard } from '@/pages/WaitingDashboard';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { PMDashboard } from '@/pages/pm/PMDashboard';
import { ProjectDetail } from '@/pages/pm/ProjectDetail';
import { MemberDashboard } from '@/pages/member/MemberDashboard';

// Sends the authenticated user to their natural dashboard, or to /login otherwise.
function RoleHome() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={defaultRouteForRole(user.role, user.companyId)} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes (no Layout chrome) */}
          <Route path="/login" element={<LoginSplit />} />
          <Route path="/login/admin" element={<LoginAdmin />} />
          <Route path="/login/user" element={<LoginUser />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/admin" element={<RegisterAdmin />} />

          {/* Authenticated routes share the Layout chrome */}
          <Route element={<Layout />}>
            <Route path="/" element={<RoleHome />} />

            <Route element={<ProtectedRoute roles={['TeamMember']} />}>
              <Route path="/waiting" element={<WaitingDashboard />} />
            </Route>

            <Route element={<ProtectedRoute roles={['TeamMember', 'Admin', 'PM']} />}>
              <Route path="/member/dashboard" element={<MemberDashboard />} />
            </Route>

            <Route element={<ProtectedRoute roles={['Admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
            </Route>

            <Route element={<ProtectedRoute roles={['PM', 'Admin']} />}>
              <Route path="/pm/dashboard" element={<PMDashboard />} />
            </Route>

            <Route element={<ProtectedRoute roles={['PM', 'Admin', 'TeamMember']} />}>
              <Route path="/pm/projects/:id" element={<ProjectDetail />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
