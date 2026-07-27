import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest } from "../utils/api";

const BudgetContext = createContext(null);

export function BudgetProvider({ children }) {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchBudgets();
  }, []);

  async function fetchBudgets() {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/budgets");
      const loadedBudgets = (result.data || []).map(normalizeBudget);
      setBudgets(loadedBudgets);
      return loadedBudgets;
    } catch (requestError) {
      setError(requestError.message);
      return [];
    } finally {
      setLoading(false);
    }
  }

  async function addBudget(formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(formData)),
      });
      const createdBudget = normalizeBudget(result.data);
      setBudgets((current) => [createdBudget, ...current]);
      return createdBudget;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function editBudget(id, formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(`/api/budgets/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(formData)),
      });
      const updatedBudget = normalizeBudget(result.data);
      setBudgets((current) =>
        current.map((budget) => (
          budget.id === Number(id) ? updatedBudget : budget
        ))
      );
      return updatedBudget;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function deleteBudget(id) {
    setLoading(true);
    setError(null);

    try {
      await apiRequest(`/api/budgets/${id}`, {
        method: "DELETE",
      });
      setBudgets((current) =>
        current.filter((budget) => budget.id !== Number(id))
      );
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  return (
    <BudgetContext.Provider
      value={{
        budgets,
        loading,
        error,
        fetchBudgets,
        addBudget,
        editBudget,
        deleteBudget,
      }}
    >
      {children}
    </BudgetContext.Provider>
  );
}

export function useBudgets() {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error("useBudgets must be used inside <BudgetProvider>");
  return ctx;
}

function normalizeBudget(budget) {
  return {
    ...budget,
    id: Number(budget.id),
    categoryId: budget.categoryId === null
      ? null
      : Number(budget.categoryId),
    limit: Number(budget.limit),
    spent: Number(budget.spent),
    remaining: Number(budget.remaining),
    percentUsed: Number(budget.percentUsed),
  };
}

function toPayload(formData) {
  return {
    categoryId: formData.categoryId === ""
      ? null
      : Number(formData.categoryId),
    limit: Number(formData.limit),
    startDate: formData.startDate,
    endDate: formData.endDate,
  };
}
