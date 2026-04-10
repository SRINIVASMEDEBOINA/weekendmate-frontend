import { BASE_URL, handleResponse } from './api';

/**
 * POST /api/auth/create-order (public — no JWT).
 * Body optional: { amount?, currency?, receipt? } — defaults on server (e.g. amount 50000 paise).
 * Returns JSON: ideally Razorpay order fields (id, amount, currency) plus optional `keyId` (publishable)
 * so the client does not need REACT_APP_RAZORPAY_KEY_ID.
 */
export async function createRazorpayOrder(body = {}) {
    const response = await fetch(`${BASE_URL}/auth/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body && typeof body === 'object' ? body : {}),
    });
    return handleResponse(response);
}
