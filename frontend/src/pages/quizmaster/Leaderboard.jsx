import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "../../components/dashboard/DashboardCard";
import ActionButton from "../../components/dashboard/ActionButton";
import {
  FaArrowLeft,
  FaTrophy,
  FaUsers,
  FaGlobe,
  FaStar,
} from "react-icons/fa";
import api from "../../api/client";
import { useAlert } from "../../context/AlertContext";
import { useAuth } from "../../context/AuthContext";

const Leaderboard = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const { user, loading: authLoading } = useAuth();

  const [scope, setScope] = useState("batch");
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [currentUserPoints, setCurrentUserPoints] = useState(0);
  const [batchCode, setBatchCode] = useState(null);
  const [emptyMessage, setEmptyMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/quizmaster/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  const fetchLeaderboard = useCallback(async (selectedScope) => {
    setLoading(true);
    setEmptyMessage("");

    try {
      const response = await api.get("/quizmaster/leaderboard/", {
        params: { scope: selectedScope },
      });

      const data = response.data;
      setLeaderboard(data.leaderboard || []);
      setCurrentUserRank(data.current_user_rank ?? null);
      setCurrentUserPoints(data.current_user_points ?? 0);
      setBatchCode(data.batch || null);
      if (data.message) {
        setEmptyMessage(data.message);
      }
    } catch (error) {
      setLeaderboard([]);
      showAlert(
        "error",
        "Error Loading Leaderboard",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load leaderboard."
      );
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    if (!authLoading && user) {
      fetchLeaderboard(scope);
    }
  }, [authLoading, user, scope, fetchLeaderboard]);

  const getRankStyle = (rank) => {
    if (rank === 1) return "text-yellow-500";
    if (rank === 2) return "text-gray-400";
    if (rank === 3) return "text-amber-600";
    return "opacity-60";
  };

  if (authLoading || !user) {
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
      <div className="max-w-4xl mx-auto">
        <div className="page-head">
          <ActionButton
            variant="secondary"
            onClick={() => navigate("/quizmaster/dashboard")}
            className="w-auto shrink-0"
          >
            <FaArrowLeft className="inline mr-2" />
            Back
          </ActionButton>

          <h1 className="page-title">Leaderboard</h1>
        </div>

        {/* Toggle Tabs */}
        <DashboardCard className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <ActionButton
                variant={scope === "batch" ? "primary" : "secondary"}
                onClick={() => setScope("batch")}
                className="w-auto"
              >
                <FaUsers className="inline mr-2" />
                Batch{batchCode ? ` (${batchCode})` : ""}
              </ActionButton>

              <ActionButton
                variant={scope === "global" ? "primary" : "secondary"}
                onClick={() => setScope("global")}
                className="w-auto"
              >
                <FaGlobe className="inline mr-2" />
                Global
              </ActionButton>
            </div>

            {currentUserRank !== null && (
              <div className="result-id">
                <span className="chip">Your Rank: #{currentUserRank}</span>
                <span className="chip">
                  <FaStar className="inline mr-1 text-yellow-500" />
                  {currentUserPoints} pts
                </span>
              </div>
            )}
          </div>
        </DashboardCard>

        {/* Leaderboard List */}
        {loading ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>
              Loading leaderboard...
            </p>
          </DashboardCard>
        ) : leaderboard.length === 0 ? (
          <DashboardCard>
            <p style={{ color: "var(--text-color)" }}>
              {emptyMessage || "No students found for this leaderboard."}
            </p>
          </DashboardCard>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((entry) => (
              <DashboardCard
                key={entry.username}
                className={
                  entry.is_current_user
                    ? "border-2 border-[var(--accent)]"
                    : ""
                }
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex items-center gap-2 shrink-0 w-16">
                      <FaTrophy className={`text-xl ${getRankStyle(entry.rank)}`} />
                      <span
                        className="text-lg font-bold"
                        style={{ color: "var(--text-color)" }}
                      >
                        #{entry.rank}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="result-id">
                        <h3
                          className="text-lg font-semibold truncate"
                          style={{ color: "var(--text-color)" }}
                        >
                          {entry.full_name}
                        </h3>
                        {entry.is_current_user && (
                          <span className="chip font-semibold">You</span>
                        )}
                      </div>
                      <div className="result-id mt-1">
                        <span
                          className="text-sm opacity-70"
                          style={{ color: "var(--text-color)" }}
                        >
                          @{entry.username}
                        </span>
                        {entry.batch && (
                          <span className="chip">Batch: {entry.batch}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className="text-xl font-bold"
                      style={{ color: "var(--text-color)" }}
                    >
                      {entry.points}
                    </div>
                    <div
                      className="text-xs opacity-70"
                      style={{ color: "var(--text-color)" }}
                    >
                      points
                    </div>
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

export default Leaderboard;
