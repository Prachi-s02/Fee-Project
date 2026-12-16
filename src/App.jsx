// SplitBite - Complete React project
// React Router + Context API + Redux Toolkit + Reusable Components
// "Share the food. Split the cost."

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store';

// Context Providers
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { AuthProvider } from './context/AuthContext';
import { GroupProvider } from './context/GroupContext';

// Layout & Route Guards
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import GroupsListPage from './pages/GroupsListPage';
import CreateGroupPage from './pages/CreateGroupPage';
import JoinGroupPage from './pages/JoinGroupPage';
import GroupDetailsPage from './pages/GroupDetailsPage';
import FoodOrderPage from './pages/FoodOrderPage';
import FoodSharingPage from './pages/FoodSharingPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

import './App.css';

export default function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <NotificationProvider>
          <AuthProvider>
            <GroupProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Layout />}>
                    {/* Public Pages */}
                    <Route index element={<HomePage />} />
                    <Route path="login" element={<LoginPage />} />
                    <Route path="signup" element={<SignupPage />} />

                    {/* Protected Routes for Authenticated Users */}
                    <Route
                      path="dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="groups"
                      element={
                        <ProtectedRoute>
                          <GroupsListPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="groups/create"
                      element={
                        <ProtectedRoute>
                          <CreateGroupPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="groups/join"
                      element={
                        <ProtectedRoute>
                          <JoinGroupPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="groups/:id"
                      element={
                        <ProtectedRoute>
                          <GroupDetailsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="food-order"
                      element={
                        <ProtectedRoute>
                          <FoodOrderPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="food-sharing"
                      element={
                        <ProtectedRoute>
                          <FoodSharingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />

                    {/* 404 Catch-All Page */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </GroupProvider>
          </AuthProvider>
        </NotificationProvider>
      </ThemeProvider>
    </Provider>
  );
}
