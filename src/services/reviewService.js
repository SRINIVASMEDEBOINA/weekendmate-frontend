import { BASE_URL } from './api';
import { getAuthHeaders } from './authService';

const parseJson = (text) => {
    try {
        return JSON.parse(text);
    } catch {
        return [];
    }
};

export const reviewService = {
    addReview: async ({ movieId, rating, comment }) => {
        const response = await fetch(`${BASE_URL}/review/add`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ movieId, rating, comment }),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to add review');
        return text;
    },

    getReviews: async (movieId) => {
        const response = await fetch(`${BASE_URL}/review/${movieId}`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to load reviews');
        const data = parseJson(text);
        return Array.isArray(data) ? data : [];
    },

    getMyReviews: async () => {
        const response = await fetch(`${BASE_URL}/review/my`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to load your reviews');
        const data = parseJson(text);
        return Array.isArray(data) ? data : [];
    },

    deleteReview: async (reviewId) => {
        const response = await fetch(`${BASE_URL}/review/${reviewId}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to delete review');
        return text;
    },
};
