import './login-page.css';
import { useNavigate } from 'react-router-dom';
import React, { useState } from "react";
import axios from "axios";

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate(); // ✅ Move useNavigate here

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post("http://localhost:5000/api/auth/login", {
        username,
        password
      });

      console.log('Login response:', response);

      if (response.data.user) {
        // ✅ Login successful → Go to Dashboard
        navigate("/dashboard");
      } else {
        alert("Invalid credentials");
      }
    } catch (error) {
      console.error('Login error:', error);
      alert("Server error or wrong username/password");
    }
  };

  return (
    <div className="login-wrapper">
      <div className="top-left">
        <img src="logo_NEPRA.png" alt="NEPRA Logo" className="logo" />
      </div>

      <div className="top-right">
        <a href="/" className="top-link">Login</a>
        <a href="/register" className="top-link">Register</a>
      </div>

      

      <div className='login-box'>
        <div className="title">
          <h1>IT Inventory Login</h1>
        </div>

        <form className='login-form' onSubmit={handleLogin}>
          <div>
            <input
              type="text"
              placeholder="Username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="remember-forgot">
            <label>
              <input type="checkbox" />
              <span>Remember me</span>
            </label>
            <a href="#" className="forgot-link">Forgot password?</a>
          </div>

          <div>
            <button type="submit" className="login-button">Login</button>
          </div>

          <div className="register-link">
            Don't have an account? <a href="/register">Register</a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
