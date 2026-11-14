import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import Dashboard from "./pages/dashboard";
import Assets from "./pages/Assets";
import Assignments from "./pages/Assignments";
import Repair from "./pages/Repair";
import ReturnPage from "./pages/ReturnPage";
import Auction from "./pages/Auction";
import Reports from "./pages/Reports";
import AdminProfile from "./pages/AdminProfile";
import Layout from "./components/Layout";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/assets" element={
            <ProtectedRoute>
              <Assets />
            </ProtectedRoute>
          } />
          <Route path="/assignments" element={
            <ProtectedRoute>
              <Assignments />
            </ProtectedRoute>
          } />
          <Route path="/repair" element={
            <ProtectedRoute>
              <Repair />
            </ProtectedRoute>
          } />
          <Route path="/return" element={
            <ProtectedRoute>
              <ReturnPage />
            </ProtectedRoute>
          } />
          <Route path="/auction" element={
            <ProtectedRoute>
              <Auction />
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          } />
          <Route path="/admin-profile" element={
            <ProtectedRoute>
              <AdminProfile />
            </ProtectedRoute>
          } />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
