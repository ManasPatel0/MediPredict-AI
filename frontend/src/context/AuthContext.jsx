import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import api from "../services/api";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));
  const [sessionMessage, setSessionMessage] = useState("");

  const clearSession = useCallback((message = "") => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setLoading(false);
    if (message) {
      setSessionMessage(message);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem("token");
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const response = await api.get("/me");
      setUser(response.data);
      setToken(activeToken);
      return response.data;
    } catch (err) {
      if (err.response?.status === 401) {
        clearSession("Your session has expired. Please sign in again.");
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession("Your session expired or is invalid. Please log in again.");
    };

    const handleStorageChange = (event) => {
      if (event.key === "token") {
        setToken(event.newValue);
        if (!event.newValue) {
          setUser(null);
        }
      }
    };

    window.addEventListener("medipredict:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("medipredict:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [clearSession]);

  const loginWithToken = useCallback((newToken) => {
    localStorage.setItem("token", newToken);
    setSessionMessage("");
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    clearSession("");
  }, [clearSession]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage("");
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token),
      sessionMessage,
      loginWithToken,
      logout,
      refreshUser,
      clearSessionMessage,
    }),
    [
      token,
      user,
      loading,
      sessionMessage,
      loginWithToken,
      logout,
      refreshUser,
      clearSessionMessage,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
