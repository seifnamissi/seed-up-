import AsyncStorage from '@react-native-async-storage/async-storage';

export const AUTH_SESSION_STORAGE_KEY = 'seedup.auth.session';

export type AuthUser = {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    phone?: string;
    roles: string[];
    kycStatus?: string;
    accountStatus?: string;
    twoFactorEnabled?: boolean;
    balance?: string;
    pendingBalance?: string;
    createdAt?: string;
    user_metadata?: {
        role?: string;
        full_name?: string;
    };
    app_metadata?: {
        role?: string;
    };
};

export type AuthSession = {
    access_token: string;
    token_type: 'bearer';
    expires_in?: number;
    refresh_token?: string;
    user: AuthUser;
};

type BackendUser = {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    phone?: string;
    roles?: string[];
    kycStatus?: string;
    accountStatus?: string;
    twoFactorEnabled?: boolean;
    balance?: string;
    pendingBalance?: string;
    createdAt?: string;
};

export function mapBackendUserToAuthUser(user: BackendUser): AuthUser {
    const fullName = user.name || [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || 'User';
    const primaryRole = user.roles?.[0]?.toLowerCase();

    return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        name: fullName,
        phone: user.phone,
        roles: user.roles || [],
        kycStatus: user.kycStatus,
        accountStatus: user.accountStatus,
        twoFactorEnabled: user.twoFactorEnabled,
        balance: user.balance,
        pendingBalance: user.pendingBalance,
        createdAt: user.createdAt,
        user_metadata: {
            role: primaryRole,
            full_name: fullName,
        },
        app_metadata: {
            role: primaryRole,
        },
    };
}

export function buildAuthSession(token: string, user: AuthUser): AuthSession {
    return {
        access_token: token,
        token_type: 'bearer',
        user,
    };
}

export async function saveAuthSession(session: AuthSession) {
    await AsyncStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function loadAuthSession() {
    const raw = await AsyncStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw) as AuthSession;
        if (!parsed?.access_token || !parsed?.user?.id) {
            await AsyncStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
            return null;
        }
        return parsed;
    } catch {
        await AsyncStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
        return null;
    }
}

export async function clearAuthSession() {
    await AsyncStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
}