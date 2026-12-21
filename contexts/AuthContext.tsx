import React, { createContext, useState, useEffect, useContext, useMemo } from 'react';
import { api } from '../utils/api';
import { isSupabaseConfigured, supabase } from '../utils/supabase';
import {
    AuthSession,
    AuthUser,
    buildAuthSession,
    clearAuthSession,
    loadAuthSession,
    mapBackendUserToAuthUser,
    saveAuthSession,
} from '../utils/authStorage';
import { ActivityIndicator, View } from 'react-native';

type AuthContextType = {
    user: AuthUser | null;
    session: AuthSession | null;
    isLoading: boolean;
    isAdmin: boolean;
    isPorteur: boolean;
    isInvestor: boolean;
    pendingTwoFactorChallenge: { email: string; twoFactorToken: string } | null;
    signInAsGuest: () => Promise<void>;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    verifyTwoFactorCode: (code: string) => Promise<void>;
    cancelTwoFactorChallenge: () => void;
    signUpWithEmail: (params: { email: string; password: string; role: 'INVESTOR' | 'PORTEUR'; firstName?: string; lastName?: string }) => Promise<void>;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
    user: null,
    session: null,
    isLoading: true,
    isAdmin: false,
    isPorteur: false,
    isInvestor: false,
    pendingTwoFactorChallenge: null,
    signInAsGuest: async () => { },
    signInWithEmail: async () => { },
    verifyTwoFactorCode: async () => { },
    cancelTwoFactorChallenge: () => { },
    signUpWithEmail: async () => { },
    signOut: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [session, setSession] = useState<AuthSession | null>(null);
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [pendingTwoFactorChallenge, setPendingTwoFactorChallenge] = useState<{ email: string; twoFactorToken: string } | null>(null);

    const applySession = async (nextSession: AuthSession | null) => {
        if (nextSession) {
            await saveAuthSession(nextSession);
            setSession(nextSession);
            setUser(nextSession.user);
            setPendingTwoFactorChallenge(null);
            return;
        }

        await clearAuthSession();
        setSession(null);
        setUser(null);
        setPendingTwoFactorChallenge(null);
    };

    useEffect(() => {
        const initializeAuth = async () => {
            try {
                const storedSession = await loadAuthSession();
                if (storedSession) {
                    setSession(storedSession);
                    setUser(storedSession.user);
                    return;
                }

                if (!isSupabaseConfigured) {
                    setSession(null);
                    setUser(null);
                    return;
                }

                const { data: { session }, error } = await supabase.auth.getSession();
                if (error) throw error;

                if (session?.access_token && session.user?.id) {
                    const mappedUser: AuthUser = {
                        id: session.user.id,
                        email: session.user.email || '',
                        name: session.user.user_metadata?.full_name || session.user.email || 'User',
                        roles: [],
                        createdAt: session.user.created_at,
                        user_metadata: session.user.user_metadata,
                        app_metadata: session.user.app_metadata,
                    };
                    setSession(buildAuthSession(session.access_token, mappedUser));
                    setUser(mappedUser);
                } else {
                    setSession(null);
                    setUser(null);
                }
            } catch (err) {
                console.error('Error getting session:', err);
                setSession(null);
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        initializeAuth();

        if (!isSupabaseConfigured) {
            return () => {};
        }

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.access_token && session.user?.id) {
                const mappedUser: AuthUser = {
                    id: session.user.id,
                    email: session.user.email || '',
                    name: session.user.user_metadata?.full_name || session.user.email || 'User',
                    roles: [],
                    createdAt: session.user.created_at,
                    user_metadata: session.user.user_metadata,
                    app_metadata: session.user.app_metadata,
                };
                const nextSession = buildAuthSession(session.access_token, mappedUser);
                saveAuthSession(nextSession).catch(() => undefined);
                setSession(nextSession);
                setUser(mappedUser);
            } else {
                clearAuthSession().catch(() => undefined);
                setSession(null);
                setUser(null);
            }
            setIsLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signInWithEmail = async (email: string, password: string) => {
        const response = await api.post('/auth/login', { email, password });

        if (response?.requiresTwoFactor) {
            if (!response?.twoFactorToken) {
                throw new Error('Le serveur n a pas retourne de jeton 2FA valide');
            }

            setPendingTwoFactorChallenge({
                email: email.trim(),
                twoFactorToken: response.twoFactorToken,
            });
            return;
        }

        if (!response?.token || !response?.user) {
            throw new Error('Reponse de connexion invalide');
        }

        const nextSession = buildAuthSession(response.token, mapBackendUserToAuthUser(response.user));
        await applySession(nextSession);
    };

    const verifyTwoFactorCode = async (code: string) => {
        if (!pendingTwoFactorChallenge?.twoFactorToken) {
            throw new Error('Aucun defi 2FA en attente');
        }

        const normalizedCode = code.trim();
        if (!/^\d{6}$/.test(normalizedCode)) {
            throw new Error('Entrez un code a 6 chiffres');
        }

        const response = await api.post('/auth/2fa/verify-login', {
            twoFactorToken: pendingTwoFactorChallenge.twoFactorToken,
            code: normalizedCode,
        }, { skipAuth: true });

        if (!response?.token || !response?.user) {
            throw new Error('Reponse de verification 2FA invalide');
        }

        const nextSession = buildAuthSession(response.token, mapBackendUserToAuthUser(response.user));
        await applySession(nextSession);
    };

    const cancelTwoFactorChallenge = () => {
        setPendingTwoFactorChallenge(null);
    };

    const signUpWithEmail = async ({ email, password, role, firstName, lastName }: { email: string; password: string; role: 'INVESTOR' | 'PORTEUR'; firstName?: string; lastName?: string }) => {
        const response = await api.post('/auth/register', { email, password, role, firstName, lastName });

        if (!response?.token || !response?.user) {
            throw new Error('Reponse de creation de compte invalide');
        }

        const nextSession = buildAuthSession(response.token, mapBackendUserToAuthUser(response.user));
        await applySession(nextSession);
    };

    const signInAsGuest = async () => {
        const guestSession = {
            access_token: 'mock-token',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            user: {
                id: 'guest-user',
                email: 'guest@example.com',
                name: 'Guest User',
                roles: ['INVESTOR'],
                app_metadata: { role: 'investor' },
                user_metadata: { role: 'investor', full_name: 'Guest User' },
                created_at: new Date().toISOString(),
            } as AuthUser,
        } as AuthSession;

        await applySession(guestSession);
    };

    const signOut = async () => {
        if (isSupabaseConfigured) {
            try {
                await supabase.auth.signOut();
            } catch (error) {
                console.log('Supabase sign out skipped:', error);
            }
        }

        await applySession(null);
    };

    const normalizedRoles = (user?.roles || []).map((r) => String(r).toUpperCase());
    const roleFromMetadata = user?.user_metadata?.role || user?.app_metadata?.role;

    const value = useMemo(() => ({
        user,
        session,
        isLoading,
        isAdmin: normalizedRoles.some((r) => r.startsWith('ADMIN')) || roleFromMetadata === 'admin',
        isPorteur: normalizedRoles.includes('PORTEUR') || roleFromMetadata === 'porteur',
        isInvestor: normalizedRoles.includes('INVESTOR') || roleFromMetadata === 'investor' || (!!user && normalizedRoles.length === 0 && !roleFromMetadata),
        pendingTwoFactorChallenge,
        signInAsGuest,
        signInWithEmail,
        verifyTwoFactorCode,
        cancelTwoFactorChallenge,
        signUpWithEmail,
        signOut,
    }), [user, session, isLoading, pendingTwoFactorChallenge, normalizedRoles, roleFromMetadata]);

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
                <ActivityIndicator size="large" color="#ffffff" />
            </View>
        )
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
