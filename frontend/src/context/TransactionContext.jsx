import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiRequest } from "../utils/api";

const TransactionContext = createContext(null);

const EMPTY_FILTERS = {
  type: "all",
  categoryId: "all",
  dateFrom: "",
  dateTo: "",
  search: "",
};

function normalizeTransaction(transaction) {
  return {
    id: Number(
      transaction.id ??
      transaction.transaction_id
    ),
    categoryId: Number(
      transaction.categoryId ??
      transaction.category_id
    ),
    amount: Number(transaction.amount),
    type:
      transaction.type ??
      transaction.transaction_type,
    description: transaction.description ?? "",
    date:
      transaction.date ??
      transaction.transaction_date?.slice(0, 10) ??
      "",
  };
}

export function TransactionProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  async function fetchTransactions() {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/transactions");

      const loadedTransactions = (result.data || []).map(
        normalizeTransaction
      );

      setTransactions(loadedTransactions);
      return loadedTransactions;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (
        filters.type !== "all" &&
        transaction.type !== filters.type
      ) {
        return false;
      }

      if (
        filters.categoryId !== "all" &&
        transaction.categoryId !==
          Number(filters.categoryId)
      ) {
        return false;
      }

      if (
        filters.dateFrom &&
        transaction.date < filters.dateFrom
      ) {
        return false;
      }

      if (
        filters.dateTo &&
        transaction.date > filters.dateTo
      ) {
        return false;
      }

      if (filters.search) {
        const searchText = filters.search.toLowerCase();

        if (
          !transaction.description
            .toLowerCase()
            .includes(searchText)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [transactions, filters]);

  const summary = useMemo(() => {
    const totalIncome = transactions
      .filter(
        (transaction) =>
          transaction.type === "income"
      )
      .reduce(
        (total, transaction) =>
          total + transaction.amount,
        0
      );

    const totalExpense = transactions
      .filter(
        (transaction) =>
          transaction.type === "expense"
      )
      .reduce(
        (total, transaction) =>
          total + transaction.amount,
        0
      );

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    };
  }, [transactions]);

  async function addTransaction(formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(
        "/api/transactions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            categoryId: Number(formData.categoryId),
            amount: Number(formData.amount),
            type: formData.type,
            description: formData.description,
            date: formData.date,
          }),
        }
      );

      const createdTransaction =
        normalizeTransaction(result.data);

      setTransactions((previousTransactions) => [
        createdTransaction,
        ...previousTransactions,
      ]);

      return createdTransaction;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function editTransaction(id, formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(
        `/api/transactions/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            categoryId: Number(formData.categoryId),
            amount: Number(formData.amount),
            type: formData.type,
            description: formData.description,
            date: formData.date,
          }),
        }
      );

      const updatedTransaction =
        normalizeTransaction(result.data);

      setTransactions((previousTransactions) =>
        previousTransactions.map((transaction) =>
          transaction.id === Number(id)
            ? updatedTransaction
            : transaction
        )
      );

      return updatedTransaction;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function deleteTransaction(id) {
    setLoading(true);
    setError(null);

    try {
      await apiRequest(`/api/transactions/${id}`, {
        method: "DELETE",
      });

      setTransactions((previousTransactions) =>
        previousTransactions.filter(
          (transaction) =>
            transaction.id !== Number(id)
        )
      );

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  function updateFilter(key, value) {
    setFilters((previousFilters) => ({
      ...previousFilters,
      [key]: value,
    }));
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
  }

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        filteredTransactions,
        filters,
        summary,
        loading,
        error,
        fetchTransactions,
        addTransaction,
        editTransaction,
        deleteTransaction,
        updateFilter,
        clearFilters,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);

  if (!context) {
    throw new Error(
      "useTransactions must be used inside <TransactionProvider>"
    );
  }

  return context;
}