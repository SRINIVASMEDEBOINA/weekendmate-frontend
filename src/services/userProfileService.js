import { BASE_URL } from './api';
import { getAuthHeaders } from './authService';

const parseJson = (text) => {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
};

export const userProfileService = {
    getProfile: async () => {
        const response = await fetch(`${BASE_URL}/user/profile`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to load profile');
        const data = parseJson(text);
        return data && typeof data === 'object' ? data : {};
    },

    updateProfile: async ({ username, profilePhoto, about }) => {
        const body = { username, profilePhoto };
        if (about !== undefined) body.about = about;
        const response = await fetch(`${BASE_URL}/user/profile`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(body),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to update profile');
        const data = parseJson(text);
        return data ?? text;
    },
};
