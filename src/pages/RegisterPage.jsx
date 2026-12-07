import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';
import { API_URL } from '../config';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { FaUser, FaLock, FaEye, FaEyeSlash, FaEnvelope, FaUserPlus, FaShieldAlt, FaCheck } from 'react-icons/fa';

function RegistrationPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }

    if (!agreeToTerms) {
      setError('Please accept the terms and conditions');
      setIsLoading(false);
      return;
    }

    try {
  const response = await axiosClient.post(`${API_URL}/api/auth/register`, {
        username,
        password,
        email,
        full_name: fullName
      });
      setSuccess('Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const getPasswordStrength = (password) => {
    if (password.length < 6) return { strength: 'weak', color: 'bg-red-500', width: '33%' };
    if (password.length < 10) return { strength: 'medium', color: 'bg-yellow-500', width: '66%' };
    return { strength: 'strong', color: 'bg-green-500', width: '100%' };
  };

  const passwordStrength = getPasswordStrength(password);

  return (
    <div className="auth-screen auth-register">
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-visual" style={{ backgroundImage: 'url(/background.jpg)' }}>
        <div className="auth-brand">
          <div className="auth-brand-mark"><img src="/nepra_logo.png" alt="NEPRA Logo" /></div>
          <div><h2>NEPRA</h2><p>IT Asset Control</p></div>
        </div>
        <div className="auth-story">
          <span className="auth-eyebrow">INVENTORY MANAGEMENT</span>
          <h2>Control the<br /><span>whole picture.</span></h2>
          <p>Bring your organization’s equipment and activity into one considered view.</p>
          <div className="auth-story-rule"><span></span><span></span><span></span></div>
        </div>
        <p className="auth-visual-caption">NEPRA · IT ASSET CONTROL</p>
      </section>

      <main className="auth-main auth-main-register">
        <div className="auth-card auth-card-register">
          <div className="auth-mobile-brand">
            <div className="auth-brand-mark"><img src="/nepra_logo.png" alt="NEPRA Logo" /></div>
            <span>NEPRA <small>IT Asset Control</small></span>
          </div>
          <div className="auth-heading">
            <span className="auth-kicker">NEW USER</span>
            <h1>Create account</h1>
            <p>Join the IT Inventory Management System</p>
          </div>

          {/* Success/Error Messages */}
          {error && (
            <div className="auth-message auth-message-error mb-1 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
              {error}
            </div>
          )}
          {success && (
            <div className="auth-message auth-message-success mb-1 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center">
              <FaCheck className="mr-2" />
              {success}
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleRegister} className="auth-form auth-register-form">
            {/* Full Name Field */}
            <div className="auth-field">
              <label className="text-sm font-medium text-gray-700 block">Full Name</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaUser className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="auth-input w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
                />
              </div>
            </div>

            {/* Username Field */}
            <div className="auth-field">
              <label className="text-sm font-medium text-gray-700 block">Username</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaUser className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Choose a username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="auth-input w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="auth-field auth-field-wide">
              <label className="text-sm font-medium text-gray-700 block">Email Address</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaEnvelope className="text-gray-400" />
                </div>
                <input
                  type="email"
                  placeholder="Enter your email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="auth-input w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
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
                  placeholder="Create a password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200"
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
              {/* Password Strength Indicator */}
              {password && (
                <div className="auth-strength mt-2">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-gray-500">Password strength</span>
                    <span className={`text-xs font-medium ${
                      passwordStrength.strength === 'weak' ? 'text-red-500' :
                      passwordStrength.strength === 'medium' ? 'text-yellow-500' : 'text-green-500'
                    }`}>
                      {passwordStrength.strength}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                      style={{ width: passwordStrength.width }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="auth-field">
              <label className="text-sm font-medium text-gray-700 block">Confirm Password</label>
              <div className="auth-input-wrap relative">
                <div className="auth-field-icon absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaLock className="text-gray-400" />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`auth-input w-full pl-10 pr-12 py-3 border rounded-xl focus:ring-2 bg-white text-gray-900 placeholder-gray-500 transition-all duration-200 ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="auth-password-toggle absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showConfirmPassword ? (
                    <FaEyeSlash className="text-gray-400 hover:text-gray-600 transition-colors duration-200" />
                  ) : (
                    <FaEye className="text-gray-400 hover:text-gray-600 transition-colors duration-200" />
                  )}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
              )}
            </div>

            {/* Terms and Conditions */}
            <div className="auth-terms flex items-start space-x-3 !mb-4">
              <input
                type="checkbox"
                id="terms"
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
                className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2 mt-1"
              />
              <label htmlFor="terms" className="text-sm text-gray-600 cursor-pointer">
                I agree to the{" "}
                <a href="#" className="text-green-600 hover:text-green-500 font-medium">
                  Terms and Conditions
                </a>{" "}
                and{" "}
                <a href="#" className="text-green-600 hover:text-green-500 font-medium">
                  Privacy Policy
                </a>
              </label>
            </div>

            {/* Register Button */}
            <button
              type="submit"
              disabled={isLoading || !agreeToTerms}
              className="auth-submit w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating Account...</span>
                </div>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="auth-switch mt-2 text-center">
            <p className="text-gray-600">
              Already have an account?{" "}
              <a
                href="/"
                className="text-green-600 hover:text-green-500 font-medium transition-colors duration-200"
              >
                Sign In
              </a>
            </p>
          </div>

          {/* Security Badge */}
          <div className="auth-security flex items-center justify-center space-x-2 text-xs text-gray-500">
            <FaShieldAlt className="text-green-500" />
            <span>Your data is protected and encrypted</span>
          </div>
        </div>

        {/* Footer */}
        <div className="auth-footer text-center mt-2 text-white/80 text-sm">
          <p>&copy; 2024 NEPRA IT Asset Management System</p>
          <p className="mt-1">All rights reserved</p>
        </div>

      </main>
    </div>
  );
}

export default RegistrationPage