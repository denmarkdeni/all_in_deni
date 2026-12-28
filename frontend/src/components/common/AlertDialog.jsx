import React from "react";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimes,
} from "react-icons/fa";

const alertConfig = {
  success: {
    icon: FaCheckCircle,
    title: "Success",
  },
  error: {
    icon: FaExclamationCircle,
    title: "Error",
  },
  warning: {
    icon: FaExclamationTriangle,
    title: "Warning",
  },
  info: {
    icon: FaInfoCircle,
    title: "Information",
  },
};

const AlertDialog = ({
  type = "info",
  title,
  message,
  onClose,
  buttonText = "OK",
}) => {
  const config = alertConfig[type] || alertConfig.info;
  const Icon = config.icon;

  return (
    <div className="alert-overlay" onClick={onClose}>
      <div
        className={`alert-dialog alert-${type}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="alert-title"
        aria-describedby="alert-message"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <FaTimes />
        </button>

        <div className="alert-icon">
          <Icon />
        </div>

        <h2 id="alert-title" className="alert-title">
          {title || config.title}
        </h2>

        <p id="alert-message" className="alert-message">
          {message}
        </p>

        <button
          type="button"
          className="alert-button"
          onClick={onClose}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
};

export default AlertDialog;