import React, { useEffect, useState } from 'react';
import { getStoredUser, persistAuth } from '../services/authService';
import { userProfileService } from '../services/userProfileService';
import { reviewerService } from '../services/reviewerService';
import ReviewerAvatar from '../components/ReviewerAvatar';

function normalizeProfile(payload) {
    if (!payload || typeof payload !== 'object') {
        return { username: '', email: '', profilePhoto: '', about: '' };
    }
    const aboutRaw = payload.about ?? payload.About;
    return {
        username: payload.username ?? payload.userName ?? '',
        email: payload.email ?? '',
        profilePhoto: payload.profilePhoto ?? payload.profile_photo ?? '',
        about: typeof aboutRaw === 'string' ? aboutRaw : aboutRaw == null ? '' : String(aboutRaw),
    };
}

const UserProfilePage = ({ onBack, onSaved, isReviewer }) => {
    const session = getStoredUser();
    const storedRole = (session?.role && String(session.role).toUpperCase()) || '';
    const reviewerAccount = isReviewer === true || storedRole === 'REVIEWER';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [username, setUsername] = useState('');
    const [profilePhoto, setProfilePhoto] = useState('');
    const [about, setAbout] = useState('');
    const [emailDisplay, setEmailDisplay] = useState('');

    useEffect(() => {
        const load = async () => {
            setError('');
            setLoading(true);
            try {
                const uid = session?.userId;
                const [raw, reviewerPayload] = await Promise.all([
                    userProfileService.getProfile(),
                    reviewerAccount && uid
                        ? reviewerService.getReviewerProfile(uid).catch(() => null)
                        : Promise.resolve(null),
                ]);
                const p = normalizeProfile(raw);
                /* Reviewer "about" (and display name) often live on GET /reviewer/{id}, not on /user/profile */
                let aboutVal = p.about;
                if (reviewerPayload && typeof reviewerPayload === 'object') {
                    const ra = reviewerPayload.about ?? reviewerPayload.About;
                    if (ra !== undefined && ra !== null) aboutVal = String(ra);
                }
                const nameFromReviewer =
                    reviewerPayload && typeof reviewerPayload === 'object'
                        ? reviewerPayload.reviewerName ?? reviewerPayload.username
                        : '';
                const photoFromReviewer =
                    reviewerPayload && typeof reviewerPayload === 'object'
                        ? reviewerPayload.profilePhoto ?? reviewerPayload.profile_photo ?? ''
                        : '';
                const photoRev = typeof photoFromReviewer === 'string' ? photoFromReviewer.trim() : '';
                setUsername(p.username || getStoredUser()?.username || nameFromReviewer || '');
                setProfilePhoto((p.profilePhoto && p.profilePhoto.trim()) || photoRev || '');
                setAbout(aboutVal || '');
                setEmailDisplay(p.email || '');
                if (p.email?.trim() && session?.token) {
                    persistAuth({
                        token: session.token,
                        role: session.role,
                        userId: session.userId,
                        username: session.username,
                        profilePhoto: session.profilePhoto,
                        email: p.email.trim(),
                    });
                }
            } catch (e) {
                setError(e.message || 'Could not load profile');
                setUsername(getStoredUser()?.username || '');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [reviewerAccount, session?.userId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            const u = username.trim();
            const photo = profilePhoto.trim();
            const bio = about.trim();
            if (reviewerAccount) {
                await reviewerService.updateReviewerProfile({ username: u, about: bio, profilePhoto: photo });
            } else {
                await userProfileService.updateProfile({ username: u, profilePhoto: photo });
            }
            const s = getStoredUser();
            persistAuth({
                token: s?.token,
                role: s?.role,
                userId: s?.userId,
                username: u,
                profilePhoto: photo || '',
                ...(s?.email ? { email: s.email } : {}),
            });
            onSaved?.();
        } catch (err) {
            setError(err.message || 'Could not save profile');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ minHeight: '100dvh', background: '#0c0a08', color: '#f5ede0', padding: 'max(12px, env(safe-area-inset-top)) clamp(12px, 4vw, 1.25rem) max(24px, env(safe-area-inset-bottom))' }}>
            <div
                style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 0,
                    pointerEvents: 'none',
                    background: 'radial-gradient(ellipse 70% 50% at 30% 0%, rgba(200,132,60,0.08) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 90% 80%, rgba(122,184,212,0.06) 0%, transparent 50%)',
                }}
            />
            <div style={{ position: 'relative', zIndex: 1, width: '100%' }}>
                <div style={{ width: '100%', marginBottom: '14px' }}>
                    <button
                        type="button"
                        onClick={onBack}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid rgba(200,160,80,0.28)',
                            background: 'rgba(12,10,8,0.5)',
                            color: '#c8a050',
                            borderRadius: '999px',
                            padding: '8px 16px',
                            cursor: 'pointer',
                            fontWeight: 700,
                            fontFamily: 'inherit',
                            fontSize: '0.82rem',
                        }}
                    >
                        ← Back
                    </button>
                </div>

                <div
                    style={{
                        width: '100%',
                        maxWidth: '520px',
                        marginLeft: 'auto',
                        marginRight: 'auto',
                        borderRadius: '18px',
                        border: '1px solid rgba(200,160,80,0.18)',
                        background: 'linear-gradient(165deg, rgba(26,22,18,0.98), rgba(14,12,10,0.99))',
                        boxShadow: '0 20px 56px rgba(0,0,0,0.5)',
                        padding: 'clamp(10px, 3vw, 12px) clamp(14px, 4vw, 22px) clamp(18px, 4vw, 24px)',
                    }}
                >
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.14em', color: '#c8843c', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Account
                    </div>
                    <h1 style={{ margin: '0 0 6px', fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Your profile</h1>
                    <p style={{ margin: '0 0 18px', color: '#8a7860', fontSize: '0.88rem', lineHeight: 1.5 }}>
                        {reviewerAccount ? 'Reviewer' : 'Member'} settings · synced with the server
                    </p>

                    {loading ? (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 20px 32px' }}>
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    border: '3px solid rgba(200,160,80,0.2)',
                                    borderTopColor: '#c8843c',
                                    animation: 'spin 0.8s linear infinite',
                                }}
                            />
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '26px' }}>
                                <ReviewerAvatar reviewer={{ username, profilePhoto }} size={96} />
                                <p style={{ margin: '12px 0 0', fontSize: '0.78rem', color: '#6a5848' }}>Preview uses your photo URL</p>
                            </div>

                            {emailDisplay ? (
                                <div style={{ marginBottom: '18px' }}>
                                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7a6850', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                                        Email
                                    </label>
                                    <div
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(200,160,80,0.12)',
                                            background: 'rgba(245,237,224,0.03)',
                                            color: '#a09078',
                                            fontSize: '0.88rem',
                                        }}
                                    >
                                        {emailDisplay}
                                    </div>
                                    <p style={{ margin: '6px 0 0', fontSize: '0.72rem', color: '#5a5048' }}>Email cannot be changed here.</p>
                                </div>
                            ) : null}

                            <div style={{ marginBottom: '18px' }}>
                                <label htmlFor="profile-username" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#c8a050', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                                    Username
                                </label>
                                <input
                                    id="profile-username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    autoComplete="username"
                                    style={{
                                        width: '100%',
                                        boxSizing: 'border-box',
                                        padding: '12px 14px',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(200,160,80,0.22)',
                                        background: 'rgba(245,237,224,0.05)',
                                        color: '#f5ede0',
                                        fontSize: '0.9rem',
                                        fontFamily: 'inherit',
                                        outline: 'none',
                                    }}
                                />
                            </div>

                            {reviewerAccount ? (
                                <div style={{ marginBottom: '18px' }}>
                                    <label htmlFor="profile-about" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#c8a050', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                                        About
                                    </label>
                                    <textarea
                                        id="profile-about"
                                        value={about}
                                        onChange={(e) => setAbout(e.target.value)}
                                        rows={4}
                                        placeholder="Short bio — shown on your reviewer card on the member dashboard."
                                        style={{
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(200,160,80,0.22)',
                                            background: 'rgba(245,237,224,0.05)',
                                            color: '#f5ede0',
                                            fontSize: '0.88rem',
                                            fontFamily: 'inherit',
                                            resize: 'vertical',
                                            outline: 'none',
                                            lineHeight: 1.5,
                                        }}
                                    />
                                </div>
                            ) : null}

                            <div style={{ marginBottom: '22px' }}>
                                <label htmlFor="profile-photo" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#c8a050', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                                    Profile photo URL
                                </label>
                                <textarea
                                    id="profile-photo"
                                    value={profilePhoto}
                                    onChange={(e) => setProfilePhoto(e.target.value)}
                                    rows={3}
                                    placeholder="https://…"
                                    style={{
                                        width: '100%',
                                        boxSizing: 'border-box',
                                        padding: '12px 14px',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(200,160,80,0.22)',
                                        background: 'rgba(245,237,224,0.05)',
                                        color: '#f5ede0',
                                        fontSize: '0.82rem',
                                        fontFamily: 'inherit',
                                        resize: 'vertical',
                                        outline: 'none',
                                        lineHeight: 1.45,
                                    }}
                                />
                            </div>

                            {error ? (
                                <div
                                    style={{
                                        marginBottom: '16px',
                                        padding: '12px 14px',
                                        borderRadius: '12px',
                                        background: 'rgba(232,115,90,0.1)',
                                        border: '1px solid rgba(232,115,90,0.25)',
                                        color: '#e8a090',
                                        fontSize: '0.82rem',
                                    }}
                                >
                                    {error}
                                </div>
                            ) : null}

                            <button
                                type="submit"
                                disabled={saving}
                                style={{
                                    width: '100%',
                                    padding: '14px 20px',
                                    borderRadius: '14px',
                                    border: 'none',
                                    cursor: saving ? 'wait' : 'pointer',
                                    fontFamily: 'inherit',
                                    fontWeight: 800,
                                    fontSize: '0.9rem',
                                    background: 'linear-gradient(135deg, #c8843c, #d4a060)',
                                    color: '#1a1208',
                                    boxShadow: '0 8px 28px rgba(200,132,60,0.35)',
                                    opacity: saving ? 0.75 : 1,
                                }}
                            >
                                {saving ? 'Saving…' : 'Save changes'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
};

export default UserProfilePage;
