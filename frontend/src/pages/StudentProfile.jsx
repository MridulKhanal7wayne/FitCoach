
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Activity,
  Utensils,
  Clock,
  MapPin,
  Calendar,
  Flame,
  Beef,
  Wheat,
  Droplets,
} from "lucide-react";

import api from "../services/api";
import CoachSidebar from "../components/CoachSidebar";

function formatDate(date) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StudentProfile() {
  const { studentId } = useParams();

  const [student, setStudent] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mealComments, setMealComments] = useState({});
  const [savingFeedback, setSavingFeedback] = useState({});
  const [feedbackMessages, setFeedbackMessages] = useState({});
  const [dailySummary, setDailySummary] = useState(null);
  const [weeklySummary, setWeeklySummary] = useState(null);
  const [dailyComment, setDailyComment] = useState("");
  const [weeklyComment, setWeeklyComment] = useState("");

  const [dailyFeedbackMessage, setDailyFeedbackMessage] = useState("");
  const [weeklyFeedbackMessage, setWeeklyFeedbackMessage] = useState("");

  const [savingDailyFeedback, setSavingDailyFeedback] = useState(false);
  const [savingWeeklyFeedback, setSavingWeeklyFeedback] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [
          workoutResponse,
          mealResponse,
          dailyResponse,
          weeklyResponse
        ] = await Promise.all([
          api.get(`/coach/students/${studentId}/workouts`),
          api.get(`/coach/students/${studentId}/meals`),
          api.get(`/coach/students/${studentId}/summary/daily`),
          api.get(`/coach/students/${studentId}/summary/weekly`),
        ]);
        setStudent(workoutResponse.data.student);
        setWorkouts(workoutResponse.data.workouts || []);
        setMeals(mealResponse.data.meals || []);
        setDailySummary(dailyResponse.data);
        setWeeklySummary(weeklyResponse.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load student profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [studentId]);

  // Calculate total nutrition across all meals
  const nutritionTotals = meals.reduce(
    (totals, meal) => ({
      calories: totals.calories + Number(meal.nutrition?.totalCalories || 0),
      protein: totals.protein + Number(meal.nutrition?.protein || 0),
      carbs: totals.carbs + Number(meal.nutrition?.carbs || 0),
      fat: totals.fat + Number(meal.nutrition?.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const submitMealFeedback = async (mealId) => {
    const comment = mealComments[mealId]?.trim();

    if (!comment) {
      setFeedbackMessages((prev) => ({
        ...prev,
        [mealId]: "Please write some feedback first.",
      }));
      return;
    }

    try {
      setSavingFeedback((prev) => ({
        ...prev,
        [mealId]: true,
      }));

      await api.post(
        `/coach/students/${studentId}/meals/${mealId}/feedback`,
        { comment }
      );

      setMealComments((prev) => ({
        ...prev,
        [mealId]: "",
      }));

      setFeedbackMessages((prev) => ({
        ...prev,
        [mealId]: "Feedback submitted successfully!",
      }));
    } catch (err) {
      setFeedbackMessages((prev) => ({
        ...prev,
        [mealId]:
          err.response?.data?.message ||
          "Unable to submit feedback.",
      }));
    } finally {
      setSavingFeedback((prev) => ({
        ...prev,
        [mealId]: false,
      }));
    }
  };
  // Submit Daily Summary Feedback
  const submitDailyFeedback = async () => {
    const comment = dailyComment.trim();

    if (!comment) {
      setDailyFeedbackMessage("Please write daily feedback first.");
      return;
    }

    try {
      setSavingDailyFeedback(true);
      setDailyFeedbackMessage("");

      await api.post(
        `/coach/students/${studentId}/summary-feedback`,
        {
          targetType: "daily",
          date: dailySummary.date,
          comment,
        }
      );

      setDailyComment("");
      setDailyFeedbackMessage("Daily feedback submitted successfully!");
    } catch (err) {
      setDailyFeedbackMessage(
        err.response?.data?.message || "Unable to submit daily feedback."
      );
    } finally {
      setSavingDailyFeedback(false);
    }
  };

  // Submit Weekly Summary Feedback
  const submitWeeklyFeedback = async () => {
    const comment = weeklyComment.trim();

    if (!comment) {
      setWeeklyFeedbackMessage("Please write weekly feedback first.");
      return;
    }

    try {
      setSavingWeeklyFeedback(true);
      setWeeklyFeedbackMessage("");

      await api.post(
        `/coach/students/${studentId}/summary-feedback`,
        {
          targetType: "weekly",
          weekStart: weeklySummary.week.start,
          comment,
        }
      );

      setWeeklyComment("");
      setWeeklyFeedbackMessage("Weekly feedback submitted successfully!");
    } catch (err) {
      setWeeklyFeedbackMessage(
        err.response?.data?.message || "Unable to submit weekly feedback."
      );
    } finally {
      setSavingWeeklyFeedback(false);
    }
  };
  return (
    <div className="flex min-h-screen bg-slate-950 text-white">
      <CoachSidebar />

      <main className="min-w-0 flex-1 p-8">

        <Link
          to="/coach/students"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Students
        </Link>

        {loading && (
          <p className="text-slate-400">Loading student profile...</p>
        )}

        {error && (
          <div className="rounded-lg bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {!loading && !error && student && (
          <>
            {/* Student Information */}
            {/* Student Information */}
            <section className="mb-10 rounded-xl border border-slate-800 bg-slate-900 p-8">
              {/* DAILY SUMMARY */}
              <section className="mb-10">
                <h2 className="mb-5 text-xl font-bold">Daily Summary</h2>

                {dailySummary && (
                  <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                      <p className="text-sm text-slate-400">Workouts</p>
                      <h3 className="mt-2 text-2xl font-bold">
                        {dailySummary.workouts.totalWorkouts}
                      </h3>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                      <p className="text-sm text-slate-400">Duration</p>
                      <h3 className="mt-2 text-2xl font-bold">
                        {dailySummary.workouts.totalDurationMinutes} min
                      </h3>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                      <p className="text-sm text-slate-400">Distance</p>
                      <h3 className="mt-2 text-2xl font-bold">
                        {dailySummary.workouts.totalDistanceKm} km
                      </h3>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                      <p className="text-sm text-slate-400">Calories</p>
                      <h3 className="mt-2 text-2xl font-bold">
                        {dailySummary.nutrition.totalCalories} kcal
                      </h3>
                    </div>

                    <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-900 p-5 xl:col-span-4">
                      <h3 className="font-semibold">Nutrition Breakdown</h3>

                      <div className="mt-4 grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-slate-400">Protein</p>
                          <p className="mt-1 text-xl font-bold">
                            {dailySummary.nutrition.totalProtein} g
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-400">Carbs</p>
                          <p className="mt-1 text-xl font-bold">
                            {dailySummary.nutrition.totalCarbs} g
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-400">Fat</p>
                          <p className="mt-1 text-xl font-bold">
                            {dailySummary.nutrition.totalFat} g
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
              {/* DAILY SUMMARY FEEDBACK */}
              <section className="mb-10 rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h3 className="text-lg font-bold">Daily Coach Feedback</h3>

                <p className="mt-2 text-sm text-slate-400">
                  Share your feedback about today's training and nutrition.
                </p>

                <textarea
                  value={dailyComment}
                  onChange={(e) => setDailyComment(e.target.value)}
                  placeholder="Write your daily feedback..."
                  rows={4}
                  className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
                />

                {dailyFeedbackMessage && (
                  <p className="mt-3 text-sm text-blue-400">
                    {dailyFeedbackMessage}
                  </p>
                )}

                <button
                  type="button"
                  onClick={submitDailyFeedback}
                  disabled={savingDailyFeedback}
                  className="mt-4 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {savingDailyFeedback ? "Submitting..." : "Submit Daily Feedback"}
                </button>
              </section>
              {/* WEEKLY SUMMARY */}
              <section className="mb-10">
                <h2 className="mb-5 text-xl font-bold">Weekly Summary</h2>

                {weeklySummary && (
                  <>
                    <p className="mb-5 text-sm text-slate-400">
                      {weeklySummary.week.start} to {weeklySummary.week.end}
                    </p>

                    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-sm text-slate-400">Workouts</p>
                        <h3 className="mt-2 text-2xl font-bold">
                          {weeklySummary.workouts.totalWorkouts}
                        </h3>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-sm text-slate-400">Duration</p>
                        <h3 className="mt-2 text-2xl font-bold">
                          {weeklySummary.workouts.totalDurationMinutes} min
                        </h3>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-sm text-slate-400">Distance</p>
                        <h3 className="mt-2 text-2xl font-bold">
                          {weeklySummary.workouts.totalDistanceKm} km
                        </h3>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-sm text-slate-400">Calories</p>
                        <h3 className="mt-2 text-2xl font-bold">
                          {weeklySummary.nutrition.totalCalories} kcal
                        </h3>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                      <h3 className="font-semibold">Weekly Nutrition</h3>

                      <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
                        <div>
                          <p className="text-sm text-slate-400">Protein</p>
                          <p className="mt-1 text-xl font-bold">
                            {weeklySummary.nutrition.totalProtein} g
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-400">Carbs</p>
                          <p className="mt-1 text-xl font-bold">
                            {weeklySummary.nutrition.totalCarbs} g
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-400">Fat</p>
                          <p className="mt-1 text-xl font-bold">
                            {weeklySummary.nutrition.totalFat} g
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-400">Average Calories / Day</p>
                          <p className="mt-1 text-xl font-bold">
                            {weeklySummary.nutrition.averageCaloriesPerDay} kcal
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                      <h3 className="font-semibold">Daily Breakdown</h3>

                      <div className="mt-4 space-y-4">
                        {weeklySummary.dailyBreakdown.map((day) => (
                          <div
                            key={day.date}
                            className="flex flex-wrap justify-between gap-3 border-b border-slate-800 pb-3 last:border-0"
                          >
                            <div>
                              <p className="font-semibold">{day.date}</p>
                              <p className="text-sm text-slate-400">
                                {day.workouts} workouts · {day.durationMinutes} min · {day.distanceKm} km
                              </p>
                            </div>

                            <div className="text-sm text-slate-300">
                              <p>{day.calories} kcal</p>
                              <p className="text-slate-400">
                                {day.protein} g protein
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </section>
              
              <div className="flex items-center gap-5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
                  <User size={32} />
                </div>

                <div>
                  <h1 className="text-3xl font-bold">
                    {student.name}
                  </h1>

                  <p className="mt-2 text-slate-400">
                    {student.email}
                  </p>

                  <p className="mt-2 text-sm text-emerald-400">
                    Student Account
                  </p>
                </div>
              </div>
            </section>
{/* WEEKLY SUMMARY FEEDBACK */}
<section className="mb-10 rounded-xl border border-slate-800 bg-slate-900 p-6">
  <h3 className="text-lg font-bold">Weekly Coach Feedback</h3>

  <p className="mt-2 text-sm text-slate-400">
    Share your feedback about this week's overall progress.
  </p>

  <textarea
    value={weeklyComment}
    onChange={(e) => setWeeklyComment(e.target.value)}
    placeholder="Write your weekly feedback..."
    rows={4}
    className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
  />

  {weeklyFeedbackMessage && (
    <p className="mt-3 text-sm text-blue-400">
      {weeklyFeedbackMessage}
    </p>
  )}

  <button
    type="button"
    onClick={submitWeeklyFeedback}
    disabled={savingWeeklyFeedback}
    className="mt-4 rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
  >
    {savingWeeklyFeedback ? "Submitting..." : "Submit Weekly Feedback"}
  </button>
</section>
            {/* Workout History */}
            <section className="mb-10">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">Workout History</h2>

                <span className="rounded-full bg-blue-600/10 px-3 py-1 text-sm text-blue-400">
                  {workouts.length} workouts
                </span>
              </div>

              {workouts.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
                  <Activity size={42} className="mx-auto text-slate-500" />

                  <h3 className="mt-4 text-lg font-semibold">
                    No workouts yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    This student hasn't logged any workouts.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {workouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-6"
                    >
                      <h3 className="mb-4 text-lg font-semibold capitalize">
                        {workout.category}
                      </h3>

                      <div className="space-y-3 text-sm text-slate-400">
                        <p className="flex items-center gap-2">
                          <Calendar size={16} />
                          {formatDate(workout.workoutDate)}
                        </p>

                        <p className="flex items-center gap-2">
                          <Clock size={16} />
                          {workout.durationMinutes} minutes
                        </p>

                        {workout.distanceKm != null && (
                          <p className="flex items-center gap-2">
                            <MapPin size={16} />
                            {workout.distanceKm} km
                          </p>
                        )}

                        <p>Feeling: {workout.feeling}</p>
                      </div>

                      {workout.details && (
                        <p className="mt-4 border-t border-slate-800 pt-4 text-sm text-slate-400">
                          {workout.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Nutrition Summary */}
            <section className="mb-10">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">Nutrition Overview</h2>

                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-400">
                  {meals.length} meals
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <Flame className="mb-3 text-orange-400" />
                  <p className="text-sm text-slate-400">Calories</p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {nutritionTotals.calories.toFixed(1)}
                  </h3>
                  <p className="text-xs text-slate-500">kcal</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <Beef className="mb-3 text-blue-400" />
                  <p className="text-sm text-slate-400">Protein</p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {nutritionTotals.protein.toFixed(2)}g
                  </h3>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <Wheat className="mb-3 text-yellow-400" />
                  <p className="text-sm text-slate-400">Carbs</p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {nutritionTotals.carbs.toFixed(2)}g
                  </h3>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <Droplets className="mb-3 text-purple-400" />
                  <p className="text-sm text-slate-400">Fat</p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {nutritionTotals.fat.toFixed(2)}g
                  </h3>
                </div>

              </div>
            </section>

            {/* Meal History */}
            <section>
              <h2 className="mb-5 text-xl font-bold">Meal History</h2>

              {meals.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
                  <Utensils size={40} className="mx-auto text-slate-500" />

                  <h3 className="mt-4 text-lg font-semibold">
                    No meals recorded
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    This student hasn't logged any meals.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {meals.map((meal) => (
                    <div
                      key={meal.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-6"
                    >
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold capitalize">
                            {meal.mealType}
                          </h3>

                          <p className="mt-1 text-sm text-slate-400">
                            {formatDate(meal.mealTime)}
                          </p>
                        </div>

                        <span className="rounded-full bg-orange-500/10 px-3 py-2 text-sm text-orange-400">
                          {Number(meal.nutrition?.totalCalories || 0).toFixed(1)} kcal
                        </span>
                      </div>

                      {/* Food Items */}
                      <div className="space-y-3">
                        {meal.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between border-b border-slate-800 pb-3 text-sm"
                          >
                            <div>
                              <p className="font-medium">
                                {item.foodName}
                              </p>

                              <p className="text-xs text-slate-400">
                                {Number(item.quantityGrams)}g
                              </p>
                            </div>

                            <p className="text-slate-300">
                              {Number(item.calories).toFixed(1)} kcal
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Meal Nutrition */}
                      <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-slate-500">Protein</p>
                          <p className="mt-1 font-semibold">
                            {Number(meal.nutrition?.protein || 0).toFixed(2)}g
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-500">Carbs</p>
                          <p className="mt-1 font-semibold">
                            {Number(meal.nutrition?.carbs || 0).toFixed(2)}g
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-500">Fat</p>
                          <p className="mt-1 font-semibold">
                            {Number(meal.nutrition?.fat || 0).toFixed(2)}g
                          </p>
                        </div>
                      </div>

                      {meal.comments && (
                        <p className="mt-5 border-t border-slate-800 pt-4 text-sm text-slate-400">
                          Comments: {meal.comments}
                        </p>
                      )}

                      <div className="mt-5 border-t border-slate-800 pt-5">
                        <h4 className="mb-3 font-semibold text-white">
                          Coach Feedback
                        </h4>

                        <textarea
                          value={mealComments[meal.id] || ""}
                          onChange={(e) =>
                            setMealComments((prev) => ({
                              ...prev,
                              [meal.id]: e.target.value,
                            }))
                          }
                          placeholder="Write your feedback about this meal..."
                          rows={3}
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white outline-none focus:border-blue-500"
                        />

                        {feedbackMessages[meal.id] && (
                          <p className="mt-2 text-sm text-blue-400">
                            {feedbackMessages[meal.id]}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => submitMealFeedback(meal.id)}
                          disabled={savingFeedback[meal.id]}
                          className="mt-3 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                        >
                          {savingFeedback[meal.id] ? "Submitting..." : "Submit Feedback"}
                        </button>
                      </div>


                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

      </main>
    </div>
  );
}

export default StudentProfile;
