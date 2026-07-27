import { createContext, useContext, useState } from "react";

// authentication
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // grab user from storage so a page refresh doesn't log them out
  const [user, setUser]       = useState(() => {
    const storedId = localStorage.getItem("userId");
    return storedId ? { id: Number(storedId) } : null;
  });   
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  
  async function login({ email, password }) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Invalid credentials.");
      }
      // saves the tokens for dashboard
      localStorage.setItem("token", json.data.token);
      localStorage.setItem("userId", json.data.userId);
      setUser({ id: json.data.userId, email });
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

async function register({ name, email, password }) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Pass name and email and password
        body: JSON.stringify({ name, email, password }), 
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Registration failed.");
      }
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    setUser(null);
    setError(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}