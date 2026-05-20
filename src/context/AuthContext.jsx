import { createContext, useContext, useCallback, useState, useEffect } from "react";
import { API_BASE_URL, apiUrl, readApiError, TOKEN_KEY, USER_KEY } from "../services/api";

const AuthContext = createContext(undefined);

const LEGACY_TOKEN_KEY = "hireflow_auth_token";
const LEGACY_USER_KEY = "hireflow_user";
const LOCAL_USERS_KEY = "hireflow_local_users";

const roleForSignupType = (userType) => {
  if (userType === "recruiter") return "employer";
  if (userType === "admin") return "admin";
  return "job_seeker";
};

const persistSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
};

const readLocalUsers = () => {
  try {
    const stored = localStorage.getItem(LOCAL_USERS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalUsers = (users) => {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage errors; auth API remains the source of truth when available.
  }
};

const createLocalToken = (user) => {
  return `local-token-${user.id}-${Date.now()}`;
};

const isSameOriginApiBase = () => {
  if (!API_BASE_URL || typeof window === "undefined") return false;

  try {
    return new URL(API_BASE_URL, window.location.origin).origin === window.location.origin;
  } catch {
    return false;
  }
};

const hasBackendAuth = () => {
  if (!API_BASE_URL) return import.meta.env.DEV;

  // A Vercel static deployment does not provide the Flask /api routes on the
  // same origin, so same-origin API config should use local browser auth.
  if (import.meta.env.PROD && isSameOriginApiBase()) return false;

  return true;
};

const shouldUseLocalAuth = (error) => {
  if (error instanceof SyntaxError || error instanceof TypeError) return true;

  const message = error instanceof Error ? error.message : String(error || "");
  const status = error?.status;

  if (/failed to fetch|networkerror|unexpected token|proxy error/i.test(message)) {
    return true;
  }

  if (status === 404 || status === 405 || status === 502 || status === 503 || status === 504) {
    return true;
  }

  return false;
};

const signupLocally = (email, password, fullName, userType) => {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readLocalUsers();

  if (users.some((localUser) => localUser.email === normalizedEmail)) {
    throw new Error("A local account with this email already exists.");
  }

  const user = {
    id: `local-user-${Date.now()}`,
    full_name: fullName.trim(),
    name: fullName.trim(),
    username: fullName.trim(),
    email: normalizedEmail,
    role: roleForSignupType(userType),
    created_at: new Date().toISOString(),
  };

  writeLocalUsers([...users, { ...user, password }]);

  const token = createLocalToken(user);
  persistSession(token, user);

  return {
    message: "Local account created",
    token,
    user,
  };
};

const loginLocally = (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  const userRecord = readLocalUsers().find((localUser) => {
    return localUser.email === normalizedEmail && localUser.password === password;
  });

  if (!userRecord) {
    throw new Error("No matching local account was found.");
  }

  const { password: _password, ...user } = userRecord;
  const token = createLocalToken(user);

  persistSession(token, user);

  return {
    message: "Local login successful",
    token,
    user,
  };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const stored =
      localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);

    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(LEGACY_USER_KEY);
        localStorage.removeItem(LEGACY_TOKEN_KEY);
      }
    }
  }, []);

  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!hasBackendAuth()) {
        const data = loginLocally(email, password);
        setUser(data.user);
        return data;
      }

      const response = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const loginError = new Error(await readApiError(response, "Login failed"));
        loginError.status = response.status;
        throw loginError;
      }

      const data = await response.json();

      persistSession(data.token, data.user);
      setUser(data.user);

      return data;
    } catch (err) {
      let handledError = err;

      try {
        if (shouldUseLocalAuth(err)) {
          const data = loginLocally(email, password);
          setUser(data.user);
          return data;
        }
      } catch (localError) {
        handledError = localError;
      }

      const message =
        handledError instanceof Error ? handledError.message : "Login failed. Please try again.";

      setError(message);
      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signup = useCallback(async (email, password, fullName, userType) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!hasBackendAuth()) {
        const data = signupLocally(email, password, fullName, userType);
        setUser(data.user);
        return data;
      }

      const response = await fetch(apiUrl("/api/auth/register"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: fullName,
          email,
          password,
          role: roleForSignupType(userType),
        }),
      });

      if (!response.ok) {
        const signupError = new Error(await readApiError(response, "Signup failed"));
        signupError.status = response.status;
        throw signupError;
      }

      const data = await response.json();

      persistSession(data.token, data.user);
      setUser(data.user);

      return data;
    } catch (err) {
      let handledError = err;

      try {
        if (shouldUseLocalAuth(err)) {
          const data = signupLocally(email, password, fullName, userType);
          setUser(data.user);
          return data;
        }
      } catch (localError) {
        handledError = localError;
      }

      const message =
        handledError instanceof Error ? handledError.message : "Signup failed. Please try again.";

      setError(message);
      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
    setUser(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    signup,
    logout,
    error,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
