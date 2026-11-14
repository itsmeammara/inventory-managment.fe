import React from 'react';
import { Navigate } from 'react-router-dom';

// Checks if user is authenticated (by checking localStorage)
const isAuthenticated = () => {
  const user = localStorage.getItem('user');
  return !!user;
};

const ProtectedRoute = ({ children }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default ProtectedRoute;
