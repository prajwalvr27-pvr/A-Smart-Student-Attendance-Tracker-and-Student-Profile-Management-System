import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClassroomPage } from './pages/ClassroomPage';
import { ClassroomDetailPage } from './pages/ClassroomDetailPage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { RemindersPage } from './pages/RemindersPage';
import { AIBotWidget } from './components/ai/AIBotWidget';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/classroom" element={<ClassroomPage />} />
          <Route path="/classroom/:id" element={<ClassroomDetailPage />} />
          <Route path="/calculators" element={<CalculatorsPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {/* Floating Dockable Academic AI Copilot Bot available across all views */}
        <AIBotWidget />
      </BrowserRouter>
    </AppProvider>
  );
}
