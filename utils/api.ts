
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { loadAuthSession } from './authStorage';
import { isSupabaseConfigured, supabase } from './supabase';

// In Expo, EXPO_PUBLIC_ prefixed variables are available at runtime.
// Use LAN host detection in dev to keep physical devices functional without manual IP edits.
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
const ANDROID_EMULATOR_URL = 'http://10.0.2.2:3000';
const LOCALHOST_URL = 'http://localhost:3000';
const LOOPBACK_URL = 'http://127.0.0.1:3000';

const normalizeBaseUrl = (url: string | null | undefined) => {
    if (!url) return null;
    return String(url).trim().replace(/\/+$/, '');
};

const unique = (values: Array<string | null | undefined>) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const value of values) {
        const normalized = normalizeBaseUrl(value);
        if (!normalized || seen.has(normalized)) continue;
        seen.add(normalized);
        result.push(normalized);
    }
    return result;
};

const resolveDevHostUrls = () => {
    if (!__DEV__) return null;

    const hostUriCandidates = [
        Constants.expoConfig?.hostUri ||
            // @ts-expect-error - manifest is deprecated but still present in dev
            Constants.manifest?.debuggerHost ||
            // @ts-expect-error - appOwnership may expose hostUri in older SDKs
            Constants.manifest2?.extra?.expoClient?.hostUri ||
            null,
        Constants.expoConfig?.extra?.expoClient?.hostUri || null,
        Constants.linkingUri || null,
    ];

    const devUrls: string[] = [];
    for (const hostUri of hostUriCandidates) {
        if (!hostUri) continue;

        const host = String(hostUri)
            .replace(/^exp:\/\//, '')
            .replace(/^https?:\/\//, '')
            .split('/')[0]
            .split(':')[0];

        if (!host) continue;
        devUrls.push(`http://${host}:3000`);
    }

    return unique(devUrls);
};

const getCandidateBaseUrls = () => {
    const envUrl = normalizeBaseUrl(ENV_API_URL);
    const devUrls = resolveDevHostUrls() || [];
    const platformDefaults = Platform.OS === 'android'
        ? [ANDROID_EMULATOR_URL, LOCALHOST_URL, LOOPBACK_URL]
        : [LOCALHOST_URL, LOOPBACK_URL, ANDROID_EMULATOR_URL];

    return unique([envUrl, ...devUrls, ...platformDefaults]);
};

const PREFERRED_API_URL_STORAGE_KEY = 'seedup.preferredApiBaseUrl';

let preferredBaseUrl = normalizeBaseUrl(ENV_API_URL) || null;
let preferredBaseUrlHydrated = false;
let preferredBaseUrlHydrationPromise: Promise<void> | null = null;

const hydratePreferredBaseUrl = async () => {
    if (preferredBaseUrlHydrated) return;
    if (preferredBaseUrlHydrationPromise) {
        await preferredBaseUrlHydrationPromise;
        return;
    }

    preferredBaseUrlHydrationPromise = (async () => {
        try {
            const storedPreferred = await AsyncStorage.getItem(PREFERRED_API_URL_STORAGE_KEY);
            const normalizedStoredPreferred = normalizeBaseUrl(storedPreferred);
            if (!preferredBaseUrl && normalizedStoredPreferred) {
                preferredBaseUrl = normalizedStoredPreferred;
            }
        } catch (error) {
            console.log('Unable to read stored preferred API URL:', error);
        } finally {
            preferredBaseUrlHydrated = true;
            preferredBaseUrlHydrationPromise = null;
        }
    })();

    await preferredBaseUrlHydrationPromise;
};

const persistPreferredBaseUrl = async (baseUrl: string) => {
    try {
        await AsyncStorage.setItem(PREFERRED_API_URL_STORAGE_KEY, baseUrl);
    } catch (error) {
        console.log('Unable to persist preferred API URL:', error);
    }
};

const getCurrentBaseUrl = () => {
    if (preferredBaseUrl) return preferredBaseUrl;
    const candidates = getCandidateBaseUrls();
    return candidates[0] || LOCALHOST_URL;
};

// Development mode token (backend accepts any token starting with 'eyJ' in development)
const DEV_TOKEN = __DEV__
    ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRldmVsb3BtZW50Iiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQiLCJpYXQiOjE2MDAsImV4cCI6OTk5OTk5OTk5OX0.development-token'
    : null;

console.log('API candidate base URLs:', getCandidateBaseUrls());

type RequestOptions = {
    method?: string;
    body?: any;
    headers?: Record<string, string>;
    skipAuth?: boolean;
};

const inFlightGetRequests = new Map<string, Promise<any>>();

const getRequestKey = (method: string, endpoint: string) => {
    if (method !== 'GET') return null;
    return `${method}:${endpoint}`;
};

const isRetryableNetworkError = (error: unknown) => {
    if (!(error instanceof TypeError)) return false;
    const message = (error.message || '').toLowerCase();
    return message.includes('network request failed') || message.includes('network request timed out');
};

async function apiRequest(endpoint: string, options: RequestOptions = {}) {
    const { method = 'GET', body, headers = {}, skipAuth = false } = options;
    const requestKey = getRequestKey(method, endpoint);

    if (requestKey && inFlightGetRequests.has(requestKey)) {
        return inFlightGetRequests.get(requestKey)!;
    }

    const execute = async () => {

    await hydratePreferredBaseUrl();

    let token = null;

    if (!skipAuth) {
        try {
            const storedSession = await loadAuthSession();
            token = storedSession?.access_token || null;
        } catch (err) {
            console.log('Stored auth session not available, continuing without it');
        }
        
        // Fallback to Supabase token if a local backend JWT is not available
        if (!token && isSupabaseConfigured) {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                token = session?.access_token;
            } catch (err) {
                console.log('Supabase session not available, using development token');
            }
        }

        // Fallback to development token if no Supabase token
        if (!token && DEV_TOKEN) {
            token = DEV_TOKEN;
        }
    }

    const isFormDataBody = typeof FormData !== 'undefined' && body instanceof FormData;
    const requestHeaders: Record<string, string> = {
        ...headers,
    };

    if (!isFormDataBody && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = 'application/json';
    }

    if (token) {
        requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
        method,
        headers: requestHeaders,
    };

    if (body) {
        config.body = isFormDataBody ? body : JSON.stringify(body);
    }

    const attemptRequest = async (baseUrl: string) => {
        const url = `${baseUrl}${endpoint}`;
        console.log(`API Request: ${method} ${url}`);

        const response = await fetch(url, config);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error(`API Error ${response.status}:`, errorData);
            const error: any = new Error(errorData.error || `HTTP error! status: ${response.status}`);
            error.status = response.status;
            error.details = errorData.details;
            error.raw = errorData;
            throw error;
        }

        const data = await response.json();
        preferredBaseUrl = baseUrl;
        persistPreferredBaseUrl(baseUrl).catch(() => undefined);
        console.log(`API Success: ${method} ${endpoint}`);
        return data;
    };

    const baseUrls = unique([preferredBaseUrl, getCurrentBaseUrl(), ...getCandidateBaseUrls()]);
    let lastError: unknown = null;
    for (const baseUrl of baseUrls) {
        try {
            return await attemptRequest(baseUrl);
        } catch (error) {
            lastError = error;
            if (isRetryableNetworkError(error)) {
                continue;
            }
            break;
        }
    }

    console.error(`API request failed for ${endpoint}:`, lastError);
    if (isRetryableNetworkError(lastError)) {
        console.error('Network issue detected. Check:');
        console.error('1. Backend is reachable on one of:', baseUrls.join(', '));
        console.error('2. Your device and computer are on the same network');
        console.error('3. Firewall allows port 3000');
        console.error('4. Set EXPO_PUBLIC_API_URL to your LAN backend URL if needed');
    }
    throw lastError;
    };

    if (!requestKey) {
        return execute();
    }

    const requestPromise = execute().finally(() => {
        inFlightGetRequests.delete(requestKey);
    });

    inFlightGetRequests.set(requestKey, requestPromise);
    return requestPromise;
}

export const api = {
    get: (endpoint: string, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'GET' }),

    post: (endpoint: string, body: any, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'POST', body }),

    postForm: (endpoint: string, formData: FormData, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'POST', body: formData }),

    put: (endpoint: string, body: any, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'PUT', body }),

    delete: (endpoint: string, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'DELETE' }),
    
    getBaseUrl: () => getCurrentBaseUrl(),

    // Export current BASE_URL for constructing full image URLs
    defaults: {
        get baseURL() {
            return getCurrentBaseUrl();
        },
    },
};
