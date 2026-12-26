import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { setAccessToken } from './api.js';
import { AuthContext } from './authState.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const acceptSession = useCallback((data) => {
    setAccessToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return acceptSession(data.data);
  }, [acceptSession]);

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details);
    return acceptSession(data.data);
  }, [acceptSession]);

  const logout = useCallback(async () => {
    try {
      if (user) await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, [user]);

  useEffect(() => {
    const handleExpired = () => {
      setAccessToken(null);
      setUser(null);
    };
    window.addEventListener('experimentlog:auth-expired', handleExpired);
    return () => window.removeEventListener('experimentlog:auth-expired', handleExpired);
  }, []);

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
