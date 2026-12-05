
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { Link } from "react-router-dom";

function StudentDashboard() {
  const { user, logout } = useAuth();

  const [meals, setMeals] = useState([]);
  const [feedback, setFeedback] = useState({});
  const [workouts, setWorkouts] = useState([]);
  const [dailySummary, setDailySummary] = useState(null);
  const [weeklySummary, setWeeklySummary] = useState(null);
  const [dailyFeedback, setDailyFeedback] = useState([]);
  const [weeklyFeedback, setWeeklyFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [
          mealResponse,
          workoutResponse,
          summaryResponse,
          weeklyResponse,
        ] = await Promise.all([
          api.get("/meals"),
          api.get("/workouts"),
          api.get("/summaries/daily"),
          api.get("/summaries/weekly"),
        ]);

        const mealList = mealResponse.data.meals || [];
        const workoutList = workoutResponse.data.workouts || [];

        setMeals(mealList);
        setWorkouts(workoutList);
        setDailySummary(summaryResponse.data);
        setWeeklySummary(weeklyResponse.data);

        // Fetch feedback for each meal
        const feedbackResults = await Promise.all(
          mealList.map(async (meal) => {
            try {
              const response = await api.get(
                `/meals/${meal.id}/feedback`
              );

              return {
                mealId: meal.id,
                feedback: response.data.feedback || [],
              };
            } catch (err) {
              console.error("Feedback fetch error:", err);

              return {
                mealId: meal.id,
                feedback: [],
              };
            }
          })
        );

        const feedbackMap = {};

        feedbackResults.forEach((item) => {
          feedbackMap[item.mealId] = item.feedback;
        });

        setFeedback(feedbackMap);
      } catch (err) {
        console.error("Dashboard error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Fetch Daily and Weekly Coach Feedback
  useEffect(() => {
    const fetchSummaryFeedback = async () => {
      try {
        const [dailyResponse, weeklyResponse] = await Promise.all([
          api.get("/summaries/feedback", {
            params: {
              targetType: "daily",
              date: dailySummary.date,
            },
          }),

          api.get("/summaries/feedback", {
            params: {
              targetType: "weekly",
              weekStart: weeklySummary.week.start,
            },
          }),
        ]);

        setDailyFeedback(dailyResponse.data.feedback || []);
        setWeeklyFeedback(weeklyResponse.data.feedback || []);
      } catch (error) {
        console.error("Error fetching summary feedback:", error);
      }
    };

    if (dailySummary?.date && weeklySummary?.week?.start) {
      fetchSummaryFeedback();
    }
  }, [dailySummary?.date, weeklySummary?.week?.start]);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 p-8 text-white">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">FitCoach</h1>

        <button
          onClick={logout}
          className="rounded-lg bg-red-600 px-4 py-2 hover:bg-red-500"
        >
          Logout
        </button>
      </header>

      <main className="mx-auto mt-12 max-w-5xl">
        <h2 className="text-2xl font-semibold">
          Welcome, {user?.name}
        </h2>

        <p className="mt-2 text-slate-400">
          Track your workouts, meals, and fitness progress.
        </p>

        <div className="mt-6">
          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              to="/log-workout"
              className="inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500"
            >
              + Log Workout
            </Link>

            <Link
              to="/log-meal"
              className="inline-block rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
            >
              + Log Meal
            </Link>
          </div>
        </div>

        {loading && (
          <p className="mt-8 text-slate-400">
            Loading your dashboard...
          </p>
        )}

        {error && (
          <p className="mt-8 text-red-400">{error}</p>
        )}

        {!loading && !error && (
          <>
            {/* DAILY SUMMARY */}
            {dailySummary && (
              <section className="mt-10">
                <h3 className="text-xl font-bold">
                  Today's Summary
                </h3>

                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Workouts
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {dailySummary.workouts.totalWorkouts}
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Duration
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {dailySummary.workouts.totalDurationMinutes} min
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Distance
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {dailySummary.workouts.totalDistanceKm} km
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Calories
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {dailySummary.nutrition.totalCalories} kcal
                    </h4>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h4 className="text-lg font-semibold">
                    Nutrition Breakdown
                  </h4>

                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-slate-400">
                        Protein
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {dailySummary.nutrition.totalProtein} g
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-400">
                        Carbs
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {dailySummary.nutrition.totalCarbs} g
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-400">
                        Fat
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {dailySummary.nutrition.totalFat} g
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* WEEKLY SUMMARY */}
            {weeklySummary && (
              <section className="mt-12">
                <h3 className="text-xl font-bold">
                  This Week's Summary
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  {weeklySummary.week.start} to {weeklySummary.week.end}
                </p>

                {/* Weekly totals */}
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Workouts
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {weeklySummary.workouts.totalWorkouts}
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Duration
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {weeklySummary.workouts.totalDurationMinutes} min
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Distance
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {weeklySummary.workouts.totalDistanceKm} km
                    </h4>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                      Calories
                    </p>
                    <h4 className="mt-2 text-2xl font-bold">
                      {weeklySummary.nutrition.totalCalories} kcal
                    </h4>
                  </div>
                </div>

                {/* Weekly nutrition */}
                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h4 className="text-lg font-semibold">
                    Weekly Nutrition
                  </h4>

                  <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div>
                      <p className="text-sm text-slate-400">
                        Protein
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {weeklySummary.nutrition.totalProtein} g
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-400">
                        Carbs
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {weeklySummary.nutrition.totalCarbs} g
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-400">
                        Fat
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {weeklySummary.nutrition.totalFat} g
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-400">
                        Average Calories / Day
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {weeklySummary.nutrition.averageCaloriesPerDay} kcal
                      </p>
                    </div>
                  </div>
                </div>

                {/* Daily breakdown */}
                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h4 className="text-lg font-semibold">
                    Daily Breakdown
                  </h4>

                  <div className="mt-4 space-y-4">
                    {weeklySummary.dailyBreakdown.map((day) => (
                      <div
                        key={day.date}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3 last:border-0"
                      >
                        <div>
                          <p className="font-semibold">
                            {day.date}
                          </p>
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
              </section>
            )}

            {/* DAILY COACH FEEDBACK */}
            <section className="mb-8 mt-10 rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-bold text-white">
                Daily Coach Feedback
              </h2>

              {dailyFeedback.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {dailyFeedback.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-slate-800 p-4"
                    >
                      <p className="text-slate-200">
                        {item.comment}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  No daily feedback from your coach yet.
                </p>
              )}
            </section>

            {/* WEEKLY COACH FEEDBACK */}
            <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-bold text-white">
                Weekly Coach Feedback
              </h2>

              {weeklyFeedback.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {weeklyFeedback.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-slate-800 p-4"
                    >
                      <p className="text-slate-200">
                        {item.comment}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  No weekly feedback from your coach yet.
                </p>
              )}
            </section>

            {/* WORKOUTS SECTION */}
            <section className="mt-10">
              <h3 className="text-xl font-bold">My Workouts</h3>

              {workouts.length === 0 ? (
                <p className="mt-5 text-slate-400">
                  You haven't logged any workouts yet.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {workouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h4 className="text-lg font-semibold capitalize">
                          {workout.category}
                        </h4>

                        <span className="text-sm text-slate-400">
                          {formatDate(workout.workoutDate)}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <div>
                          <p className="text-sm text-slate-500">
                            Duration
                          </p>
                          <p className="mt-1 font-semibold">
                            {workout.durationMinutes} min
                          </p>
                        </div>

                        {workout.distanceKm != null && (
                          <div>
                            <p className="text-sm text-slate-500">
                              Distance
                            </p>
                            <p className="mt-1 font-semibold">
                              {workout.distanceKm} km
                            </p>
                          </div>
                        )}

                        {workout.pace != null && (
                          <div>
                            <p className="text-sm text-slate-500">
                              Pace
                            </p>
                            <p className="mt-1 font-semibold">
                              {workout.pace}
                            </p>
                          </div>
                        )}
                      </div>

                      {workout.feeling && (
                        <p className="mt-4 text-sm text-slate-300">
                          Feeling after workout:{" "}
                          <span className="capitalize text-blue-400">
                            {workout.feeling}
                          </span>
                        </p>
                      )}

                      {workout.details && (
                        <p className="mt-3 text-sm text-slate-400">
                          Details: {workout.details}
                        </p>
                      )}

                      {workout.comments && (
                        <p className="mt-2 text-sm text-slate-400">
                          Comments: {workout.comments}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* MEALS SECTION */}
            <section className="mt-12">
              <h3 className="text-xl font-bold">My Meals</h3>

              {meals.length === 0 ? (
                <p className="mt-5 text-slate-400">
                  You haven't logged any meals yet.
                </p>
              ) : (
                <div className="mt-5 space-y-6">
                  {meals.map((meal) => (
                    <div
                      key={meal.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h4 className="text-lg font-semibold capitalize">
                          {meal.mealType}
                        </h4>

                        <span className="text-sm text-slate-400">
                          {formatDate(meal.mealTime)}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2">
                        {meal.items?.map((item, index) => (
                          <div
                            key={item.id || index}
                            className="flex justify-between gap-4 text-sm"
                          >
                            <span className="text-slate-300">
                              {item.foodName} ({item.quantityGrams}g)
                            </span>

                            <span className="text-slate-400">
                              {item.calories} kcal
                            </span>
                          </div>
                        ))}
                      </div>

                      {meal.manualCalories != null && (
                        <p className="mt-3 text-sm text-slate-400">
                          Manually entered calories:{" "}
                          {meal.manualCalories} kcal
                        </p>
                      )}

                      {meal.comments && (
                        <p className="mt-3 text-sm text-slate-400">
                          Your comments: {meal.comments}
                        </p>
                      )}

                      {/* COACH FEEDBACK */}
                      <div className="mt-6 border-t border-slate-700 pt-5">
                        <h5 className="font-semibold text-blue-400">
                          Coach Feedback
                        </h5>

                        {feedback[meal.id]?.length > 0 ? (
                          <div className="mt-3 space-y-3">
                            {feedback[meal.id].map((item) => (
                              <div
                                key={item.id}
                                className="rounded-lg bg-slate-800 p-4"
                              >
                                <p className="text-sm leading-6 text-slate-200">
                                  {item.comment}
                                </p>

                                <p className="mt-2 text-xs text-slate-500">
                                  {formatDate(item.updatedAt)}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-sm text-slate-500">
                            No feedback from your coach yet.
                          </p>
                        )}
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

export default StudentDashboard;
