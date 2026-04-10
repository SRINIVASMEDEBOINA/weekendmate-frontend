/** @typedef {{ razorpay_payment_id?: string; razorpay_order_id?: string; razorpay_signature?: string }} RazorpayHandlerResponse */

/** CRA only exposes env vars prefixed with REACT_APP_. They are inlined when the dev server / build starts. */
export function getRazorpayKeyId() {
    let k = process.env.REACT_APP_RAZORPAY_KEY_ID;
    if (k == null || k === '') return '';
    k = String(k).trim();
    if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) {
        k = k.slice(1, -1).trim();
    }
    return k;
}

export function razorpayKeyMissingMessage() {
    return [
        'Razorpay Key ID is missing.',
        '',
        'Option A — Frontend .env (Create React App):',
        '1. File `.env` next to package.json (not only .env.example).',
        '2. Line: REACT_APP_RAZORPAY_KEY_ID=rzp_test_YOUR_KEY',
        '3. Stop npm start (Ctrl+C), run npm start again.',
        '',
        'Option B — Backend (no .env needed):',
        'Include the publishable key in the create-order JSON, e.g. keyId: "rzp_test_...".',
        'Same key as razorpay.key_id in Spring — never send key_secret.',
    ].join('\n');
}

/**
 * Normalize create-order JSON into { id, amount, currency } for Checkout.
 * Accepts: flat Razorpay order, or wrappers like { order }, { data }, { payload }.
 * Order id may be `id` (Razorpay) or `order_id` (some backends).
 */
export function getRazorpayOrderPayload(apiResponse) {
    if (!apiResponse || typeof apiResponse !== 'object') return null;

    const unwrap = (obj) => {
        if (!obj || typeof obj !== 'object') return null;
        if (obj.order && typeof obj.order === 'object') return obj.order;
        if (obj.data && typeof obj.data === 'object') return obj.data;
        if (obj.payload && typeof obj.payload === 'object') return obj.payload;
        return obj;
    };

    const inner = unwrap(apiResponse);
    if (!inner) return null;

    const orderId = inner.id ?? inner.order_id ?? inner.orderId;
    if (orderId == null || String(orderId).trim() === '') return null;

    return {
        id: String(orderId).trim(),
        amount: inner.amount,
        currency: inner.currency || 'INR',
    };
}

/** Env first, then fields backend may add at top level or inside data/order (publishable key only). */
export function resolveRazorpayKeyId(apiResponse) {
    const env = getRazorpayKeyId();
    if (env) return env;
    if (!apiResponse || typeof apiResponse !== 'object') return '';
    const keys = ['keyId', 'key_id', 'razorpayKeyId', 'publicKey', 'public_key'];
    const tryObj = (obj) => {
        if (!obj || typeof obj !== 'object') return '';
        for (const k of keys) {
            const v = obj[k];
            if (v != null && String(v).trim()) return String(v).trim();
        }
        return '';
    };
    return tryObj(apiResponse) || tryObj(apiResponse.data) || tryObj(apiResponse.order) || '';
}

/**
 * @param {object} order - From create-order API (flat Razorpay order, or wrapper with `order` + `keyId`)
 * @param {object} [opts]
 * @param {(r: RazorpayHandlerResponse) => void} [opts.onSuccess]
 * @param {() => void} [opts.onDismiss]
 * @param {(err: Error) => void} [opts.onError]
 * @param {string} [opts.description]
 * @param {string} [opts.themeColor]
 */
export function openRazorpayCheckout(apiResponse, opts = {}) {
    const { onSuccess, onDismiss, onError, description, themeColor } = opts;
    const order = getRazorpayOrderPayload(apiResponse);
    const key = resolveRazorpayKeyId(apiResponse);
    if (!key) {
        onError?.(new Error(razorpayKeyMissingMessage()));
        return;
    }
    const Rzp = typeof window !== 'undefined' ? window.Razorpay : null;
    if (typeof Rzp !== 'function') {
        onError?.(new Error('Razorpay checkout script not loaded. Check index.html for checkout.razorpay.com.'));
        return;
    }
    if (!order?.id) {
        onError?.(
            new Error(
                'Create-order response must include the Razorpay order id (field `id`, or `order_id` / `orderId`). ' +
                    'Send the same JSON Razorpay returns (or nest it under `data` / `order`).'
            )
        );
        return;
    }

    const options = {
        key,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'Weekend Mate',
        description: description || 'Support Weekend Mate',
        order_id: order.id,
        handler(response) {
            onSuccess?.(response);
        },
        modal: {
            ondismiss() {
                onDismiss?.();
            },
        },
        theme: { color: themeColor || '#c8843c' },
    };

    const instance = new Rzp(options);
    instance.open();
}
