import { BASE_URL } from './api';
import { getAuthHeaders } from './authService';

const parseJson = (text) => {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
};

export const favoriteReviewerService = {
    /** POST /api/favorite/{reviewerId} — response may be plain text or JSON string */
    addFavorite: async (reviewerId) => {
        const response = await fetch(`${BASE_URL}/favorite/${reviewerId}`, {
            method: 'POST',
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Could not add favorite');
        const parsed = parseJson(text);
        return typeof parsed === 'string' ? parsed : text.trim();
    },

    /** DELETE /api/favorite/{reviewerId} — plain text e.g. "Reviewer removed from favorites" */
    removeFavorite: async (reviewerId) => {
        const response = await fetch(`${BASE_URL}/favorite/${reviewerId}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Could not remove favorite');
        const parsed = parseJson(text);
        return typeof parsed === 'string' ? parsed : text.trim();
    },

    /** GET /api/favorite */
    getFavorites: async () => {
        const response = await fetch(`${BASE_URL}/favorite`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Could not load favorites');
        const data = parseJson(text);
        return Array.isArray(data) ? data : [];
    },
};
