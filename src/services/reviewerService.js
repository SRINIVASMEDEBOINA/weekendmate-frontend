import { BASE_URL, handleResponse } from './api';
import { getAuthHeaders, getStoredUser } from './authService';

/** `?reviewerEmail=…` or empty string */
function reviewerEmailQueryString(reviewerEmail) {
    const e = String(reviewerEmail || '').trim();
    if (!e) return '';
    return `?reviewerEmail=${encodeURIComponent(e)}`;
}

/**
 * Logged-in reviewer’s own lists: session email → optional REACT_APP_REVIEWER_SUGGEST_EMAIL.
 * If neither is set, requests go without the param (JWT-only backends).
 */
function reviewerSuggestQueryString() {
    const fromSession = getStoredUser()?.email?.trim();
    const fromEnv = (process.env.REACT_APP_REVIEWER_SUGGEST_EMAIL || '').trim();
    return reviewerEmailQueryString(fromSession || fromEnv);
}

/**
 * Normalize GET /reviewer/suggest/week and GET /reviewer/suggest/all-time bodies.
 * Accepts: raw number[], { movieIds }, { ids }, { weeklySuggestions }, { allTimeSuggestions }, { suggestions }, or objects with id.
 *
 * @param {'week'|'allTime'|undefined} source — When set, reads the matching list first so an empty `weeklySuggestions: []`
 *   does not block `allTimeSuggestions` (and vice versa). Use 'week' for GET …/suggest/week and 'allTime' for GET …/suggest/all-time.
 */
export function parseSuggestionIdList(data, source) {
    if (data == null) return [];
    if (Array.isArray(data)) {
        return data
            .map((x) => {
                if (x != null && typeof x === 'object' && 'movieId' in x) return x.movieId;
                if (x != null && typeof x === 'object' && 'id' in x) return x.id;
                return x;
            })
            .map((id) => Number(id))
            .filter((n) => !Number.isNaN(n));
    }
    if (typeof data !== 'object') return [];

    const genericFallback = ['movieIds', 'ids', 'suggestions', 'data'];

    if (source === 'week') {
        if (Array.isArray(data.weeklySuggestions)) return parseSuggestionIdList(data.weeklySuggestions);
        for (const k of genericFallback) {
            if (Array.isArray(data[k])) return parseSuggestionIdList(data[k]);
        }
        return [];
    }
    if (source === 'allTime') {
        if (Array.isArray(data.allTimeSuggestions)) return parseSuggestionIdList(data.allTimeSuggestions);
        for (const k of genericFallback) {
            if (Array.isArray(data[k])) return parseSuggestionIdList(data[k]);
        }
        return [];
    }

    const keys = ['movieIds', 'ids', 'weeklySuggestions', 'allTimeSuggestions', 'suggestions', 'data'];
    for (const k of keys) {
        if (Array.isArray(data[k])) return parseSuggestionIdList(data[k]);
    }
    return [];
}

/** Normalize GET /reviewer/{id} — supports new lists + legacy suggestedMovies */
export function normalizeReviewerSuggestions(profile) {
    if (!profile || typeof profile !== 'object') return { weekly: [], allTime: [] };
    const hasNew = 'weeklySuggestions' in profile || 'allTimeSuggestions' in profile;
    if (hasNew) {
        return {
            weekly: Array.isArray(profile.weeklySuggestions) ? profile.weeklySuggestions : [],
            allTime: Array.isArray(profile.allTimeSuggestions) ? profile.allTimeSuggestions : [],
        };
    }
    const legacy = Array.isArray(profile.suggestedMovies) ? profile.suggestedMovies : [];
    return { weekly: [], allTime: legacy };
}

const idSeg = (movieId) => encodeURIComponent(String(movieId));

export const reviewerService = {
    suggestWeek: async (movieId) => {
        const response = await fetch(`${BASE_URL}/reviewer/suggest/week/${idSeg(movieId)}`, {
            method: 'POST',
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return data?.message || 'Suggested for this week';
    },

    suggestAllTime: async (movieId) => {
        const response = await fetch(`${BASE_URL}/reviewer/suggest/all-time/${idSeg(movieId)}`, {
            method: 'POST',
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return data?.message || 'Suggested for all time';
    },

    unsuggestWeek: async (movieId) => {
        const response = await fetch(`${BASE_URL}/reviewer/unsuggest/week/${idSeg(movieId)}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return typeof data?.message === 'string' ? data.message : 'Removed from weekly suggestions';
    },

    unsuggestAllTime: async (movieId) => {
        const response = await fetch(`${BASE_URL}/reviewer/unsuggest/all-time/${idSeg(movieId)}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return typeof data?.message === 'string' ? data.message : 'Removed from all-time suggestions';
    },

    /** GET /reviewer/suggest/week?reviewerEmail=… — weekly TMDB ids for that reviewer */
    getWeeklySuggestionIds: async () => {
        const qs = reviewerSuggestQueryString();
        const response = await fetch(`${BASE_URL}/reviewer/suggest/week${qs}`, {
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return parseSuggestionIdList(data, 'week');
    },

    /** GET /reviewer/suggest/all-time?reviewerEmail=… — all-time TMDB ids for that reviewer */
    getAllTimeSuggestionIds: async () => {
        const qs = reviewerSuggestQueryString();
        const response = await fetch(`${BASE_URL}/reviewer/suggest/all-time${qs}`, {
            headers: getAuthHeaders(),
        });
        const data = await handleResponse(response);
        return parseSuggestionIdList(data, 'allTime');
    },

    /** Parallel GET week + all-time (`?reviewerEmail=` added only when we have an email). */
    fetchMySuggestionIdLists: async () => {
        const qs = reviewerSuggestQueryString();
        const [weekRes, allRes] = await Promise.all([
            fetch(`${BASE_URL}/reviewer/suggest/week${qs}`, { headers: getAuthHeaders() }),
            fetch(`${BASE_URL}/reviewer/suggest/all-time${qs}`, { headers: getAuthHeaders() }),
        ]);
        const [weekData, allData] = await Promise.all([handleResponse(weekRes), handleResponse(allRes)]);
        return {
            weekly: parseSuggestionIdList(weekData, 'week'),
            allTime: parseSuggestionIdList(allData, 'allTime'),
        };
    },

    /**
     * Weekly + all-time picks for a specific reviewer (by email).
     * Calls GET /reviewer/suggest/week?reviewerEmail=… and GET /reviewer/suggest/all-time?reviewerEmail=… in parallel.
     */
    fetchSuggestionIdListsForReviewerEmail: async (reviewerEmail) => {
        const qs = reviewerEmailQueryString(reviewerEmail);
        if (!qs) return { weekly: [], allTime: [] };
        const [weekRes, allRes] = await Promise.all([
            fetch(`${BASE_URL}/reviewer/suggest/week${qs}`, { headers: getAuthHeaders() }),
            fetch(`${BASE_URL}/reviewer/suggest/all-time${qs}`, { headers: getAuthHeaders() }),
        ]);
        const [weekData, allData] = await Promise.all([handleResponse(weekRes), handleResponse(allRes)]);
        return {
            weekly: parseSuggestionIdList(weekData, 'week'),
            allTime: parseSuggestionIdList(allData, 'allTime'),
        };
    },

    getReviewerProfile: async (id) => {
        const response = await fetch(`${BASE_URL}/reviewer/${id}`, {
            headers: getAuthHeaders(),
        });
        return handleResponse(response);
    },

    /** PUT /api/reviewer/profile — JWT; body { username, about, profilePhoto } */
    updateReviewerProfile: async ({ username, about, profilePhoto }) => {
        const response = await fetch(`${BASE_URL}/reviewer/profile`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ username, about, profilePhoto }),
        });
        return handleResponse(response);
    },

    getAllReviewers: async () => {
        const response = await fetch(`${BASE_URL}/reviewer/all`, {
            headers: getAuthHeaders(),
        });
        return handleResponse(response);
    },
};
