import React, {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';
import '../styles/toast.css';

const ToastContext = createContext(null);

const ICONS = {
    success: '✓',
    error: '!',
    info: 'i',
};

function ToastItem({ id, message, variant, onDismiss }) {
    return (
        <div className={`toast toast--${variant}`} role="status">
            <span className="toast-icon" aria-hidden>
                {ICONS[variant] || ICONS.info}
            </span>
            <p className="toast-msg">{message}</p>
            <button
                type="button"
                className="toast-close"
                onClick={() => onDismiss(id)}
                aria-label="Dismiss notification"
            >
                ×
            </button>
        </div>
    );
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const idRef = useRef(0);
    const timersRef = useRef(new Map());

    const remove = useCallback((id) => {
        const t = timersRef.current.get(id);
        if (t != null) {
            clearTimeout(t);
            timersRef.current.delete(id);
        }
        setToasts((list) => list.filter((x) => x.id !== id));
    }, []);

    const push = useCallback(
        (message, opts = {}) => {
            const text =
                message == null || message === ''
                    ? 'Something went wrong.'
                    : String(message);
            const variant = opts.variant || 'info';
            const duration =
                opts.duration != null
                    ? opts.duration
                    : variant === 'error'
                      ? 8000
                      : variant === 'success'
                        ? 5000
                        : 5500;

            const id = ++idRef.current;
            setToasts((list) => [...list, { id, message: text, variant }]);

            if (duration > 0) {
                const timer = window.setTimeout(() => remove(id), duration);
                timersRef.current.set(id, timer);
            }
            return id;
        },
        [remove]
    );

    const api = useMemo(
        () => ({
            show: (message, opts) => push(message, opts),
            success: (message, opts) => push(message, { ...opts, variant: 'success' }),
            error: (message, opts) => push(message, { ...opts, variant: 'error' }),
            info: (message, opts) => push(message, { ...opts, variant: 'info' }),
            dismiss: (id) => remove(id),
        }),
        [push, remove]
    );

    const host =
        typeof document !== 'undefined' ? (
            createPortal(
                <div className="toast-host" aria-live="polite" aria-relevant="additions text">
                    {toasts.map((t) => (
                        <ToastItem
                            key={t.id}
                            id={t.id}
                            message={t.message}
                            variant={t.variant}
                            onDismiss={remove}
                        />
                    ))}
                </div>,
                document.body
            )
        ) : null;

    return (
        <ToastContext.Provider value={api}>
            {children}
            {host}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return ctx;
}
