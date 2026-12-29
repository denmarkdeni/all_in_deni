import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaLayerGroup,
  FaEdit,
  FaTrash,
  FaPlus,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const ManageBatches = () => {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/quizmaster/login", { replace: true });
      return;
    }
    if (!isAdmin) {
      navigate("/quizmaster/dashboard", { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate]);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/quizmaster/batches/");
      setBatches(response.data.batches || []);
    } catch (error) {
      setBatches([]);
      showAlert(
        "error",
        "Error Loading Batches",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to fetch batches."
      );
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      fetchBatches();
    }
  }, [authLoading, user, isAdmin, fetchBatches]);

  const handleDeleteBatch = async (batch) => {
    const confirmed = await showConfirm(
      "Delete Batch?",
      `Are you sure you want to delete "${batch.name}" (${batch.batch_code})?`
    );
    if (!confirmed) return;

    try {
      await api.delete(`/quizmaster/batches/${batch.batch_code}/delete/`);
      setBatches((prev) =>
        prev.filter((item) => item.batch_code !== batch.batch_code)
      );
      showAlert("success", "Deleted", "Batch deleted successfully.");
    } catch (error) {
      showAlert(
        "error",
        "Delete Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to delete batch."
      );
    }
  };

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading...</p>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="app-page">
      <div className="max-w-6xl mx-auto">
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/dashboard")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">Manage Batches</h1>

          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/create-batch")}
            className="w-auto shrink-0"
          >
            <FaPlus className="inline mr-2" />
            Create Batch
          </ActionButton>
        </div>

        {loading ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>Loading batches...</p>
          </DashboardCard>
        ) : batches.length === 0 ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>No batches found.</p>
          </DashboardCard>
        ) : (
          <div className="card-grid">
            {batches.map((batch) => (
              <DashboardCard key={batch.batch_code}>
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <FaLayerGroup className="opacity-70 shrink-0" />
                      <h3
                        className="text-xl font-semibold truncate"
                        style={{ color: "var(--text-color)" }}
                      >
                        {batch.name}
                      </h3>
                    </div>
                    <div className="result-id">
                      <span className="chip">Code: {batch.batch_code}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/quizmaster/batches/${batch.batch_code}/edit`)
                      }
                      aria-label={`Edit ${batch.name}`}
                      title="Edit Batch"
                      className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] hover:border-[var(--accent)] transition-colors"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaEdit />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBatch(batch)}
                      aria-label={`Delete ${batch.name}`}
                      title="Delete Batch"
                      className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] text-red-500 hover:border-red-500 transition-colors"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </DashboardCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageBatches;
