import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import AuthMoviePanel from '../components/auth/AuthMoviePanel';
import { BRAND_LOGO_SRC } from '../brand/brandAssets';
import '../Authpages.css';

const ROLES = [
    { value: 'USER', label: 'User' },
    { value: 'REVIEWER', label: 'Reviewer' },
];

const Register = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [role, setRole] = useState('USER');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        try {
            const message = await authService.register({ username, email, password, role });
            setSuccess(typeof message === 'string' ? message : 'User registered successfully');
            setTimeout(() => navigate('/login'), 1500);
        } catch (err) {
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const EyeIcon = ({ visible }) =>
        visible ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
        );

    return (
        <div className="auth-page">
            <div className="auth-split auth-split--register">

                {/* ── VISUAL SIDE (left on register) ── */}
                <AuthMoviePanel variant="register" />

                {/* ── FORM SIDE ── */}
                <section className="auth-form-side">
                    <button type="button" className="auth-back" onClick={() => navigate('/')}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Back
                    </button>

                    <div className="auth-brand wm-brand">
                        <img className="wm-brand__logo wm-brand__logo--sm" src={BRAND_LOGO_SRC} alt="" width={38} height={38} decoding="async" />
                        <span className="wm-brand__wordmark wm-brand__wordmark--auth">
                            <span className="wm-brand__weekend">Weekend</span>
                            <span className="wm-brand__mate"> Mate</span>
                        </span>
                    </div>

                    <div className="auth-form-header">
                        <div className="auth-eyebrow auth-eyebrow--register">
                            <span className="auth-eyebrow-dot" />
                            Join the community
                        </div>
                        <h1 className="auth-h1">Create your account</h1>
                        <p className="auth-sub">
                            Register as a viewer or reviewer — same mood match and watchlists.
                        </p>
                    </div>

                    {error   && <div className="auth-alert auth-alert--err">{error}</div>}
                    {success && <div className="auth-alert auth-alert--ok">{success}</div>}

                    <form className="auth-form" onSubmit={handleRegister}>

                        {/* Username + Email row */}
                        <div className="auth-form-pair">
                            <div className="auth-field">
                                <label htmlFor="reg-username">Username</label>
                                <input
                                    id="reg-username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="john"
                                    autoComplete="username"
                                    className="auth-input"
                                    required
                                />
                            </div>
                            <div className="auth-field">
                                <label htmlFor="reg-email">Email</label>
                                <input
                                    id="reg-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="john@gmail.com"
                                    autoComplete="email"
                                    className="auth-input"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password + Confirm row */}
                        <div className="auth-form-pair">
                            <div className="auth-field">
                                <label htmlFor="reg-password">Password</label>
                                <div className="auth-input-wrap">
                                    <input
                                        id="reg-password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        autoComplete="new-password"
                                        className="auth-input auth-input--pw"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="auth-eye-btn"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label="Toggle password"
                                    >
                                        <EyeIcon visible={showPassword} />
                                    </button>
                                </div>
                            </div>
                            <div className="auth-field">
                                <label htmlFor="reg-confirm">Confirm password</label>
                                <div className="auth-input-wrap">
                                    <input
                                        id="reg-confirm"
                                        type={showConfirm ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Repeat password"
                                        autoComplete="new-password"
                                        className="auth-input auth-input--pw"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="auth-eye-btn"
                                        onClick={() => setShowConfirm((v) => !v)}
                                        aria-label="Toggle confirm password"
                                    >
                                        <EyeIcon visible={showConfirm} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Role selector */}
                        <div className="auth-field">
                            <label htmlFor="reg-role">Role</label>
                            <div className="auth-role-toggle">
                                {ROLES.map((r) => (
                                    <button
                                        key={r.value}
                                        type="button"
                                        className={`auth-role-btn${role === r.value ? ' auth-role-btn--active' : ''}`}
                                        onClick={() => setRole(r.value)}
                                    >
                                        {r.value === 'USER' ? '🎥' : '✍️'} {r.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button type="submit" className="auth-submit" disabled={loading}>
                            {loading ? 'Creating account…' : 'Create account'}
                            {!loading && (
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                </svg>
                            )}
                        </button>
                    </form>

                    <div className="auth-form-bottom">
                        <div className="auth-divider">
                            <span className="auth-divider-line" />
                            <span className="auth-divider-text">or</span>
                            <span className="auth-divider-line" />
                        </div>
                        <p className="auth-footer">
                            Already have an account?{' '}
                            <Link to="/login" className="auth-footer-link">Sign in</Link>
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Register;