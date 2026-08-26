import React, { createContext, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, login as apiLogin, register as apiRegister, logout as apiLogout } from '@/lib/api';

type User = any;

interface AuthContextValue {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<any>;
    register: (name: string, email: string, password: string, password_confirmation: string) => Promise<any>;
    logout: () => Promise<void>;
    refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        (async () => {
            setLoading(true);
            try {
                const u = await fetchCurrentUser();
                if (mounted) setUser(u);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    async function login(email: string, password: string) {
        const res = await apiLogin(email, password);
        const u = await fetchCurrentUser();
        setUser(u);
        return res;
    }

    async function register(name: string, email: string, password: string, password_confirmation: string) {
        const res = await apiRegister(name, email, password, password_confirmation);
        const u = await fetchCurrentUser();
        setUser(u);
        return res;
    }

    async function logout() {
        try {
            await apiLogout();
        } catch (e) {
            // ignore
        }
        setUser(null);
    }

    async function refresh() {
        const u = await fetchCurrentUser();
        setUser(u);
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}

export default AuthContext;
