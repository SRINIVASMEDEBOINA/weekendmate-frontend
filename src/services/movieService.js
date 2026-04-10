import { BASE_URL, handleResponse } from './api';

export const movieService = {

    getPopularMovies: async () => {
        const response = await fetch(`${BASE_URL}/movies/popular`);
        return handleResponse(response);
    },

    getTopRatedMovies: async () => {
        const response = await fetch(`${BASE_URL}/movies/top-rated`);
        return handleResponse(response);
    },

    getTrendingMovies: async () => {
        const response = await fetch(`${BASE_URL}/movies/trending`);
        return handleResponse(response);
    },

    getMoviesByLanguage: async (lang) => {
        const response = await fetch(`${BASE_URL}/movies/language/${lang}`);
        return handleResponse(response);
    },

    searchMovies: async (query) => {
        const response = await fetch(
            `${BASE_URL}/movies/search?q=${encodeURIComponent(query)}`
        );
        return handleResponse(response);
    },

    // ✅ NEW SINGLE API
    getFullMovie: async (id) => {
        const response = await fetch(`${BASE_URL}/movies/full/${id}`);
        return handleResponse(response);
    },

    /**
     * POST AI mood recommendations.
     * Body: `{ mood, page }` — add `page` to your Spring DTO for pagination (ignored if unknown with ignoreUnknown).
     */
    recommendByMood: async (mood, page = 1) => {
        const p = Math.max(1, Number(page) || 1);
        const response = await fetch(`${BASE_URL}/movies/recommend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ mood: String(mood).trim(), page: p }),
        });
        return handleResponse(response);
    },
};