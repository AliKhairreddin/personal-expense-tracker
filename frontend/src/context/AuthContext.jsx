import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest } from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setInitializing(false);
      return;
    }

    apiRequest("/api/auth/me")
      .then((result) => {
        setUser(result.data.user);
      })
      .catch(() => {
        clearStoredSession();
      })
      .finally(() => {
        setInitializing(false);
      });
  }, []);

  async function login({ email, password }) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      saveSession(result.data);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function register({ name, email, password }) {
    setLoading(true);
    setError(null);

    try {
      const result = await apiRequest("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      saveSession(result.data);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    setLoading(true);

    try {
      await apiRequest("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } catch {
      // Local logout must still succeed if the token has expired.
    } finally {
      clearStoredSession();
      setUser(null);
      setError(null);
      setLoading(false);
    }
  }

  function saveSession(data) {
    localStorage.setItem("token", data.token);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        loading,
        error,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}

function clearStoredSession() {
  localStorage.removeItem("token");
}
