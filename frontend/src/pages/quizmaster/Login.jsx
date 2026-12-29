import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AuthInput from "../../components/auth/AuthInput";
import AuthCard from "../../components/auth/AuthCard";
import PrimaryButton from "../../components/ui/PrimaryButton";

import { FaUser } from "react-icons/fa";
import { RiLockPasswordFill } from "react-icons/ri";
import { Link } from "react-router-dom";

import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const {showAlert} = useAlert();
  const {login} = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const theme = localStorage.getItem("theme") || "light";

  useEffect(() => {
    document.documentElement.classList.add(theme);
  }, [theme]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    
    try{

      await login(form.username, form.password);
      navigate('/quizmaster/dashboard',{replace: true});

    } catch (error) {
        const message =
          error.response?.data?.message ||
          error.response?.data?.detail ||
          "Login failed. Please try again.";

        showAlert("error", "Login Failed", message);
    }
  };

  return (
    <div className="app-page app-page-center">

      <AuthCard>
        <h2 className="auth-title text-center mb-6 animate-fadeIn">
          Welcome Back
        </h2>

        <form onSubmit={handleSubmit} className="space-y-1">
          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.4s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Username"
              name="username"
              placeholder="Enter username"
              icon={<FaUser />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.6s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Password"
              type="password"
              name="password"
              placeholder="Enter password"
              icon={<RiLockPasswordFill />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.8s", animationFillMode: "both" }}
          >
            <PrimaryButton>Login</PrimaryButton>
          </div>
        </form>

        <p 
          className="text-center mt-4 opacity-70 text-sm transition-opacity duration-300 animate-fadeIn" 
          style={{ 
            color: "var(--text-color)",
            animationDelay: "1s",
            animationFillMode: "both"
          }}
        >
          Don't have an account?{" "}
          <Link to="/quizmaster/register" 
            className="underline opacity-90 hover:opacity-100 transition-all duration-300 hover:scale-105 inline-block" 
            style={{ color: "var(--text-color)" }}
          >
            Register
          </Link>
        </p>
      </AuthCard>
    </div>
  );
}
  