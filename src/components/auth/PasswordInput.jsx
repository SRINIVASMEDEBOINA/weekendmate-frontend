import React, { useState } from 'react';

const EyeOpen = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeClosed = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
);

const PasswordInput = ({
    id,
    label,
    value,
    onChange,
    autoComplete,
    placeholder = '••••••••',
    labelRight,
}) => {
    const [visible, setVisible] = useState(false);

    return (
        <div className="auth-field">
            {labelRight ? (
                <div className="auth-label-row">
                    <label htmlFor={id}>{label}</label>
                    {labelRight}
                </div>
            ) : (
                <label htmlFor={id}>{label}</label>
            )}
            <div className="auth-input-wrap">
                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    className="auth-input"
                    required
                />
                <button
                    type="button"
                    className="auth-toggle-pass"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible((v) => !v)}
                >
                    {visible ? <EyeClosed /> : <EyeOpen />}
                </button>
            </div>
        </div>
    );
};

export default PasswordInput;
