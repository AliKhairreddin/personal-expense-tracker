import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest } from "../utils/api";

const SharedExpenseContext = createContext(null);

export function SharedExpenseProvider({ children }) {
  const [sharedExpenses, setSharedExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSharedExpenses();
  }, []);

  async function fetchSharedExpenses() {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/shared-expenses");
      setSharedExpenses(result.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function addSharedExpense(formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/shared-expenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });
      setSharedExpenses((current) => [result.data, ...current]);
      return result.data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function editSharedExpense(id, formData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(`/api/shared-expenses/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });
      setSharedExpenses((current) =>
        current.map((expense) => (
          expense.id === Number(id) ? result.data : expense
        ))
      );
      return result.data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function deleteSharedExpense(id) {
    setLoading(true);
    setError(null);

    try {
      await apiRequest(`/api/shared-expenses/${id}`, {
        method: "DELETE",
      });
      setSharedExpenses((current) =>
        current.filter((expense) => expense.id !== Number(id))
      );
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function addMember(expenseId, memberData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(
        `/api/shared-expenses/${expenseId}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(memberData),
        }
      );
      setSharedExpenses((current) =>
        current.map((expense) => (
          expense.id === Number(expenseId)
            ? { ...expense, members: [...expense.members, result.data] }
            : expense
        ))
      );
      return result.data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function editMember(expenseId, memberId, memberData) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest(
        `/api/shared-expenses/${expenseId}/members/${memberId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(memberData),
        }
      );
      setSharedExpenses((current) =>
        current.map((expense) => (
          expense.id === Number(expenseId)
            ? {
                ...expense,
                members: expense.members.map((member) => (
                  member.id === Number(memberId) ? result.data : member
                )),
              }
            : expense
        ))
      );
      return result.data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function toggleMemberPaid(expenseId, memberId) {
    const expense = sharedExpenses.find(
      (item) => item.id === Number(expenseId)
    );
    const member = expense?.members.find(
      (item) => item.id === Number(memberId)
    );

    if (!member) {
      setError("Shared-expense member not found.");
      return false;
    }

    const updatedMember = await editMember(expenseId, memberId, {
      name: member.name,
      share: member.share,
      paid: !member.paid,
    });

    return Boolean(updatedMember);
  }

  async function removeMember(expenseId, memberId) {
    setLoading(true);
    setError(null);

    try {
      await apiRequest(
        `/api/shared-expenses/${expenseId}/members/${memberId}`,
        {
          method: "DELETE",
        }
      );
      setSharedExpenses((current) =>
        current.map((expense) => (
          expense.id === Number(expenseId)
            ? {
                ...expense,
                members: expense.members.filter(
                  (member) => member.id !== Number(memberId)
                ),
              }
            : expense
        ))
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
    <SharedExpenseContext.Provider
      value={{
        sharedExpenses,
        loading,
        error,
        fetchSharedExpenses,
        addSharedExpense,
        editSharedExpense,
        deleteSharedExpense,
        addMember,
        editMember,
        toggleMemberPaid,
        removeMember,
      }}
    >
      {children}
    </SharedExpenseContext.Provider>
  );
}

export function useSharedExpenses() {
  const context = useContext(SharedExpenseContext);

  if (!context) {
    throw new Error(
      "useSharedExpenses must be used inside <SharedExpenseProvider>"
    );
  }

  return context;
}
