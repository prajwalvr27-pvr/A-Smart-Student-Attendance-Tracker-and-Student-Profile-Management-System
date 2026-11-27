import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClassroomPage } from './pages/ClassroomPage';
import { ClassroomDetailPage } from './pages/ClassroomDetailPage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { RemindersPage } from './pages/RemindersPage';
import { AIBotWidget } from './components/ai/AIBotWidget';

const RequireAuth = ({ children }) => {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const StudentProtectedLogin = () => {
  const { isAuthenticated, authRole } = useApp();
  if (isAuthenticated && authRole === 'student') {
    return <Navigate to="/dashboard" replace />;
  }
  return <LoginPage />;
};

function AppRoutes() {
  const { isAuthenticated } = useApp();
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<StudentProtectedLogin />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/classroom"
          element={
            <RequireAuth>
              <ClassroomPage />
            </RequireAuth>
          }
        />
        <Route
          path="/classroom/:id"
          element={
            <RequireAuth>
              <ClassroomDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/calculators"
          element={
            <RequireAuth>
              <CalculatorsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/reminders"
          element={
            <RequireAuth>
              <RemindersPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {isAuthenticated && <AIBotWidget />}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
