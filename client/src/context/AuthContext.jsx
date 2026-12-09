import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import toast from 'react-hot-toast';
import api, { USER_STORAGE_KEY } from '../api/axios';

export const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  const persistUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const fetchedUser = res.data?.data?.user || null;
      persistUser(fetchedUser);
      return fetchedUser;
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        persistUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      persistUser(null);
      toast.error('Your session expired. Please sign in again.');
    };

    window.addEventListener('pawconnect:unauthorized', handleUnauthorized);
    return () =>
      window.removeEventListener('pawconnect:unauthorized', handleUnauthorized);
  }, [persistUser]);

  const login = useCallback(
    async (credentials) => {
      const res = await api.post('/auth/login', credentials);
      const { user: loggedUser } = res.data.data;
      persistUser(loggedUser);
      return loggedUser;
    },
    [persistUser]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload);
      const { user: createdUser } = res.data.data;
      persistUser(createdUser);
      return createdUser;
    },
    [persistUser]
  );

  const updateProfile = useCallback(
    async (payload) => {
      const isFormData = payload instanceof FormData;
      const res = await api.put('/auth/profile', payload, {
        headers: isFormData
          ? { 'Content-Type': 'multipart/form-data' }
          : undefined,
      });
      const updatedUser = res.data.data.user;
      persistUser(updatedUser);
      return updatedUser;
    },
    [persistUser]
  );

  // FR-AUTH-10: clear the session on the client immediately, then tell the
  // server in the background so the UI never waits on the network.
  const logout = useCallback(async () => {
    persistUser(null);
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore: the local session is already cleared
    }
  }, [persistUser]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      setUser: persistUser,
    }),
    [user, loading, login, register, logout, refreshUser, updateProfile, persistUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
