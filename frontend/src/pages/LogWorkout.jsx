
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function LogWorkout() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    category: "run",
    workoutDate: new Date().toISOString().slice(0, 16),
    durationMinutes: "",
    distanceKm: "",
    feeling: "good",
    details: "",
    comments: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.durationMinutes || Number(formData.durationMinutes) <= 0) {
      setError("Please enter a valid workout duration.");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        ...formData,
        workoutDate: new Date(formData.workoutDate).toISOString(),
        durationMinutes: Number(formData.durationMinutes),
        distanceKm: formData.distanceKm === ""
          ? null
          : Number(formData.distanceKm),
      };

      await api.post("/workouts", payload);

      setSuccess("Workout logged successfully!");

      setTimeout(() => {
        navigate("/student");
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to log workout."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white sm:p-8">
      <div className="mx-auto max-w-2xl">

        <button
          onClick={() => navigate("/student")}
          className="mb-6 text-sm text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">Log Workout</h1>

        <p className="mt-2 text-slate-400">
          Record your workout and track your progress.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >

          {/* Workout Category */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Workout Category
            </label>

            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            >
              <option value="run">Run</option>
              <option value="cycling">Cycling</option>
              <option value="gym">Gym</option>
              <option value="cardio">Cardio</option>
            </select>
          </div>

          {/* Date and Time */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Workout Date & Time
            </label>

            <input
              type="datetime-local"
              name="workoutDate"
              value={formData.workoutDate}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Duration (minutes)
            </label>

            <input
              type="number"
              name="durationMinutes"
              value={formData.durationMinutes}
              onChange={handleChange}
              min="1"
              required
              placeholder="e.g. 45"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          {/* Distance */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Distance (km) - Optional
            </label>

            <input
              type="number"
              name="distanceKm"
              value={formData.distanceKm}
              onChange={handleChange}
              min="0"
              step="0.01"
              placeholder="e.g. 8"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          {/* Feeling */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              How did you feel?
            </label>

            <select
              name="feeling"
              value={formData.feeling}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            >
              <option value="excellent">Excellent</option>
              <option value="good">Good</option>
              <option value="average">Average</option>
              <option value="tired">Tired</option>
              <option value="exhausted">Exhausted</option>
            </select>
          </div>

          {/* Details */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Workout Details
            </label>

            <textarea
              name="details"
              value={formData.details}
              onChange={handleChange}
              rows="3"
              placeholder="Describe your workout..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          {/* Comments */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Additional Comments
            </label>

            <textarea
              name="comments"
              value={formData.comments}
              onChange={handleChange}
              rows="3"
              placeholder="Any additional notes?"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {success && (
            <p className="text-sm text-green-400">{success}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Saving Workout..." : "Save Workout"}
          </button>

        </form>
      </div>
    </div>
  );
}

export default LogWorkout;
