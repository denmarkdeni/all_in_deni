import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaSave,
  FaEdit,
  FaUser,
  FaEnvelope,
  FaLayerGroup,
  FaGraduationCap,
  FaInfoCircle,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const StudentDetail = ({ mode = "view" }) => {
  const navigate = useNavigate();
  const { studentId } = useParams();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const isEdit = mode === "edit";
  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [studentData, setStudentData] = useState({
    username: "",
    email: "",
    full_name: "",
    batch: "",
    education: "",
    other_info: "",
    is_active: true,
    created_at: "",
  });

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

  const loadStudent = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const requests = [api.get(`/quizmaster/students/${studentId}/`)];
      if (isEdit) {
        requests.push(api.get("/quizmaster/batches/"));
      }
      const [studentRes, batchRes] = await Promise.all(requests);
      const s = studentRes.data.student;
      if (!s) {
        throw new Error("Student not found.");
      }

      setStudentData({
        username: s.username || "",
        email: s.email || "",
        full_name: s.full_name || "",
        batch: s.batch || "",
        education: s.education || "",
        other_info: s.other_info || "",
        is_active: s.is_active !== false,
        created_at: s.created_at || "",
      });

      if (batchRes) {
        setBatches(batchRes.data.batches || []);
      }
    } catch (error) {
      showAlert(
        "error",
        "Error Loading Student",
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Unable to load student details."
      );
      navigate("/quizmaster/students");
    } finally {
      setLoading(false);
    }
  }, [studentId, isEdit, navigate, showAlert]);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      loadStudent();
    }
  }, [authLoading, user, isAdmin, loadStudent]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setStudentData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.put(`/quizmaster/students/${studentId}/update/`, {
        email: studentData.email,
        full_name: studentData.full_name,
        batch: studentData.batch,
        education: studentData.education,
        other_info: studentData.other_info,
        is_active: studentData.is_active,
      });

      showAlert(
        "success",
        "Student Updated",
        "Student information updated successfully.",
        () => navigate("/quizmaster/students")
      );
    } catch (error) {
      showAlert(
        "error",
        "Update Failed",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to update student."
      );
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user || !isAdmin || loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading student...</p>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="app-page app-page-form">
      <div>
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/students")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">
            {isEdit ? "Edit Student" : "Student Details"}
          </h1>

          {!isEdit && (
            <ActionButton
              onClick={() => navigate(`/quizmaster/students/${studentId}/edit`)}
              className="w-auto shrink-0"
            >
              <FaEdit className="inline mr-2" />
              Edit
            </ActionButton>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <DashboardCard>
            <h2
              className="text-xl font-semibold mb-6"
              style={{ color: "var(--text-color)" }}
            >
              Student Information
            </h2>

            <div className="space-y-5">
              <div>
                <label className="field-label">
                  <FaUser className="inline mr-2" />
                  Username
                </label>
                <input
                  type="text"
                  value={studentData.username}
                  disabled
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
                {isEdit && (
                  <p className="field-help">Username cannot be changed</p>
                )}
              </div>

              <div>
                <label className="field-label">
                  <FaEnvelope className="inline mr-2" />
                  Email {isEdit && "*"}
                </label>
                <input
                  type="email"
                  name="email"
                  value={studentData.email}
                  onChange={handleInputChange}
                  disabled={!isEdit}
                  required={isEdit}
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              <div>
                <label className="field-label">
                  <FaUser className="inline mr-2" />
                  Full Name
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={studentData.full_name}
                  onChange={handleInputChange}
                  disabled={!isEdit}
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              <div>
                <label className="field-label">
                  <FaLayerGroup className="inline mr-2" />
                  Batch
                </label>
                {isEdit ? (
                  <select
                    name="batch"
                    value={studentData.batch}
                    onChange={handleInputChange}
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  >
                    <option value="">Not assigned</option>
                    {batches.map((batch) => (
                      <option key={batch.batch_code} value={batch.batch_code}>
                        {batch.name} ({batch.batch_code})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={studentData.batch || "Not assigned"}
                    disabled
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                )}
              </div>

              <div>
                <label className="field-label">
                  <FaGraduationCap className="inline mr-2" />
                  Education
                </label>
                <input
                  type="text"
                  name="education"
                  value={studentData.education}
                  onChange={handleInputChange}
                  disabled={!isEdit}
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              <div>
                <label className="field-label">
                  <FaInfoCircle className="inline mr-2" />
                  Additional Information
                </label>
                <textarea
                  name="other_info"
                  value={studentData.other_info}
                  onChange={handleInputChange}
                  disabled={!isEdit}
                  rows="4"
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              <div>
                <label className="field-label">Account Status</label>
                {isEdit ? (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={studentData.is_active}
                      onChange={handleInputChange}
                      className="w-4 h-4"
                    />
                    <span style={{ color: "var(--text-color)" }}>Active</span>
                  </label>
                ) : (
                  <input
                    type="text"
                    value={studentData.is_active ? "Active" : "Inactive"}
                    disabled
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                )}
              </div>

              {!isEdit && studentData.created_at && (
                <div>
                  <label className="field-label">Joined On</label>
                  <input
                    type="text"
                    value={new Date(studentData.created_at).toLocaleString()}
                    disabled
                    className="field"
                    style={{ color: "var(--text-color)" }}
                  />
                </div>
              )}
            </div>
          </DashboardCard>

          {isEdit && (
            <div className="action-row mt-6">
              <ActionButton
                variant="secondary"
                type="button"
                onClick={() => navigate("/quizmaster/students")}
                className="flex-1"
                disabled={saving}
              >
                Cancel
              </ActionButton>
              <ActionButton type="submit" className="flex-1" disabled={saving}>
                <FaSave className="inline mr-2" />
                {saving ? "Saving..." : "Save Changes"}
              </ActionButton>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default StudentDetail;
