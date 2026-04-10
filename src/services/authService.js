import { BASE_URL } from './api';

export const AUTH_TOKEN_KEY = 'weekendmate_token';
export const AUTH_ROLE_KEY = 'weekendmate_role';
export const AUTH_USER_ID_KEY = 'weekendmate_userId';
export const AUTH_USERNAME_KEY = 'weekendmate_username';
export const AUTH_PROFILE_PHOTO_KEY = 'weekendmate_profilePhoto';
/** Used by GET /reviewer/suggest/week|all-time?reviewerEmail=… */
export const AUTH_EMAIL_KEY = 'weekendmate_email';

export function getAuthHeaders() {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

export function persistAuth({ token, role, userId, username, profilePhoto, email }) {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    if (role != null) localStorage.setItem(AUTH_ROLE_KEY, role);
    if (userId != null) localStorage.setItem(AUTH_USER_ID_KEY, String(userId));
    if (username != null) localStorage.setItem(AUTH_USERNAME_KEY, String(username));
    if (profilePhoto !== undefined) {
        if (profilePhoto) localStorage.setItem(AUTH_PROFILE_PHOTO_KEY, String(profilePhoto));
        else localStorage.removeItem(AUTH_PROFILE_PHOTO_KEY);
    }
    if (email !== undefined) {
        const e = String(email || '').trim();
        if (e) localStorage.setItem(AUTH_EMAIL_KEY, e);
        else localStorage.removeItem(AUTH_EMAIL_KEY);
    }
}

export function clearAuth() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_ROLE_KEY);
    localStorage.removeItem(AUTH_USER_ID_KEY);
    localStorage.removeItem(AUTH_USERNAME_KEY);
    localStorage.removeItem(AUTH_PROFILE_PHOTO_KEY);
    localStorage.removeItem(AUTH_EMAIL_KEY);
}

/** Call after a fresh login so the previous user’s avatar is not shown. */
export function clearStoredProfilePhoto() {
    localStorage.removeItem(AUTH_PROFILE_PHOTO_KEY);
}

export function getStoredUser() {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return null;
    return {
        token,
        role: localStorage.getItem(AUTH_ROLE_KEY) || '',
        userId: localStorage.getItem(AUTH_USER_ID_KEY) || '',
        username: localStorage.getItem(AUTH_USERNAME_KEY) || '',
        profilePhoto: localStorage.getItem(AUTH_PROFILE_PHOTO_KEY) || '',
        email: localStorage.getItem(AUTH_EMAIL_KEY) || '',
    };
}

export const authService = {
    login: async ({ email, password }) => {
        const response = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        const text = await response.text();
        if (!response.ok) {
            throw new Error(text || 'Login failed');
        }
        return JSON.parse(text);
    },

    register: async ({ username, email, password, role }) => {
        const response = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, role }),
        });
        const text = await response.text();
        if (!response.ok) {
            throw new Error(text || 'Registration failed');
        }
        try {
            return JSON.parse(text);
        } catch {
            return text;
        }
    },
};
