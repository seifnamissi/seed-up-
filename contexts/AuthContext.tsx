import React, { createContext, useState, useEffect, useContext } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import { ActivityIndicator, View } from 'react-native';

type AuthContextType = {
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    isAdmin: boolean;
    isPorteur: boolean;
    isInvestor: boolean;
    signInAsGuest: () => void;
};

const AuthContext = createContext<AuthContextType>({
    user: null,
    session: null,
    isLoading: true,
    isAdmin: false,
    isPorteur: false,
    isInvestor: false,
    signInAsGuest: () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const initializeAuth = async () => {
            try {
                const { data: { session }, error } = await supabase.auth.getSession();
                if (error) throw error;
                setSession(session);
                setUser(session?.user ?? null);
            } catch (err) {
                console.error('Error getting session:', err);
                setSession(null);
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        initializeAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            setIsLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signInAsGuest = () => {
        setSession({
            access_token: 'mock-token',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            user: {
                id: 'guest-user',
                email: 'guest@example.com',
                app_metadata: { role: 'investor' },
                user_metadata: {},
                aud: 'authenticated',
                created_at: new Date().toISOString(),
            } as any,
        });
        setUser({
            id: 'guest-user',
            email: 'guest@example.com',
            app_metadata: { role: 'investor' },
            user_metadata: {},
            aud: 'authenticated',
            created_at: new Date().toISOString(),
        } as any);
    };

    const role = user?.user_metadata?.role || user?.app_metadata?.role;

    const value = {
        user,
        session,
        isLoading,
        isAdmin: role === 'admin',
        isPorteur: role === 'porteur',
        isInvestor: role === 'investor' || (!!user && !role), // default to investor only if user exists
        signInAsGuest,
    };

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
