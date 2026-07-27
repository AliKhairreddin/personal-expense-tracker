import { useEffect, useMemo, useState } from "react";
import { useBudgets } from "../context/BudgetContext";
import { useCategories } from "../context/CategoryContext";
import { formatCurrency } from "../utils/dashboard";
import "../budgets.css";

const EMPTY_FORM = {
  categoryId: "",
  limit: "",
  startDate: "",
  endDate: "",
};

function BudgetsPage() {
  const {
    budgets,
    loading,
    error,
    fetchBudgets,
    addBudget,
    editBudget,
    deleteBudget,
  } = useBudgets();
  const { categories } = useCategories();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    fetchBudgets();
  }, []);

  const expenseCategories = useMemo(
    () => categories.filter((category) => category.type === "expense"),
    [categories]
  );

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setFormError("");
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!formData.limit || !formData.startDate || !formData.endDate) {
      setFormError("Limit, start date, and end date are required.");
      return;
    }

    if (Number(formData.limit) <= 0) {
      setFormError("Budget limit must be greater than zero.");
      return;
    }

    if (formData.startDate > formData.endDate) {
      setFormError("The end date cannot be before the start date.");
      return;
    }

    const saved = editingId === null
      ? await addBudget(formData)
      : await editBudget(editingId, formData);

    if (saved) {
      setFormData(EMPTY_FORM);
      setEditingId(null);
      setSuccessMessage(
        editingId === null
          ? "Budget created successfully."
          : "Budget updated successfully."
      );
    }
  }

  function startEditing(budget) {
    setEditingId(budget.id);
    setFormData({
      categoryId: budget.categoryId === null
        ? ""
        : String(budget.categoryId),
      limit: String(budget.limit),
      startDate: budget.startDate,
      endDate: budget.endDate,
    });
    setFormError("");
    setSuccessMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError("");
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this budget?")) {
      return;
    }

    if (await deleteBudget(id)) {
      if (editingId === id) {
        cancelEditing();
      }
      setSuccessMessage("Budget deleted successfully.");
    }
  }

  return (
    <section className="budgets-page">
      <p className="eyebrow">Spending plan</p>
      <h1>Budgets</h1>
      <p>Set overall or category limits and compare them with actual spending.</p>

      <form className="budget-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="budget-category">Category</label>
          <select
            id="budget-category"
            name="categoryId"
            value={formData.categoryId}
            onChange={handleChange}
          >
            <option value="">All expenses</option>
            {expenseCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="budget-limit">Limit</label>
          <input
            id="budget-limit"
            name="limit"
            type="number"
            min="0.01"
            step="0.01"
            value={formData.limit}
            onChange={handleChange}
            placeholder="0.00"
          />
        </div>

        <div>
          <label htmlFor="budget-start">Start date</label>
          <input
            id="budget-start"
            name="startDate"
            type="date"
            value={formData.startDate}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="budget-end">End date</label>
          <input
            id="budget-end"
            name="endDate"
            type="date"
            value={formData.endDate}
            onChange={handleChange}
          />
        </div>

        <div className="budget-form__actions">
          <button type="submit" disabled={loading}>
            {loading
              ? "Saving…"
              : editingId === null
                ? "Add Budget"
                : "Update Budget"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={cancelEditing} disabled={loading}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {formError && <p className="error-message" role="alert">{formError}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {successMessage && (
        <p className="success-message" role="status">{successMessage}</p>
      )}

      <div className="budget-list-card">
        <div className="budget-list-card__header">
          <h2>Your budgets</h2>
          <span>{budgets.length} saved</span>
        </div>

        {loading && budgets.length === 0 ? (
          <p className="budget-empty">Loading budgets…</p>
        ) : budgets.length === 0 ? (
          <p className="budget-empty">No budgets have been created yet.</p>
        ) : (
          <div className="budget-cards">
            {budgets.map((budget) => {
              const progress = Math.min(Math.max(budget.percentUsed, 0), 100);
              const overBudget = budget.remaining < 0;

              return (
                <article className="budget-card" key={budget.id}>
                  <div className="budget-card__header">
                    <div>
                      <strong>{budget.categoryName || "All expenses"}</strong>
                      <span>{budget.startDate} to {budget.endDate}</span>
                    </div>
                    <span className={overBudget ? "status status--danger" : "status"}>
                      {overBudget ? "Over budget" : "On track"}
                    </span>
                  </div>

                  <div className="budget-card__amounts">
                    <div><span>Spent</span><strong>{formatCurrency(budget.spent)}</strong></div>
                    <div><span>Limit</span><strong>{formatCurrency(budget.limit)}</strong></div>
                    <div>
                      <span>{overBudget ? "Over by" : "Remaining"}</span>
                      <strong>{formatCurrency(Math.abs(budget.remaining))}</strong>
                    </div>
                  </div>

                  <div
                    className="budget-card__progress"
                    aria-label={`${budget.percentUsed.toFixed(1)}% used`}
                  >
                    <span
                      className={overBudget ? "budget-card__progress--danger" : ""}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="budget-card__footer">
                    <span>{budget.percentUsed.toFixed(1)}% used</span>
                    <div>
                      <button type="button" onClick={() => startEditing(budget)} disabled={loading}>
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(budget.id)} disabled={loading}>
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default BudgetsPage;
