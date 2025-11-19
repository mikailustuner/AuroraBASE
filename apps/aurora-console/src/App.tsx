import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ShellLayout } from './layouts/ShellLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage, ProjectConfigTab } from './pages/ProjectDetailPage';
import { SqlEditorPage } from './pages/SqlEditorPage';
import { TableEditorPage } from './pages/TableEditorPage';
import { SchemaPage } from './pages/SchemaPage';
import { SchemasPage } from './pages/SchemasPage';
import { StoragePage } from './pages/StoragePage';
import { UsersPage } from './pages/UsersPage';
import { AuthUsersPage } from './pages/AuthUsersPage';
import { AuthProvidersPage } from './pages/AuthProvidersPage';
import { RLSPoliciesPage } from './pages/RLSPoliciesPage';
import { RealtimeChannelsPage } from './pages/RealtimeChannelsPage';
import { EdgeFunctionsPage } from './pages/EdgeFunctionsPage';

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-carbon-950 text-white">
        <div className="absolute inset-0 bg-aurora-gradient opacity-70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,_rgba(16,31,85,0.4),_transparent_55%)]" />
        <div className="relative glass-panel flex flex-col items-center gap-4 px-10 py-8 text-center">
          <div className="h-16 w-16 animate-spin rounded-full border-2 border-plasma-500/40 border-t-plasma-500" />
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-white/50">Aurora Console</p>
            <p className="mt-1 font-display text-2xl text-white">Calibrating systems…</p>
            <p className="text-sm text-white/60">Securely connecting to your workspace</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <ShellLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="database/sql" element={<SqlEditorPage />} />
        <Route path="database/tables" element={<TableEditorPage />} />
        <Route path="database/schema" element={<SchemaPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:projectId" element={<ProjectDetailPage />}>
          <Route index element={<ProjectConfigTab />} />
          <Route path="auth/users" element={<AuthUsersPage />} />
          <Route path="auth/providers" element={<AuthProvidersPage />} />
          <Route path="auth/policies" element={<RLSPoliciesPage />} />
          <Route path="realtime/channels" element={<RealtimeChannelsPage />} />
          <Route path="functions" element={<EdgeFunctionsPage />} />
        </Route>
        <Route path="schemas" element={<SchemasPage />} />
        <Route path="storage" element={<StoragePage />} />
        <Route path="users" element={<UsersPage />} />
      </Route>
    </Routes>
  );
}

export default App;