import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import RootLayout from '../layouts/RootLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';

import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import NotFoundPage from '../pages/NotFoundPage';

import DashboardPage from '../pages/DashboardPage';
import ExamRescuePage from '../pages/ExamRescuePage';
import LectureToLearningPage from '../pages/LectureToLearningPage';
import UserInteractionPage from '../pages/UserInteractionPage';
import SubjectsPage from '../pages/SubjectsPage';
import SettingsPage from '../pages/SettingsPage';
import ImageGenerationPage from '../pages/ImageGenerationPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes with Root Layout */}
          <Route path="/" element={<RootLayout />}>
            <Route index element={<HomePage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>

          {/* Authenticated Dashboard Routes with Sidebar Navigation */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="exam-rescue" element={<ExamRescuePage />} />
            <Route path="lecture-to-learning" element={<LectureToLearningPage />} />
            <Route path="user-interaction" element={<UserInteractionPage />} />
            <Route path="subjects" element={<SubjectsPage />} />
            <Route path="image-generation" element={<ImageGenerationPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Catch-all 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default AppRoutes;
