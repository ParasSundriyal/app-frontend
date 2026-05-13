import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  api,
  AuthResponse,
  loadSavedUser,
  saveAuthData,
  clearAuthData,
  refreshAuthProfile,
} from '../api/client';
import { clearLocationPingSchedule } from '../services/locationPing';
import {
  startLocationReporting,
  stopLocationReporting,
} from '../services/locationService';

type UserRole = 'user' | 'group' | 'admin';

export interface User {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  photo?: string;
  aadhar?: string;
  pilgrimId?: string;
  registrationCompleted?: boolean;
  homeState?: string;
  healthConditions?: string[];
  fitnessLevel?: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string, role?: UserRole) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role?: UserRole;
    aadhar?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  /** Reload user from GET /auth/me (pilgrim ID, registration flag). */
  syncProfile: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function savedToUser(saved: NonNullable<Awaited<ReturnType<typeof loadSavedUser>>>): User {
  return {
    id: saved.id || (saved as { _id?: string })._id,
    name: saved.name,
    email: saved.email,
    phone: saved.phone,
    role: saved.role,
    photo: saved.photo,
    aadhar: saved.aadhar,
    pilgrimId: saved.pilgrimId,
    registrationCompleted: saved.registrationCompleted,
    homeState: saved.homeState,
    healthConditions: saved.healthConditions,
    fitnessLevel: saved.fitnessLevel,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const saved = await loadSavedUser();
        if (!saved) {
          return;
        }
        if (saved.token) {
          try {
            await refreshAuthProfile();
            const fresh = await loadSavedUser();
            if (fresh) {
              setUser(savedToUser(fresh));
            }
          } catch {
            setUser(savedToUser(saved));
          }
        } else {
          setUser(savedToUser(saved));
        }
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  useEffect(() => {
    if (loading || !user?.id) {
      return;
    }

    let cancelled = false;
    (async () => {
      const ok = await startLocationReporting();
      if (!cancelled && !ok) {
        /* permission denied or no token — optional */
      }
    })();

    return () => {
      cancelled = true;
      stopLocationReporting();
    };
  }, [loading, user?.id]);

  const handleAuthSuccess = useCallback(
    async (response: AuthResponse) => {
      await saveAuthData(response);
      setUser({
        id: response.user._id || response.user.id,
        name: response.user.name,
        email: response.user.email,
        phone: response.user.phone,
        role: response.user.role,
        photo: response.user.photo,
        aadhar: response.user.aadhar,
        pilgrimId: response.user.pilgrimId,
        registrationCompleted: response.user.registrationCompleted,
        homeState: response.user.homeState,
        healthConditions: response.user.healthConditions,
        fitnessLevel: response.user.fitnessLevel,
      });
    },
    [],
  );

  const syncProfile = useCallback(async (): Promise<User | null> => {
    await refreshAuthProfile();
    const fresh = await loadSavedUser();
    if (fresh) {
      const u = savedToUser(fresh);
      setUser(u);
      return u;
    }
    return null;
  }, []);

  const login = useCallback(
    async (email: string, password: string, role?: UserRole) => {
      setLoading(true);
      try {
        const res = await api.auth.login(email, password, role);
        await handleAuthSuccess(res);
        void startLocationReporting(res.token);
      } finally {
        setLoading(false);
      }
    },
    [handleAuthSuccess],
  );

  const register = useCallback(
    async (data: {
      name: string;
      email: string;
      password: string;
      phone: string;
      role?: UserRole;
      aadhar?: string;
    }) => {
      setLoading(true);
      try {
        const res = await api.auth.register(data);
        await handleAuthSuccess(res);
        void startLocationReporting(res.token);
      } finally {
        setLoading(false);
      }
    },
    [handleAuthSuccess],
  );

  const logout = useCallback(async () => {
    stopLocationReporting();
    await clearLocationPingSchedule();
    await clearAuthData();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        syncProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

