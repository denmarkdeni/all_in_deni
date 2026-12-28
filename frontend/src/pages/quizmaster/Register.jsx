import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthInput from "../../components/auth/AuthInput";
import AuthCard from "../../components/auth/AuthCard";
import PrimaryButton from "../../components/ui/PrimaryButton";

import { FaUser, FaEnvelope } from "react-icons/fa";
import { RiLockPasswordFill, RiLockPasswordLine } from "react-icons/ri";
import { HiUserCircle } from "react-icons/hi";

import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";

const Register = () => {
  const {showAlert} = useAlert();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    full_name: "",
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const theme = localStorage.getItem("theme") || "light";

  useEffect(() => {
    document.documentElement.classList.add(theme);
  }, [theme]);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm_password) {
      showAlert("warning", "Paathu Bro 😒" , "Password Olunga Match Agala.")
      return;
    }

    try {
      const response = await api.post('/quizmaster/register/', {
        full_name: formData.full_name,
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });
   
      if (response.status >= 200 && response.status < 300) {
        showAlert("success", "Magilchi 😊" , "Registration successful!", ()=>{navigate('/quizmaster/login')});
      }
    } catch (error) { 
      if (error.response) {
        showAlert("error", "Etho Problem" , error.response.data?.detail);
      } else {
        showAlert("error", "Etho Problem" , "Enna problem nu therila!");
      }
    }
  };

  return (
    <div className="app-page app-page-center">

      <AuthCard>
        <h2 className="auth-title text-center mb-6 animate-fadeIn">
          Create Account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-1">
          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.3s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Full Name"
              name="full_name"
              placeholder="Enter your full name"
              icon={<HiUserCircle />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.4s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Username"
              name="username"
              placeholder="Choose a username"
              icon={<FaUser />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.5s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Email"
              name="email"
              type="email"
              placeholder="Enter your email"
              icon={<FaEnvelope />}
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
              placeholder="Create a password"
              icon={<RiLockPasswordFill />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.7s", animationFillMode: "both" }}
          >
            <AuthInput
              label="Confirm Password"
              type="password"
              name="confirm_password"
              placeholder="Confirm your password"
              icon={<RiLockPasswordLine />}
              onChange={handleChange}
            />
          </div>

          <div 
            className="animate-slideInUp"
            style={{ animationDelay: "0.8s", animationFillMode: "both" }}
          >
            <PrimaryButton>Register</PrimaryButton>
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
          Already have an account?{" "}
          <Link 
            to="/quizmaster/login" 
            className="underline opacity-90 hover:opacity-100 transition-all duration-300 hover:scale-105 inline-block" 
            style={{ color: "var(--text-color)" }}
          >
            Login
          </Link>
        </p>
      </AuthCard>
    </div>
  );
};

export default Register;
