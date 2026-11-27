import React from 'react';
import { FrontendLayout } from '../components/layout/FrontendLayout';
import { AdminView } from '../components/dashboard/AdminView';
import { TeacherView } from '../components/dashboard/TeacherView';
import { StudentView } from '../components/dashboard/StudentView';
import { useApp } from '../context/AppContext';

export const DashboardPage = () => {
  const { role } = useApp();

  return (
    <FrontendLayout>
      {role === 'admin' && <AdminView />}
      {role === 'teacher' && <TeacherView />}
      {role === 'student' && <StudentView />}
    </FrontendLayout>
  );
};
