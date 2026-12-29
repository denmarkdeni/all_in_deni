import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaUser,
  FaEnvelope,
  FaLayerGroup,
  FaEye,
  FaEdit,
  FaTrash,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const ManageStudents = () => {
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [students, setStudents] = useState([]);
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

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/quizmaster/students/");
      setStudents(response.data.students || []);
    } catch (error) {
      setStudents([]);
      showAlert(
        "error",
        "Error Loading Students",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to fetch students."
      );
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      fetchStudents();
    }
  }, [authLoading, user, isAdmin, fetchStudents]);

  const handleDeleteStudent = async (student) => {
    const confirmed = await showConfirm(
      "Delete Student?",
      `Are you sure you want to delete "${student.full_name || student.username}"?`
    );
    if (!confirmed) return;

    try {
      await api.delete(`/quizmaster/students/${student.id}/delete/`);
      setStudents((prev) => prev.filter((item) => item.id !== student.id));
      showAlert("success", "Deleted", "Student deleted successfully.");
    } catch (error) {
      showAlert(
        "error",
        "Delete Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to delete student."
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

          <h1 className="page-title">Manage Students</h1>
        </div>

        {loading ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>Loading students...</p>
          </DashboardCard>
        ) : students.length === 0 ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>No students found.</p>
          </DashboardCard>
        ) : (
          <div className="card-grid">
            {students.map((student) => (
              <DashboardCard key={student.id}>
                <div className="flex justify-between items-start gap-3 mb-4">
                  <div className="min-w-0 flex-1">
                    <h3
                      className="text-xl font-semibold mb-1 truncate"
                      style={{ color: "var(--text-color)" }}
                    >
                      {student.full_name || student.username}
                    </h3>
                    <div className="result-id">
                      <span className="chip">@{student.username}</span>
                      {!student.is_active && (
                        <span className="chip text-red-500">Inactive</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/quizmaster/students/${student.id}`)}
                      aria-label={`View ${student.username}`}
                      title="View Student"
                      className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] hover:border-[var(--accent)] transition-colors"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaEye />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/quizmaster/students/${student.id}/edit`)
                      }
                      aria-label={`Edit ${student.username}`}
                      title="Edit Student"
                      className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] hover:border-[var(--accent)] transition-colors"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaEdit />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(student)}
                      aria-label={`Delete ${student.username}`}
                      title="Delete Student"
                      className="p-2 rounded-lg border border-[var(--line)] bg-[var(--field)] text-red-500 hover:border-red-500 transition-colors"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div
                    className="flex items-center gap-2"
                    style={{ color: "var(--text-color)" }}
                  >
                    <FaEnvelope className="opacity-70 shrink-0" />
                    <span className="truncate">{student.email}</span>
                  </div>

                  <div
                    className="flex items-center gap-2"
                    style={{ color: "var(--text-color)" }}
                  >
                    <FaLayerGroup className="opacity-70 shrink-0" />
                    <span>Batch: {student.batch || "Not assigned"}</span>
                  </div>

                  {student.education && (
                    <div
                      className="flex items-center gap-2"
                      style={{ color: "var(--text-color)" }}
                    >
                      <FaUser className="opacity-70 shrink-0" />
                      <span className="truncate">{student.education}</span>
                    </div>
                  )}
                </div>
              </DashboardCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageStudents;
