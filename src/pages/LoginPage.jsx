import { useNavigate } from 'react-router-dom';
import React, { useState } from "react";
import axios from "axios";
import { API_URL } from '../config';
import ThemeToggle from '../components/ThemeToggle';
import { FaUser, FaLock, FaEye, FaEyeSlash, FaShieldAlt } from 'react-icons/fa';

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
    const response = await axios.post(`${API_URL}/api/auth/login`, {
          username,
          password
        });

      console.log('Login response:', response);

      if (response.data.user) {
        // Store user info in localStorage
        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate("/dashboard");
      } else {
        alert("Invalid credentials");
      }
    } catch (error) {
      console.error('Login error:', error);
      alert("Server error or wrong username/password");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-screen auth-login">
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-visual" style={{ backgroundImage: 'url(/background.jpg)' }}>
        <div className="auth-brand">
          <div className="auth-brand-mark"><img src="/nepra_logo.png" alt="NEPRA Logo" /></div>
          <div><h2>NEPRA</h2><p>IT Asset Control</p></div>
        </div>
        <div className="auth-story">
          <span className="auth-eyebrow">INVENTORY MANAGEMENT</span>
          <h2>Every asset.<br /><span>Accounted for.</span></h2>
          <p>A clear view of the equipment, people, and work that keep your organization moving.</p>
          <div className="auth-story-rule"><span></span><span></span><span></span></div>
        </div>
        <p className="auth-visual-caption">NEPRA · IT ASSET CONTROL</p>
      </section>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="auth-brand-mark"><img src="/nepra_logo.png" alt="NEPRA Logo" /></div>
            <span>NEPRA <small>IT Asset Control</small></span>
          </div>
          <div className="auth-heading">
            <span className="auth-kicker">SECURE ACCESS</span>
            <h1>Welcome back</h1>
            <p>Sign in to your IT Inventory account</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="auth-form">
            {/* Username Field */}
            <div className="auth-field">
              <label className="text-sm font-medium text-gray-700 block">Email</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaUser className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Enter your email"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="auth-input w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="auth-field">
              <label className="text-sm font-medium text-gray-700 block">Password</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaLock className="text-gray-400" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-password-toggle absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <FaEyeSlash className="text-gray-400 hover:text-gray-600 transition-colors duration-200" />
                  ) : (
                    <FaEye className="text-gray-400 hover:text-gray-600 transition-colors duration-200" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="auth-options flex items-center justify-between">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 bg-gray-100 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                />
                <span className="text-sm text-gray-600">Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotNotice(prev => !prev)}
                className="text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 font-semibold transition-colors duration-200 focus:outline-none"
              >
                Forgot password?
              </button>
            </div>

            {showForgotNotice && (
              <div
                role="status"
                className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/90 dark:bg-emerald-950/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200 shadow-sm"
              >
                <span>
                  Password resets are managed centrally. Please contact the NEPRA IT System Administrator to reset your password.
                </span>
                <button
                  type="button"
                  onClick={() => setShowForgotNotice(false)}
                  aria-label="Dismiss password reset notice"
                  className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white font-bold leading-none text-base"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Login Button */}
            
            <button
              type="submit"
              disabled={isLoading}
              className="auth-submit w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </div>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* Register Link */}
          <div className="auth-switch mt-8 text-center">
            <p className="text-gray-600">
              Don't have an account?{" "}
              <a
                href="/register"
                className="text-emerald-600 hover:text-emerald-700 font-bold transition-colors duration-200"
              >
                Create Account
              </a>
            </p>
          </div>

          {/* Security Badge */}
          <div className="auth-security mt-6 flex items-center justify-center space-x-2 text-xs font-medium text-gray-500">
            <FaShieldAlt className="text-emerald-500" />
            <span>Secured by SSL encryption</span>
          </div>
        </div>

        {/* Footer */}
        <div className="auth-footer text-center mt-8 text-white/80 text-sm">
          <p>&copy; 2024 NEPRA IT Asset Management System</p>
          <p className="mt-1">All rights reserved</p>
        </div>

      </main>
    </div>
  );
};

export default LoginPage;