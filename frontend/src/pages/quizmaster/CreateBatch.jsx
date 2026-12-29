import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaArrowLeft, FaSave, FaCalendar } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const CreateBatch = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(false);

  const [batchData, setBatchData] = useState({
    batch_code: "",
    name: "",
  });

  // Authentication and role check
  if (authLoading) {
    return <p>Loading...</p>;
  }

  if (!user || user.role?.toUpperCase() !== "ADMIN") {
    navigate("/quizmaster/dashboard", { replace: true });
    return null;
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setBatchData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const generateBatchCode = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    return `${year}-${month}`;
  };

  const generateBatchName = () => {
    const now = new Date();
    const monthName = now.toLocaleString("en-US", {
      month: "long",
    });

    return `${monthName} ${now.getFullYear()} Batch`;
  };

  const handleGenerateCode = () => {
    setBatchData((prev) => ({
      ...prev,
      batch_code: generateBatchCode(),
      name: generateBatchName(),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!batchData.batch_code.trim() || !batchData.name.trim()) {
      showAlert(
        "warning",
        "Missing Fields",
        "Please fill in all required fields."
      );
      return;
    }

    const batchCodePattern = /^\d{4}-(0[1-9]|1[0-2])$/;

    if (!batchCodePattern.test(batchData.batch_code)) {
      showAlert(
        "error",
        "Invalid Batch Code",
        "Batch code must be in YYYY-MM format."
      );
      return;
    }

    setLoading(true);

    try {
      await api.post("/quizmaster/batches/create/", {
        batch_code: batchData.batch_code.trim(),
        name: batchData.name.trim(),
      });

      showAlert(
        "success",
        "Batch Created!",
        "Your new batch has been created successfully.",
        () => navigate("/quizmaster/dashboard")
      );

      setBatchData({
        batch_code: "",
        name: "",
      });

    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Something went wrong while creating the batch.";

      showAlert("error", "Creation Failed", message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page app-page-narrow">
      <div>
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/dashboard")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">Create New Batch</h1>
        </div>

        <form onSubmit={handleSubmit}>
          <DashboardCard>
            <h2
              className="text-xl font-semibold mb-6"
              style={{ color: "var(--text-color)" }}
            >
              Batch Details
            </h2>

            <div className="space-y-6">
              <div>
                <label className="field-label">
                  Batch Code *
                </label>

                <div className="field-inline">
                  <input
                    type="text"
                    name="batch_code"
                    value={batchData.batch_code}
                    onChange={handleInputChange}
                    placeholder="YYYY-MM (e.g., 2026-01)"
                    required
                    pattern="\d{4}-(0[1-9]|1[0-2])"
                    className="field"
                  />

                  <ActionButton
                    type="button"
                    variant="secondary"
                    onClick={handleGenerateCode}
                    className="w-full sm:w-auto shrink-0"
                  >
                    <FaCalendar className="inline mr-2" />
                    Auto
                  </ActionButton>
                </div>

                <p className="field-help">
                  Format: YYYY-MM (e.g., 2026-01)
                </p>
              </div>

              <div>
                <label className="field-label">
                  Batch Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={batchData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., January 2026 Batch"
                  required
                  className="field"
                />

                <p className="field-help">
                  A descriptive name for this batch.
                </p>
              </div>
            </div>
          </DashboardCard>

          <div className="action-row mt-6">
            <ActionButton
              type="button"
              variant="secondary"
              onClick={() => navigate("/quizmaster/dashboard")}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </ActionButton>

            <ActionButton
              type="submit"
              className="flex-1"
              disabled={loading}
            >
              <FaSave className="inline mr-2" />
              {loading ? "Creating..." : "Create Batch"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBatch;