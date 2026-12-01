import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restaurar sesión al cargar
  useEffect(() => {
    if (!tokenStore.get()) return setLoading(false);
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (data.token) tokenStore.set(data.token); // permisos actualizados
        setUser(data.user);
      })
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('sat:logout', onLogout);
    return () => window.removeEventListener('sat:logout', onLogout);
  }, []);

  const login = useCallback(async (usuario, clave) => {
    const { data } = await api.post('/auth/login', { usuario, clave });
    tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const canAccess = useCallback(
    (modulo) => user?.rol === 'admin' || user?.modulos?.includes(modulo),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, canAccess }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
