import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { http, setToken, getToken } from './api';

export type User = { id: string; name: string; email: string; role: 'admin' | 'teacher' | 'student' | 'parent'; studentId?: string };

type AuthCtx = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => void;
};

const Ctx = createContext<AuthCtx>(null as any);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) { setReady(true); return; }
    http
      .get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const login = async (email: string, password: string) => {
    const d = await http.post('/auth/login', { email, password });
    setToken(d.token);
    setUser(d.user);
  };

  const register = async (name: string, email: string, password: string, role: string) => {
    const d = await http.post('/auth/register', { name, email, password, role });
    setToken(d.token);
    setUser(d.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
