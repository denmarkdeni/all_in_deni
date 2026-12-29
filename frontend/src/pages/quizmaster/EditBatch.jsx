import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaArrowLeft, FaSave } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const EditBatch = () => {
  const navigate = useNavigate();
  const { batchCode } = useParams();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [batchData, setBatchData] = useState({
    batch_code: "",
    name: "",
  });

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      navigate("/quizmaster/dashboard", { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate]);

  const loadBatch = useCallback(async () => {
    if (!batchCode) return;
    setLoading(true);
    try {
      const response = await api.get(`/quizmaster/batches/${batchCode}/`);
      const b = response.data.batch;
      if (!b) {
        throw new Error("Batch not found.");
      }
      setBatchData({
        batch_code: b.batch_code || "",
        name: b.name || "",
      });
    } catch (error) {
      showAlert(
        "error",
        "Error Loading Batch",
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Unable to load batch."
      );
      navigate("/quizmaster/batches");
    } finally {
      setLoading(false);
    }
  }, [batchCode, navigate, showAlert]);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      loadBatch();
    }
  }, [authLoading, user, isAdmin, loadBatch]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setBatchData((prev) => ({
      ...prev,
      [name]: value,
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
    if (!batchCodePattern.test(batchData.batch_code.trim())) {
      showAlert(
        "error",
        "Invalid Batch Code",
        "Batch code must be in YYYY-MM format."
      );
      return;
    }

    setSaving(true);
    try {
      await api.put(`/quizmaster/batches/${batchCode}/update/`, {
        batch_code: batchData.batch_code.trim(),
        name: batchData.name.trim(),
      });

      showAlert(
        "success",
        "Batch Updated!",
        "Your batch has been updated successfully.",
        () => navigate("/quizmaster/batches")
      );
    } catch (error) {
      showAlert(
        "error",
        "Update Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Something went wrong while updating the batch."
      );
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user || !isAdmin || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading batch...</p>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="app-page app-page-narrow">
      <div>
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/batches")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">Edit Batch</h1>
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
                <label className="field-label">Batch Code *</label>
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
                <p className="field-help">
                  Format: YYYY-MM (e.g., 2026-01)
                </p>
              </div>

              <div>
                <label className="field-label">Batch Name *</label>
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
              onClick={() => navigate("/quizmaster/batches")}
              className="flex-1"
              disabled={saving}
            >
              Cancel
            </ActionButton>

            <ActionButton
              type="submit"
              className="flex-1"
              disabled={saving}
            >
              <FaSave className="inline mr-2" />
              {saving ? "Saving..." : "Update Batch"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBatch;
