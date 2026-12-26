import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthScreen } from './AuthScreens.jsx';
import { useAuth } from './authState.js';
import WorkspaceLayout from './WorkspaceLayout.jsx';
import { ComparePage, DashboardPage, ExperimentDetailPage, ExperimentsPage } from './ResearchPages.jsx';
import './App.css';
import './product.css';

function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace /> : <AuthScreen />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthScreen mode="register" />} />
      <Route path="/" element={<ProtectedRoute><WorkspaceLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="experiments" element={<ExperimentsPage />} />
        <Route path="experiments/:id" element={<ExperimentDetailPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="admin" element={<ProtectedRoute role="admin"><div className="loading-block">Administration is not available yet.</div></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
