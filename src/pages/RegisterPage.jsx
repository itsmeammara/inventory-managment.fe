
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Register-page.css';

function RegistrationPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', {
        username,
        password,
        email,
        full_name: fullName
      });
      setSuccess('Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="registration-wrapper">
      <div className="top-left">
        <img src="logo_NEPRA.png" alt="NEPRA Logo" className="logo" />
      </div>

      <div className="top-right">
        <a href="/" className="top-link">Login</a>
        <a href="/register" className="top-link">Register</a>
      </div>

      <div className="registration-box">
        <div className="registration-title">
          <h1>User Registration</h1>
        </div>

        <form className="registration-form" onSubmit={handleRegister}>
          <input type="text" placeholder="Full Name" className="input-field" value={fullName} onChange={e => setFullName(e.target.value)} required />
          <input type="text" placeholder="Username" className="input-field" value={username} onChange={e => setUsername(e.target.value)} required />
          <input type="email" placeholder="Email Address" className="input-field" value={email} onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} required />
          <input type="password" placeholder="Confirm Password" className="input-field" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />

          <label className="terms-label">
            <input type="checkbox" required />
            <span>I agree to the terms and conditions</span>
          </label>

          {error && <div style={{ color: 'red', textAlign: 'center' }}>{error}</div>}
          {success && <div style={{ color: 'green', textAlign: 'center' }}>{success}</div>}

          <button type="submit" className="register-button">Register</button>

          <div className="login-link">
            Already have an account? <a href="/">Login</a>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RegistrationPage;
