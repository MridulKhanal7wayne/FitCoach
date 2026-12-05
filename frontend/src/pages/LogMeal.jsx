
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function LogMeal() {
  const navigate = useNavigate();

  const [foods, setFoods] = useState([]);
  const [items, setItems] = useState([
    { foodId: "", quantityGrams: "" },
  ]);

  const [formData, setFormData] = useState({
    mealType: "breakfast",
    mealTime: new Date().toISOString().slice(0, 16),
    calorieMode: "database",
    manualCalories: "",
    comments: "",
  });

  const [loadingFoods, setLoadingFoods] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch food database
  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const response = await api.get("/foods");
        setFoods(response.data.foods || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Could not load foods."
        );
      } finally {
        setLoadingFoods(false);
      }
    };

    fetchFoods();
  }, []);

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addFoodItem = () => {
    setItems((prev) => [
      ...prev,
      { foodId: "", quantityGrams: "" },
    ]);
  };

  const removeFoodItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculate nutrition preview
  const nutrition = useMemo(() => {
    return items.reduce(
      (total, item) => {
        const food = foods.find((f) => f.id === item.foodId);
        const quantity = Number(item.quantityGrams) || 0;
        const multiplier = quantity / 100;

        if (food) {
          total.calories += Number(food.caloriesPer100g) * multiplier;
          total.protein += Number(food.proteinPer100g) * multiplier;
          total.carbs += Number(food.carbsPer100g) * multiplier;
          total.fat += Number(food.fatPer100g) * multiplier;
        }

        return total;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [items, foods]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      formData.calorieMode === "manual" &&
      items.some((item) => item.foodId || item.quantityGrams)
    ) {
      setError("Remove food items when using manual calorie mode.");
      return;
    }

    if (
      formData.calorieMode !== "manual" &&
      items.some((item) => !item.foodId || !item.quantityGrams)
    ) {
      setError("Select a food and enter its quantity.");
      return;
    }

    if (
      formData.calorieMode !== "manual" &&
      items.some((item) => Number(item.quantityGrams) <= 0)
    ) {
      setError("Food quantities must be greater than zero.");
      return;
    }

    if (
      (formData.calorieMode === "manual" ||
        formData.calorieMode === "mixed") &&
      (!Number.isInteger(Number(formData.manualCalories)) ||
        Number(formData.manualCalories) < 0 ||
        formData.manualCalories === "")
    ) {
      setError("Enter valid manual calories.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        mealType: formData.mealType,
        mealTime: new Date(formData.mealTime).toISOString(),
        calorieMode: formData.calorieMode,
        comments: formData.comments,
        items:
          formData.calorieMode === "manual"
            ? []
            : items.map((item) => ({
                foodId: item.foodId,
                quantityGrams: Number(item.quantityGrams),
              })),
      };

      if (formData.calorieMode !== "database") {
        payload.manualCalories = Number(formData.manualCalories);
      }

      await api.post("/meals", payload);

      setSuccess("Meal logged successfully!");

      setTimeout(() => {
        navigate("/student");
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not save meal."
      );
    } finally {
      setSaving(false);
    }
  };

  const showFoodItems = formData.calorieMode !== "manual";

  const totalCalories =
    nutrition.calories +
    (formData.calorieMode === "manual" ||
    formData.calorieMode === "mixed"
      ? Number(formData.manualCalories) || 0
      : 0);

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white sm:p-8">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => navigate("/student")}
          className="mb-6 text-sm text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">Log Meal</h1>

        <p className="mt-2 text-slate-400">
          Record your meals and track your nutrition.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >
          {/* Meal Type */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Meal Type
            </label>

            <select
              name="mealType"
              value={formData.mealType}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Meal Time */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Date & Time
            </label>

            <input
              type="datetime-local"
              name="mealTime"
              value={formData.mealTime}
              onChange={handleFormChange}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
            />
          </div>

          {/* Calorie Mode */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Nutrition Tracking Mode
            </label>

            <select
              name="calorieMode"
              value={formData.calorieMode}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
            >
              <option value="database">
                Database - Calculate from foods
              </option>
              <option value="manual">
                Manual - Enter calories yourself
              </option>
              <option value="mixed">
                Mixed - Database + manual calories
              </option>
            </select>
          </div>

          {/* Food Items */}
          {showFoodItems && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Food Items
                </h3>

                <button
                  type="button"
                  onClick={addFoodItem}
                  className="rounded-lg bg-blue-600 px-3 py-2 text-sm hover:bg-blue-500"
                >
                  + Add Food
                </button>
              </div>

              {loadingFoods ? (
                <p className="text-slate-400">Loading foods...</p>
              ) : foods.length === 0 ? (
                <p className="text-amber-400">
                  No foods are available in the database.
                </p>
              ) : (
                items.map((item, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-lg border border-slate-700 p-4 sm:grid-cols-[1fr_140px_auto]"
                  >
                    <select
                      value={item.foodId}
                      onChange={(e) =>
                        handleItemChange(index, "foodId", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
                      required
                    >
                      <option value="">Select Food</option>

                      {foods
                        .filter(
                          (food) =>
                            !items.some(
                              (other, otherIndex) =>
                                otherIndex !== index &&
                                other.foodId === food.id
                            )
                        )
                        .map((food) => (
                          <option key={food.id} value={food.id}>
                            {food.name}
                          </option>
                        ))}
                    </select>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Grams"
                      value={item.quantityGrams}
                      onChange={(e) =>
                        handleItemChange(
                          index,
                          "quantityGrams",
                          e.target.value
                        )
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => removeFoodItem(index)}
                      className="rounded-lg bg-red-600 px-3 py-2 hover:bg-red-500"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Manual Calories */}
          {(formData.calorieMode === "manual" ||
            formData.calorieMode === "mixed") && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                Manual Calories (kcal)
              </label>

              <input
                type="number"
                name="manualCalories"
                min="0"
                step="1"
                value={formData.manualCalories}
                onChange={handleFormChange}
                required
                placeholder="e.g. 300"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
              />
            </div>
          )}

          {/* Nutrition Preview */}
          <div className="rounded-xl border border-blue-900 bg-slate-800 p-5">
            <h3 className="mb-4 text-lg font-semibold text-blue-400">
              Nutrition Preview
            </h3>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-sm text-slate-400">Calories</p>
                <p className="text-xl font-bold">
                  {totalCalories.toFixed(1)} kcal
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">Protein</p>
                <p className="text-xl font-bold">
                  {nutrition.protein.toFixed(1)} g
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">Carbs</p>
                <p className="text-xl font-bold">
                  {nutrition.carbs.toFixed(1)} g
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">Fat</p>
                <p className="text-xl font-bold">
                  {nutrition.fat.toFixed(1)} g
                </p>
              </div>
            </div>
          </div>

          {/* Comments */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Comments
            </label>

            <textarea
              name="comments"
              value={formData.comments}
              onChange={handleFormChange}
              rows={3}
              placeholder="Any additional notes about your meal?"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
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
            disabled={saving || loadingFoods}
            className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? "Saving Meal..." : "Save Meal"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LogMeal;
