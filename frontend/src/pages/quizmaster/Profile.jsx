import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import { FaArrowLeft, FaSave, FaUser, FaEnvelope, FaLayerGroup, FaGraduationCap, FaInfoCircle } from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";

const Profile = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [batches, setBatches] = useState([]);
  const [profileData, setProfileData] = useState({
    username: "",
    email: "",
    role: "",
    batch: "",
    full_name: "",
    education: "",
    other_info: "",
  });

  useEffect(() => {
    const user = localStorage.getItem("username");
    if (!user) {
      navigate("/quizmaster/login");
      return;
    }
    setUsername(user);
  }, [navigate]);

  useEffect(() => {
    if (username) {
      fetchProfile();
      fetchBatches();
    }
  }, [username]);

  const fetchProfile = async () => {
    if (!username) return;
    setLoading(true);
    try {
      const response = await api.get(`/quizmaster/profile/?username=${username}`);
      const data = response.data;
      
      if (response.status >= 200 && response.status < 300) {
        setProfileData({
          username: data.profile?.username || "",
          email: data.profile?.email || "",
          role: data.profile?.role || "",
          batch: data.profile?.batch || "",
          full_name: data.profile?.full_name || "",
          education: data.profile?.education || "",
          other_info: data.profile?.other_info || "",
        });
        // Update localStorage with batch if it exists
        if (data.profile.batch) {
          localStorage.setItem("userBatch", data.profile.batch);
        } else {
          localStorage.removeItem("userBatch");
        }
      } else {
        showAlert( "error", "Error", data?.error || "Failed to load profile");
      }
    } catch (error) {
      showAlert( "error", "Error", error.response.data?.error || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      const response = await api.get('/quizmaster/batches/');
      const data = response.data;
      if (response.status >= 200 && response.status < 300) {
        setBatches(data.batches || []);
      } else {
        showAlert( "error", "Error", data?.error || "Failed to load Batches");
      }
    } catch (error) {
      if (error.response && error.response.data?.error) {
        showAlert( "error", "Error", error.response.data?.error || "Failed to load profile");
      } else {
        alert('Error fetching batches!');
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
  
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await api.put('/quizmaster/profile/update/', { 
        username: profileData.username,
        email: profileData.email,
        batch: profileData.batch,
        full_name: profileData.full_name,
        education: profileData.education,
        other_info: profileData.other_info,
      });

      const data = response.data;

      if (response.status >= 200 && response.status < 300) {
        showAlert("success", "wow", "Profile updated successfully!");
        // Update localStorage with batch
        if (data.profile.batch) {
          localStorage.setItem("userBatch", data.profile.batch);
        } else {
          localStorage.removeItem("userBatch");
        }
        setProfileData(data.profile);
      } else {
        alert(data.error || "Error updating profile");
      }
    } catch (error) {
      showAlert( "error", "Error", error.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-page app-page-center">
        <DashboardCard>
          <p style={{ color: "var(--text-color)" }}>Loading profile...</p>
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
            onClick={() => navigate("/quizmaster/dashboard")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>
          <h1 className="page-title">
            My Profile
          </h1>
        </div>

        <form>
          <DashboardCard>
            <h2 className="text-xl font-semibold mb-6" style={{ color: "var(--text-color)" }}>
              Profile Information
            </h2>
            <div className="space-y-6">
              {/* Username (Read-only) */}
              <div>
                <label className="field-label">
                  <FaUser className="inline mr-2" />
                  Username
                </label>
                <input
                  type="text"
                  value={profileData.username}
                  disabled
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
                <p className="field-help">
                  Username cannot be changed
                </p>
              </div>

              {/* Email */}
              <div>
                <label className="field-label">
                  <FaEnvelope className="inline mr-2" />
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleInputChange}
                  required
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              {/* Full Name */}
              <div>
                <label className="field-label">
                  <FaUser className="inline mr-2" />
                  Full Name
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={profileData.full_name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              {/* Batch Selection */}
              <div>
                <label className="field-label">
                  <FaLayerGroup className="inline mr-2" />
                  Batch *
                </label>
                <select
                  name="batch"
                  value={profileData.batch}
                  onChange={handleInputChange}
                  required
                  className="field"
                  style={{ color: "var(--text-color)" }}
                >
                  <option value="">Select Batch</option>
                  {batches.map((batch) => (
                    <option key={batch.batch_code} value={batch.batch_code}>
                      {batch.name} ({batch.batch_code})
                    </option>
                  ))}
                </select>
                <p className="field-help">
                  Select your batch to access quizzes assigned to it
                </p>
              </div>

              {/* Education */}
              <div>
                <label className="field-label">
                  <FaGraduationCap className="inline mr-2" />
                  Education
                </label>
                <input
                  type="text"
                  name="education"
                  value={profileData.education}
                  onChange={handleInputChange}
                  placeholder="e.g., Bachelor's in Computer Science, High School, etc."
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              {/* Other Info */}
              <div>
                <label className="field-label">
                  <FaInfoCircle className="inline mr-2" />
                  Additional Information
                </label>
                <textarea
                  name="other_info"
                  value={profileData.other_info}
                  onChange={handleInputChange}
                  placeholder="Any additional information about yourself..."
                  rows="4"
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
              </div>

              {/* Role (Read-only) */}
              <div>
                <label className="field-label">
                  Role
                </label>
                <input
                  type="text"
                  value={profileData.role}
                  disabled
                  className="field"
                  style={{ color: "var(--text-color)" }}
                />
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
              disabled={saving}
            >
              <FaSave className="inline mr-2" />
              {saving ? "Saving..." : "Save Profile"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;

