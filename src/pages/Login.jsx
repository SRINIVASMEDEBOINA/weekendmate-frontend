import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthMoviePanel from '../components/auth/AuthMoviePanel';
import { BRAND_LOGO_SRC } from '../brand/brandAssets';
import { authService, persistAuth, clearStoredProfilePhoto } from '../services/authService';
import '../Authpages.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await authService.login({ email, password });
            clearStoredProfilePhoto();
            persistAuth({
                token: data.token,
                role: data.role,
                userId: data.userId,
                username: data.username,
                email: (data.email && String(data.email).trim()) || email.trim(),
            });
            const r = String(data.role || '').toUpperCase();
            navigate(r === 'REVIEWER' ? '/reviewer' : '/dashboard');
        } catch (err) {
            setError(err.message || 'Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-split auth-split--login">

                {/* ── FORM SIDE ── */}
                <section className="auth-form-side auth-form-side--login">
                    <div className="auth-login-inner">
                    <button type="button" className="auth-back auth-back--home" onClick={() => navigate('/')}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Back to home
                    </button>

                    <div className="auth-brand wm-brand">
                        <img className="wm-brand__logo wm-brand__logo--sm" src={BRAND_LOGO_SRC} alt="" width={38} height={38} decoding="async" />
                        <span className="wm-brand__wordmark wm-brand__wordmark--auth">
                            <span className="wm-brand__weekend">Weekend</span>
                            <span className="wm-brand__mate"> Mate</span>
                        </span>
                    </div>

                    <div className="auth-form-header">
                        <div className="auth-eyebrow auth-eyebrow--login">
                            <span className="auth-eyebrow-dot" />
                            Welcome back
                        </div>
                        <h1 className="auth-h1">Sign in to your queue</h1>
                        <p className="auth-sub">
                            Pick up where you left off — mood match, watchlists, and more.
                        </p>
                    </div>

                    {error && <div className="auth-alert auth-alert--err">{error}</div>}

                    <form className="auth-form" onSubmit={handleLogin}>
                        <div className="auth-field">
                            <label htmlFor="login-email">Email</label>
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@email.com"
                                autoComplete="email"
                                className="auth-input"
                                required
                            />
                        </div>

                        <div className="auth-field">
                            <label htmlFor="login-password">Password</label>
                            <div className="auth-input-wrap">
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    className="auth-input auth-input--pw"
                                    required
                                />
                                <button
                                    type="button"
                                    className="auth-eye-btn"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? (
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
                                    )}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="auth-submit" disabled={loading}>
                            {loading ? 'Signing in…' : 'Sign in'}
                            {!loading && (
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                </svg>
                            )}
                        </button>

                        <p className="auth-login-forgot">
                            Don&apos;t remember password?{' '}
                            <button type="button" className="auth-forgot-below">
                                Forgot password
                            </button>
                        </p>
                    </form>

                    <div className="auth-form-bottom">
                        <div className="auth-divider">
                            <span className="auth-divider-line" />
                            <span className="auth-divider-text">or</span>
                            <span className="auth-divider-line" />
                        </div>
                        <p className="auth-footer">
                            Don&apos;t have an account?{' '}
                            <Link to="/register" className="auth-footer-link">Create one</Link>
                        </p>
                    </div>
                    </div>
                </section>

                {/* ── VISUAL SIDE ── */}
                <AuthMoviePanel variant="login" />
            </div>
        </div>
    );
};

export default Login;