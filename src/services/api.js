// Same-origin `/api` in dev: Create React App proxies to `package.json` → `http://localhost:8080`.
// Production: deploy API behind the same host, or set REACT_APP_API_URL (full URL including `/api`).
export const BASE_URL = process.env.REACT_APP_API_URL || '/api';

/**
 * Read body as text once, then parse JSON when possible.
 * Success: returns object, array, or null (empty body).
 * Error: throws Error; uses JSON `message` when present (typical for 403/404 from Spring).
 */
export const handleResponse = async (response) => {
    const text = await response.text();
    const trimmed = text?.trim() ?? '';
    if (!response.ok) {
        let msg = trimmed || `Request failed (${response.status})`;
        try {
            const j = JSON.parse(trimmed);
            if (j && typeof j.message === 'string') msg = j.message;
        } catch {
            /* keep msg */
        }
        throw new Error(msg);
    }
    if (trimmed === '') return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return trimmed;
    }
};
