import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SimpleFamilyTreePage from './pages/SimpleFamilyTreePage';
import { Toaster } from './components/ui/toaster';

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/dashboard" element={user?.role === 'ADMIN' ? <DashboardPage /> : <Navigate to="/" />} />
        <Route path="/tree" element={<SimpleFamilyTreePage />} />
        <Route path="/" element={
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">
                Sadat Family Tree
              </h1>
              <p className="text-lg text-gray-600">
                Welcome to the family tree visualization system
              </p>
              <p className="text-sm text-gray-500 mt-2">
                User: {user ? `${user.firstName} ${user.lastName} (${user.role})` : 'Not logged in'}
              </p>
              <div className="mt-4 space-x-4">
                {!user ? (
                  <a href="/login" className="text-blue-600 hover:text-blue-800 underline">
                    Login to access the family tree
                  </a>
                ) : (
                  <>
                    <a href="/tree" className="text-blue-600 hover:text-blue-800 underline">
                      View Family Tree
                    </a>
                    {user.role === 'ADMIN' && (
                      <a href="/dashboard" className="text-green-600 hover:text-green-800 underline">
                        Admin Dashboard
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        } />
      </Routes>
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
