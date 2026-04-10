import { BASE_URL } from './api';
import { getAuthHeaders } from './authService';

const parseJson = (text) => {
    try {
        return JSON.parse(text);
    } catch {
        return [];
    }
};

export const userMovieService = {
    addMovie: async (movieId, type) => {
        const response = await fetch(`${BASE_URL}/user/movie/add`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ movieId, type }),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to add movie');
        return text;
    },

    removeMovie: async (movieId) => {
        const response = await fetch(`${BASE_URL}/user/movie/remove/${movieId}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to remove movie');
        return text;
    },

    getFavorites: async () => {
        const response = await fetch(`${BASE_URL}/user/favorites`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to load favorites');
        const data = parseJson(text);
        return Array.isArray(data) ? data : [];
    },

    getWishlist: async () => {
        const response = await fetch(`${BASE_URL}/user/wishlist`, {
            headers: getAuthHeaders(),
        });
        const text = await response.text();
        if (!response.ok) throw new Error(text || 'Failed to load wishlist');
        const data = parseJson(text);
        return Array.isArray(data) ? data : [];
    },
};
