import { useState } from "react";
import { useTransactions } from "../context/TransactionContext";
import { useCategories } from "../context/CategoryContext";
import { formatCurrency } from "../utils/dashboard";
import "../transactions.css";

const EMPTY_FORM = {
  type: "expense",
  categoryId: "",
  amount: "",
  description: "",
  date: "",
};

function TransactionsPage() {
  const {
    filteredTransactions,
    filters,
    loading,
    error,
    addTransaction,
    editTransaction,
    deleteTransaction,
    updateFilter,
    clearFilters,
  } = useTransactions();

  const { categories, getCategoryById } = useCategories();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
      ...(name === "type" ? { categoryId: "" } : {}),
    }));

    setFormError("");
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !formData.categoryId ||
      !formData.amount ||
      !formData.date
    ) {
      setFormError(
        "Category, amount, and date are required."
      );
      return;
    }

    if (Number(formData.amount) <= 0) {
      setFormError("Amount must be greater than zero.");
      return;
    }

    const transactionData = {
      ...formData,
      categoryId: Number(formData.categoryId),
      amount: Number(formData.amount),
      description: formData.description.trim(),
    };

    let result;

    if (editingId !== null) {
      result = await editTransaction(
        editingId,
        transactionData
      );
    } else {
      result = await addTransaction(transactionData);
    }

    if (result) {
      setFormData(EMPTY_FORM);
      setEditingId(null);
      setFormError("");
      setSuccessMessage(
        editingId !== null
          ? "Transaction updated successfully."
          : "Transaction created successfully."
      );
    }
  }

  function startEditing(transaction) {
    setEditingId(transaction.id);

    setFormData({
      type: transaction.type,
      categoryId: String(transaction.categoryId),
      amount: String(transaction.amount),
      description: transaction.description,
      date: transaction.date,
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
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) {
      return;
    }

    const deleted = await deleteTransaction(id);

    if (deleted) {
      if (editingId === id) {
        cancelEditing();
      }

      setSuccessMessage(
        "Transaction deleted successfully."
      );
    }
  }

  return (
    <section className="transactions-page">
      <p className="eyebrow">Money activity</p>
      <h1>Transactions</h1>

      <p>
        Add, edit, delete, and filter your income and
        expenses.
      </p>

      <form className="transaction-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="transaction-type">
            Transaction type
          </label>

          <select
            id="transaction-type"
            name="type"
            value={formData.type}
            onChange={handleChange}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>

        <div>
          <label htmlFor="transaction-category">
            Category
          </label>

          <select
            id="transaction-category"
            name="categoryId"
            value={formData.categoryId}
            onChange={handleChange}
          >
            <option value="">Select a category</option>

            {categories
              .filter(
                (category) =>
                  category.type === formData.type
              )
              .map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="transaction-amount">
            Amount
          </label>

          <input
            id="transaction-amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
          />
        </div>

        <div>
          <label htmlFor="transaction-description">
            Description
          </label>

          <input
            id="transaction-description"
            name="description"
            type="text"
            value={formData.description}
            onChange={handleChange}
            placeholder="Example: Grocery run"
          />
        </div>

        <div>
          <label htmlFor="transaction-date">
            Date
          </label>

          <input
            id="transaction-date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading
            ? "Saving..."
            : editingId !== null
              ? "Update Transaction"
              : "Add Transaction"}
        </button>

        {editingId !== null && (
          <button
            type="button"
            onClick={cancelEditing}
            disabled={loading}
          >
            Cancel
          </button>
        )}
      </form>

      {formError && (
        <p className="error-message" role="alert">
          {formError}
        </p>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {successMessage && (
        <p className="success-message" role="status">
          {successMessage}
        </p>
      )}

      <div className="transaction-filters">
        <h2>Filter Transactions</h2>

        <select
          value={filters.type}
          onChange={(event) =>
            updateFilter("type", event.target.value)
          }
        >
          <option value="all">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>

        <select
          value={filters.categoryId}
          onChange={(event) =>
            updateFilter(
              "categoryId",
              event.target.value
            )
          }
        >
          <option value="all">All categories</option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={filters.dateFrom}
          onChange={(event) =>
            updateFilter("dateFrom", event.target.value)
          }
          aria-label="Filter from date"
        />

        <input
          type="date"
          value={filters.dateTo}
          onChange={(event) =>
            updateFilter("dateTo", event.target.value)
          }
          aria-label="Filter to date"
        />

        <input
          type="search"
          value={filters.search}
          onChange={(event) =>
            updateFilter("search", event.target.value)
          }
          placeholder="Search description"
        />

        <button type="button" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      <div className="transaction-table-card">
        <h2>Your Transactions</h2>

        {loading && filteredTransactions.length === 0 ? (
          <p>Loading transactions…</p>
        ) : filteredTransactions.length === 0 ? (
          <p>No matching transactions found.</p>
        ) : (
          <div className="transaction-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map(
                (transaction) => {
                  const category = getCategoryById(
                    transaction.categoryId
                  );

                  return (
                    <tr key={transaction.id}>
                      <td>{transaction.date}</td>

                      <td>
                        {transaction.description ||
                          "No description"}
                      </td>

                      <td>{category.name}</td>

                      <td>
                        {transaction.type === "income"
                          ? "Income"
                          : "Expense"}
                      </td>

                      <td
                        className={
                          transaction.type === "income"
                            ? "transaction-amount transaction-amount--income"
                            : "transaction-amount"
                        }
                      >
                        {transaction.type === "income" ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            startEditing(transaction)
                          }
                          disabled={loading}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(transaction.id)
                          }
                          disabled={loading}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default TransactionsPage;
