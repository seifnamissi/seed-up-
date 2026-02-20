
import { Platform } from 'react-native';
import { supabase } from './supabase';

// In Expo, EXPO_PUBLIC_ prefixed variables are available at runtime
// Default to localhost for simulators, but use .env for physical devices
const DEFAULT_API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL;

// Development mode token (backend accepts any token starting with 'eyJ' in development)
const DEV_TOKEN = __DEV__
    ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRldmVsb3BtZW50Iiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQiLCJpYXQiOjE2MDAsImV4cCI6OTk5OTk5OTk5OX0.development-token'
    : null;

console.log('API Base URL:', BASE_URL);

type RequestOptions = {
    method?: string;
    body?: any;
    headers?: Record<string, string>;
};

async function apiRequest(endpoint: string, options: RequestOptions = {}) {
    const { method = 'GET', body, headers = {} } = options;

    let token = null;
    
    // Try to get Supabase token first
    try {
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token;
    } catch (err) {
        console.log('Supabase session not available, using development token');
    }

    // Fallback to development token if no Supabase token
    if (!token && DEV_TOKEN) {
        token = DEV_TOKEN;
    }

    const requestHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...headers,
    };

    if (token) {
        requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
        method,
        headers: requestHeaders,
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        const url = `${BASE_URL}${endpoint}`;
        console.log(`API Request: ${method} ${url}`);
        
        const response = await fetch(url, config);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error(`API Error ${response.status}:`, errorData);
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log(`API Success: ${method} ${endpoint}`);
        return data;
    } catch (error) {
        console.error(`API request failed for ${endpoint}:`, error);
        if (error instanceof TypeError && error.message === 'Network request failed') {
            console.error('Network issue detected. Check:');
            console.error('1. Backend is running on', BASE_URL);
            console.error('2. Your device and computer are on the same network');
            console.error('3. Firewall allows port 3000');
        }
        throw error;
    }
}

export const api = {
    get: (endpoint: string, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'GET' }),

    post: (endpoint: string, body: any, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'POST', body }),

    put: (endpoint: string, body: any, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'PUT', body }),

    delete: (endpoint: string, options?: RequestOptions) =>
        apiRequest(endpoint, { ...options, method: 'DELETE' }),
    
    // Export BASE_URL for constructing full image URLs
    defaults: {
        baseURL: BASE_URL,
    },
};
