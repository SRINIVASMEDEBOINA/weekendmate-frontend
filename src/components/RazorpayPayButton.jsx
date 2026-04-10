import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { createRazorpayOrder } from '../services/razorpayService';
import { openRazorpayCheckout } from '../lib/razorpayCheckout';

/**
 * Creates order via backend, then opens Razorpay Checkout.
 * Amount in paise (INR): 50000 = ₹500
 */
export default function RazorpayPayButton({
    amountPaise = 50000,
    currency = 'INR',
    receiptPrefix = 'wm',
    className = '',
    style = {},
    children,
    disabled = false,
}) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);

    const handleClick = async () => {
        if (busy || disabled) return;
        setBusy(true);
        try {
            const payload = await createRazorpayOrder({
                amount: amountPaise,
                currency,
                receipt: `${receiptPrefix}_${Date.now()}`,
            });
            openRazorpayCheckout(payload, {
                description: `Weekend Mate · ₹${(amountPaise / 100).toFixed(0)}`,
                onSuccess: (r) => {
                    setBusy(false);
                    const pid = r?.razorpay_payment_id || '—';
                    const oid = r?.razorpay_order_id || '—';
                    const sig = r?.razorpay_signature ? 'present' : 'missing';
                    toast.success(
                        `Payment completed\n\nPayment ID: ${pid}\nOrder ID: ${oid}\nSignature: ${sig}\n\nVerify on your backend before granting entitlements.`,
                        { duration: 14000 }
                    );
                },
                onDismiss: () => setBusy(false),
                onError: (err) => {
                    setBusy(false);
                    toast.error(err?.message || 'Could not open Razorpay');
                },
            });
        } catch (e) {
            setBusy(false);
            toast.error(e?.message || 'Could not create order');
        }
    };

    return (
        <button
            type="button"
            className={className}
            style={style}
            disabled={disabled || busy}
            onClick={handleClick}
        >
            {busy ? 'Opening checkout…' : children}
        </button>
    );
}
