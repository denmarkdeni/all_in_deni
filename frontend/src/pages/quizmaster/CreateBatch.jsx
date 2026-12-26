import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaArrowLeft, FaSave, FaCalendar } from "react-icons/fa";
import api from "../../api/client";

const CreateBatch = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [batchData, setBatchData] = useState({
    batch_code: "",
    name: "",
  });

  useEffect(() => {
    const user = localStorage.getItem("username");
    const role = localStorage.getItem("role");
    
    if (!user || role?.toLowerCase() !== "admin") {
      navigate("/quizmaster/dashboard");
      return;
    }
    
    setUsername(user);
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setBatchData({ ...batchData, [name]: value });
  };

  const generateBatchCode = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  };

  const handleGenerateCode = () => {
    setBatchData({ ...batchData, batch_code: generateBatchCode() });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (!batchData.batch_code || !batchData.name) {
      alert("Please fill in all required fields");
      setLoading(false);
      return;
    }

    // Validate batch code format (YYYY-MM)
    const batchCodePattern = /^\d{4}-\d{2}$/;
    if (!batchCodePattern.test(batchData.batch_code)) {
      alert("Batch code must be in format YYYY-MM (e.g., 2024-01)");
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/quizmaster/batches/create/', batchData);

      const data = await response.data;

      if (response.status >= 200 && response.status < 300) {
        alert("Batch created successfully!");
        navigate("/quizmaster/dashboard");
      } else {
        alert(`Error creating batch: ${response.data.error}`);
      }
    } catch (error) {
      if (error.response && error.response.data?.error) {
        alert(`Error creating batch: ${error.response.data.error}`);
      } else {
        alert('Error creating batch!');
      }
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
          <h1 className="page-title">
            Create New Batch
          </h1>
        </div>

        <form onSubmit={handleSubmit}>
          <DashboardCard>
            <h2 className="text-xl font-semibold mb-6" style={{ color: "var(--text-color)" }}>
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
                    placeholder="YYYY-MM (e.g., 2024-01)"
                    required
                    pattern="\d{4}-\d{2}"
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
                  Format: YYYY-MM (e.g., 2024-01 for January 2024)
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
                  placeholder="e.g., January 2024 Batch"
                  required
                  className="field"
                />
                <p className="field-help">
                  A descriptive name for this batch (e.g., "January 2024 Batch")
                </p>
              </div>
            </div>
          </DashboardCard>

          <div className="action-row mt-6">
            <ActionButton
              variant="secondary"
              onClick={() => navigate("/quizmaster/dashboard")}
              className="flex-1"
            >
              Cancel
            </ActionButton>
            <ActionButton
              type="submit"
              onClick={handleSubmit}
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

