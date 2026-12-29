import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useRef,
  } from "react";
import {
    FaCheckCircle,
    FaExclamationCircle,
    FaExclamationTriangle,
    FaInfoCircle,
    FaTimes,
  } from "react-icons/fa";
  
const AlertContext = createContext(null);

export const useAlert = () => {
const context = useContext(AlertContext);

if (!context) {
    throw new Error("useAlert must be used inside AlertProvider");
}

return context;
};

export const AlertProvider = ({ children }) => {
const [alert, setAlert] = useState(null);
const [confirmation, setConfirmation] = useState(null);

const confirmResolver = useRef(null);

// Custom Alert
const showAlert = useCallback((type, title, message, onClose = null) => {
    setAlert({ type, title, message, onClose });
}, []);

const icons = {
    success: <FaCheckCircle />,
    error: <FaExclamationCircle />,
    warning: <FaExclamationTriangle />,
    info: <FaInfoCircle />,
};

const type = alert?.type || "info";

const closeAlert = useCallback(() => {
    const callback = alert?.onClose;

    setAlert(null);
    callback?.();
}, [alert]);

// Custom Confirmation Dialog
const showConfirm = useCallback((title, message) => {
    // Prevent an unresolved confirmation from being overwritten.
    if (confirmResolver.current) {
    return Promise.resolve(false);
    }

    setConfirmation({ title, message });

    return new Promise((resolve) => {
    confirmResolver.current = resolve;
    });
}, []);

const handleConfirm = (confirmed) => {
    const resolve = confirmResolver.current;

    confirmResolver.current = null;
    setConfirmation(null);

    if (resolve) {
    resolve(confirmed);
    }
};

return (
    <AlertContext.Provider value={{ showAlert, showConfirm }}>
    {children}

    {/* Global Alert Dialog */}
    {alert && (
        <div className="alert-overlay">
            <div className={`alert-dialog alert-${type}`}>
                <button className="alert-close" onClick={closeAlert}>
                    <FaTimes />
                </button>
        
                <div className="alert-icon">
                    {icons[type] || icons.info}
                </div>
        
                <h2 className="alert-title">{alert.title}</h2>
        
                <p className="alert-message">{alert.message}</p>
        
                <button className="alert-button" onClick={closeAlert}>
                    OK
                </button>
            </div>
        </div>
    )}

    {/* Global Confirmation Dialog */}
    {confirmation && (
        <div className="alert-overlay">
        <div
            className="alert-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
        >
            <h2 className="alert-title">{confirmation.title}</h2>

            <p className="alert-message">{confirmation.message}</p>

            <div className="dialog-actions">
            <button
                type="button"
                onClick={() => handleConfirm(false)}
            >
                Cancel
            </button>

            <button
                type="button"
                onClick={() => handleConfirm(true)}
            >
                Confirm
            </button>
            </div>
        </div>
        </div>
    )}
    </AlertContext.Provider>
);
};