import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../../context/ToastContext';
import { createRazorpayOrder } from '../../services/razorpayService';
import { openRazorpayCheckout } from '../../lib/razorpayCheckout';
import { getStoredUser } from '../../services/authService';

const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

/** Set REACT_APP_OTT_DUMMY_UNLOCK=true to unlock streaming without Razorpay (local demo only). */
const OTT_DUMMY_UNLOCK = String(process.env.REACT_APP_OTT_DUMMY_UNLOCK || '').toLowerCase() === 'true';

const OTT_PLANS = [
    { id: '1m', label: '1 month', hint: 'Flexible', price: 399, paise: 39900 },
    { id: '3m', label: '3 months', hint: 'Save more', price: 899, paise: 89900 },
    { id: '6m', label: '6 months', hint: 'Popular', price: 1399, paise: 139900 },
    { id: '12m', label: '12 months', hint: 'Best value', price: 2399, paise: 239900 },
];

function getOttPassStorageKey() {
    try {
        const id = getStoredUser()?.userId;
        return `weekendmate_ott_pass_${id ? String(id) : 'guest'}`;
    } catch {
        return 'weekendmate_ott_pass_guest';
    }
}

function readOttPassUnlocked() {
    try {
        const raw = localStorage.getItem(getOttPassStorageKey());
        if (!raw) return false;
        const j = JSON.parse(raw);
        return Boolean(j?.unlocked);
    } catch {
        return localStorage.getItem(getOttPassStorageKey()) === '1';
    }
}

function persistOttPassUnlock() {
    try {
        localStorage.setItem(getOttPassStorageKey(), JSON.stringify({ unlocked: true, at: Date.now() }));
    } catch (_) {
        try {
            localStorage.setItem(getOttPassStorageKey(), '1');
        } catch (_) {
            /* ignore */
        }
    }
}

const getProviderLink = (providerName, movieTitle) => {
    const q = encodeURIComponent(movieTitle || '');
    const map = {
        Netflix: `https://www.netflix.com/search?q=${q}`,
        'Amazon Prime Video': `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
        'Disney Plus Hotstar': `https://www.hotstar.com/in/movies/search?q=${q}`,
        ZEE5: `https://www.zee5.com/search?q=${q}`,
        Zee5: `https://www.zee5.com/search?q=${q}`,
        'Vi movies and tv': `https://www.google.com/search?q=${encodeURIComponent(`Vi movies ${movieTitle || ''} watch online`)}`,
    };
    if (map[providerName]) return map[providerName];
    const keys = Object.keys(map);
    const found = keys.find((k) => k.toLowerCase() === String(providerName || '').toLowerCase());
    if (found) return map[found];
    return `https://www.google.com/search?q=${encodeURIComponent(`watch ${movieTitle || ''} online ${providerName || ''}`)}`;
};

const Badge = ({ color, bg, children }) => (
    <span
        style={{
            padding: '4px 10px',
            borderRadius: '50px',
            fontSize: '0.72rem',
            fontWeight: 700,
            color,
            background: bg,
            border: `1px solid ${color}30`,
        }}
    >
        {children}
    </span>
);

const MovieDetailModal = ({
    movie,
    details,
    loading,
    onClose,
    isFavorite,
    isWishlist,
    listsBusy,
    onToggleFavorite,
    onToggleWishlist,
    reviews,
    reviewsLoading,
    onAddReview,
    onDeleteReview,
    currentUsername,
    isLoggedIn,
    isReviewer,
    weeklySuggestedIds = [],
    allTimeSuggestedIds = [],
    onSuggestWeek = () => {},
    onSuggestAllTime = () => {},
    onUnsuggestWeek = () => {},
    onUnsuggestAllTime = () => {},
    /** null | 'week-add' | 'week-remove' | 'all-add' | 'all-remove' */
    suggestionPending = null,
    suggestionListsLoading = false,
    suggestionListsError = '',
}) => {
    const toast = useToast();
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [writeReviewOpen, setWriteReviewOpen] = useState(false);
    const [showTrailer, setShowTrailer] = useState(false);
    const [ottUnlocked, setOttUnlocked] = useState(() => readOttPassUnlocked());
    const [ottModalOpen, setOttModalOpen] = useState(false);
    const [ottPlanId, setOttPlanId] = useState('6m');
    const [ottPayBusy, setOttPayBusy] = useState(false);

    const handleWatchProviderClick = useCallback(
        (p) => {
            if (!ottUnlocked) {
                toast.info('Unlock OTT access first — use “Pay to watch” beside the platforms.');
                return;
            }
            const url = getProviderLink(p.provider_name, movie.title);
            window.open(url, '_blank');
        },
        [movie?.title, ottUnlocked, toast]
    );

    const handleOttProceedPayment = useCallback(async () => {
        const plan = OTT_PLANS.find((x) => x.id === ottPlanId) || OTT_PLANS[2];
        if (OTT_DUMMY_UNLOCK) {
            persistOttPassUnlock();
            setOttUnlocked(true);
            setOttModalOpen(false);
            toast.success('Demo unlock: streaming links are now active.');
            return;
        }
        setOttPayBusy(true);
        try {
            const payload = await createRazorpayOrder({
                amount: plan.paise,
                currency: 'INR',
                receipt: `ott_${plan.id}_${movie?.id ?? 0}_${Date.now()}`,
            });
            openRazorpayCheckout(payload, {
                description: `OTT pass · ${plan.label} · ${movie?.title || 'Weekend Mate'}`,
                themeColor: '#c8843c',
                onSuccess: () => {
                    persistOttPassUnlock();
                    setOttUnlocked(true);
                    setOttModalOpen(false);
                    setOttPayBusy(false);
                    toast.success('Payment successful! Pick a platform below to open search.');
                },
                onDismiss: () => setOttPayBusy(false),
                onError: (err) => {
                    setOttPayBusy(false);
                    toast.error(err?.message || 'Payment could not start');
                },
            });
        } catch (e) {
            setOttPayBusy(false);
            toast.error(e?.message || 'Could not start checkout');
        }
    }, [movie?.id, movie?.title, ottPlanId, toast]);

    useEffect(() => {
        if (!showTrailer) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setShowTrailer(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showTrailer]);

    useEffect(() => {
        if (!writeReviewOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setWriteReviewOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [writeReviewOpen]);

    useEffect(() => {
        setWriteReviewOpen(false);
        setComment('');
        setRating(5);
        setOttModalOpen(false);
        setOttUnlocked(readOttPassUnlocked());
    }, [movie?.id]);

    useEffect(() => {
        if (!ottModalOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setOttModalOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [ottModalOpen]);

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!comment.trim()) return;
        setSubmittingReview(true);
        try {
            await onAddReview({ rating: Number(rating), comment: comment.trim() });
            setComment('');
            setRating(5);
            setWriteReviewOpen(false);
        } catch (err) {
            toast.error(err.message || 'Could not post review');
        } finally {
            setSubmittingReview(false);
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 50,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 'max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px))',
            }}
            onClick={onClose}
        >
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(12,10,8,0.88)', backdropFilter: 'blur(20px)' }} />
            <style>{`
                @media (max-width: 720px) {
                    .movie-detail-modal-root { flex-direction: column !important; max-height: min(92vh, 92dvh) !important; }
                    .movie-detail-modal-poster { width: 100% !important; min-height: 0 !important; height: min(220px, 38vh) !important; flex-shrink: 0 !important; }
                    .movie-detail-modal-poster img { max-height: min(220px, 38vh) !important; object-position: center top !important; }
                }
            `}</style>
            <div
                className="movie-detail-modal-root"
                onClick={(e) => e.stopPropagation()}
                style={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: '920px',
                    background: 'linear-gradient(145deg, #18140e 0%, #0f0c08 100%)',
                    border: '1px solid rgba(200,160,80,0.18)',
                    borderRadius: '24px',
                    boxShadow: '0 40px 80px rgba(0,0,0,0.8)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'row',
                    maxHeight: '90vh',
                    animation: 'modalIn 0.3s cubic-bezier(0.34,1.2,0.64,1)',
                }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '16px',
                        right: '16px',
                        zIndex: 20,
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        border: '1px solid rgba(200,160,80,0.2)',
                        background: 'rgba(12,10,8,0.7)',
                        backdropFilter: 'blur(8px)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s',
                        color: '#f5ede0',
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#e8735a';
                        e.currentTarget.style.borderColor = '#e8735a';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(12,10,8,0.7)';
                        e.currentTarget.style.borderColor = 'rgba(200,160,80,0.2)';
                    }}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '16px', height: '16px' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="movie-detail-modal-poster" style={{ width: '260px', flexShrink: 0, position: 'relative', minHeight: '400px' }}>
                    <img
                        src={
                            movie.poster_path
                                ? `${TMDB_POSTER_BASE}${movie.poster_path}`
                                : 'https://via.placeholder.com/500x750?text=No+Poster'
                        }
                        alt={movie.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, transparent 55%, #18140e 100%)' }} />
                </div>

                <div style={{ flex: 1, padding: 'clamp(18px, 4vw, 32px) clamp(16px, 4vw, 28px) 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    {loading ? (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '50%',
                                    border: '3px solid rgba(200,160,80,0.2)',
                                    borderTopColor: '#c8843c',
                                    animation: 'spin 0.8s linear infinite',
                                }}
                            />
                        </div>
                    ) : (
                        <>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                                <Badge color="#c8a050" bg="rgba(200,160,80,0.12)">
                                    ★ {movie.vote_average?.toFixed(1)}
                                </Badge>
                                <Badge color="#8fbe8a" bg="rgba(143,190,138,0.12)">
                                    {(movie.original_language || 'en').toUpperCase()}
                                </Badge>
                                {details?.details?.runtime ? (
                                    <Badge color="#7ab8d4" bg="rgba(122,184,212,0.12)">
                                        {Math.floor(details.details.runtime / 60)}h {details.details.runtime % 60}m
                                    </Badge>
                                ) : null}
                            </div>

                            <h2
                                style={{
                                    margin: '0 0 6px',
                                    fontSize: '1.75rem',
                                    fontWeight: 900,
                                    color: '#f5ede0',
                                    letterSpacing: '-0.03em',
                                    lineHeight: 1.1,
                                    fontFamily: "'DM Serif Display', serif",
                                }}
                            >
                                {movie.title}
                            </h2>

                            {details?.details?.genres ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                                    {details.details.genres.map((g) => (
                                        <span
                                            key={g.id}
                                            style={{
                                                fontSize: '0.72rem',
                                                fontWeight: 600,
                                                color: '#c8a050',
                                                background: 'rgba(200,160,80,0.08)',
                                                border: '1px solid rgba(200,160,80,0.18)',
                                                padding: '3px 10px',
                                                borderRadius: '50px',
                                            }}
                                        >
                                            {g.name}
                                        </span>
                                    ))}
                                </div>
                            ) : null}

                            <p style={{ fontSize: '0.78rem', color: '#7a6850', marginBottom: '12px', fontWeight: 500 }}>
                                Released {movie.release_date || 'Unknown'}
                            </p>

                            <div
                                style={{
                                    background: 'rgba(245,237,224,0.03)',
                                    border: '1px solid rgba(200,160,80,0.10)',
                                    borderRadius: '12px',
                                    padding: '14px',
                                    marginBottom: '14px',
                                }}
                            >
                                <p style={{ margin: 0, color: '#c8b898', fontSize: '0.84rem', lineHeight: 1.65 }}>
                                    {details?.details?.overview || movie.overview || 'No overview available.'}
                                </p>
                            </div>

                            {isLoggedIn ? (
                                <>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                                        <button
                                            type="button"
                                            disabled={listsBusy}
                                            onClick={onToggleFavorite}
                                            style={{
                                                padding: '9px 16px',
                                                borderRadius: '10px',
                                                border: `1px solid ${isFavorite ? 'rgba(240,192,96,0.5)' : 'rgba(200,160,80,0.25)'}`,
                                                cursor: listsBusy ? 'wait' : 'pointer',
                                                fontFamily: 'inherit',
                                                fontWeight: 700,
                                                fontSize: '0.8rem',
                                                background: isFavorite ? 'rgba(240,192,96,0.15)' : 'rgba(200,160,80,0.08)',
                                                color: isFavorite ? '#f0c060' : '#c8a050',
                                                opacity: listsBusy ? 0.6 : 1,
                                            }}
                                        >
                                            {isFavorite ? '♥ Favourite' : '＋ Add to favourites'}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={listsBusy}
                                            onClick={onToggleWishlist}
                                            style={{
                                                padding: '9px 16px',
                                                borderRadius: '10px',
                                                border: `1px solid ${isWishlist ? 'rgba(232,115,90,0.45)' : 'rgba(200,160,80,0.25)'}`,
                                                cursor: listsBusy ? 'wait' : 'pointer',
                                                fontFamily: 'inherit',
                                                fontWeight: 700,
                                                fontSize: '0.8rem',
                                                background: isWishlist ? 'rgba(232,115,90,0.12)' : 'rgba(200,160,80,0.08)',
                                                color: isWishlist ? '#e8a090' : '#c8a050',
                                                opacity: listsBusy ? 0.6 : 1,
                                            }}
                                        >
                                            {isWishlist ? '✓ On wishlist' : '＋ Add to wishlist'}
                                        </button>
                                    </div>
                                    {isReviewer && movie?.id != null ? (
                                        (() => {
                                            const mid = String(movie.id);
                                            const inWeek = weeklySuggestedIds?.some((x) => String(x) === mid);
                                            const inAll = allTimeSuggestedIds?.some((x) => String(x) === mid);
                                            const locked = suggestionPending != null || suggestionListsLoading;
                                            const row = (label, sub, accent, border, bgSoft, inList, addKey, remKey, onAdd, onRemove) => (
                                                <div
                                                    key={label}
                                                    style={{
                                                        display: 'flex',
                                                        flexWrap: 'wrap',
                                                        alignItems: 'center',
                                                        gap: '10px',
                                                        padding: '12px 14px',
                                                        borderRadius: '12px',
                                                        border: `1px solid ${border}`,
                                                        background: bgSoft,
                                                    }}
                                                >
                                                    <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                                                        <div style={{ fontWeight: 800, fontSize: '0.82rem', color: accent, letterSpacing: '0.02em' }}>{label}</div>
                                                        <div style={{ fontSize: '0.72rem', color: '#8a7860', marginTop: '3px', lineHeight: 1.35 }}>{sub}</div>
                                                    </div>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                                                        {inList ? (
                                                            <>
                                                                <span
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        borderRadius: '8px',
                                                                        fontWeight: 700,
                                                                        fontSize: '0.72rem',
                                                                        background: 'rgba(143,190,138,0.18)',
                                                                        border: '1px solid rgba(143,190,138,0.35)',
                                                                        color: '#b8d8b0',
                                                                    }}
                                                                >
                                                                    On list
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    disabled={locked}
                                                                    onClick={onRemove}
                                                                    style={{
                                                                        padding: '8px 14px',
                                                                        borderRadius: '9px',
                                                                        border: '1px solid rgba(232,115,90,0.45)',
                                                                        cursor: locked ? 'wait' : 'pointer',
                                                                        fontFamily: 'inherit',
                                                                        fontWeight: 700,
                                                                        fontSize: '0.75rem',
                                                                        background: 'rgba(232,115,90,0.10)',
                                                                        color: '#e8a090',
                                                                        opacity: locked ? 0.65 : 1,
                                                                    }}
                                                                >
                                                                    {suggestionPending === remKey ? 'Removing…' : 'Remove'}
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                disabled={locked}
                                                                onClick={onAdd}
                                                                style={{
                                                                    padding: '8px 16px',
                                                                    borderRadius: '9px',
                                                                    border: `1px solid ${accent}55`,
                                                                    cursor: locked ? 'wait' : 'pointer',
                                                                    fontFamily: 'inherit',
                                                                    fontWeight: 700,
                                                                    fontSize: '0.78rem',
                                                                    background: `${accent}14`,
                                                                    color: accent,
                                                                    opacity: locked ? 0.6 : 1,
                                                                }}
                                                            >
                                                                {suggestionPending === addKey ? 'Adding…' : 'Add'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                            return (
                                                <div
                                                    style={{
                                                        width: '100%',
                                                        marginBottom: '14px',
                                                        padding: '14px 16px',
                                                        borderRadius: '14px',
                                                        border: '1px solid rgba(122,184,212,0.2)',
                                                        background: 'linear-gradient(145deg, rgba(122,184,212,0.08), rgba(20,18,14,0.5))',
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            fontSize: '0.68rem',
                                                            fontWeight: 800,
                                                            color: '#7ab8d4',
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.1em',
                                                            marginBottom: '10px',
                                                        }}
                                                    >
                                                        Reviewer picks
                                                    </div>
                                                    {suggestionListsError ? (
                                                        <div
                                                            style={{
                                                                marginBottom: '10px',
                                                                padding: '10px 12px',
                                                                borderRadius: '10px',
                                                                background: 'rgba(232,115,90,0.1)',
                                                                border: '1px solid rgba(232,115,90,0.25)',
                                                                color: '#e8a090',
                                                                fontSize: '0.78rem',
                                                                lineHeight: 1.45,
                                                            }}
                                                        >
                                                            {suggestionListsError}
                                                        </div>
                                                    ) : null}
                                                    {suggestionListsLoading ? (
                                                        <div style={{ fontSize: '0.78rem', color: '#a08060', marginBottom: '10px' }}>Loading your pick lists…</div>
                                                    ) : null}
                                                    <div
                                                        style={{
                                                            display: 'grid',
                                                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                                                            gap: '10px',
                                                            alignItems: 'stretch',
                                                        }}
                                                    >
                                                        {row(
                                                            'This week',
                                                            'Rotating spotlight for members—refresh your list each week.',
                                                            '#7ab8d4',
                                                            'rgba(122,184,212,0.22)',
                                                            'rgba(122,184,212,0.06)',
                                                            inWeek,
                                                            'week-add',
                                                            'week-remove',
                                                            onSuggestWeek,
                                                            onUnsuggestWeek
                                                        )}
                                                        {row(
                                                            'All-time',
                                                            'Permanent recommendations shown on your public reviewer profile.',
                                                            '#d4a050',
                                                            'rgba(200,160,80,0.22)',
                                                            'rgba(200,160,80,0.07)',
                                                            inAll,
                                                            'all-add',
                                                            'all-remove',
                                                            onSuggestAllTime,
                                                            onUnsuggestAllTime
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })()
                                    ) : null}
                                </>
                            ) : null}

                            {details?.providers && details.providers.length > 0 ? (
                                <div style={{ marginBottom: '14px' }}>
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            gap: '8px',
                                            marginBottom: '6px',
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontSize: '0.68rem',
                                                fontWeight: 700,
                                                color: '#7a6850',
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.08em',
                                            }}
                                        >
                                            Watch Now
                                        </div>
                                        {ottUnlocked ? (
                                            <span
                                                style={{
                                                    fontSize: '0.62rem',
                                                    fontWeight: 800,
                                                    letterSpacing: '0.06em',
                                                    textTransform: 'uppercase',
                                                    color: '#8fbe8a',
                                                    padding: '3px 10px',
                                                    borderRadius: '50px',
                                                    border: '1px solid rgba(143,190,138,0.35)',
                                                    background: 'rgba(143,190,138,0.1)',
                                                }}
                                            >
                                                OTT pass active
                                            </span>
                                        ) : null}
                                    </div>
                                    <p style={{ margin: '0 0 12px', fontSize: '0.72rem', color: '#8a7860', lineHeight: 1.45 }}>
                                        {ottUnlocked
                                            ? 'Choose a platform — we open search for this title in a new tab.'
                                            : 'Pay once for your OTT pass, then all platform buttons below unlock for this account.'}
                                    </p>
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            gap: '10px 14px',
                                        }}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setOttModalOpen(true)}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                padding: '11px 18px',
                                                borderRadius: '14px',
                                                border: '1px solid rgba(122,184,212,0.45)',
                                                background: 'linear-gradient(135deg, rgba(122,184,212,0.2), rgba(200,160,80,0.12))',
                                                color: '#d4e8f0',
                                                fontWeight: 800,
                                                fontSize: '0.8rem',
                                                cursor: 'pointer',
                                                fontFamily: 'inherit',
                                                boxShadow: '0 8px 28px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06)',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <span
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    width: '32px',
                                                    height: '32px',
                                                    borderRadius: '10px',
                                                    background: 'linear-gradient(145deg, #7ab8d4, #4a88a8)',
                                                    color: '#0a0806',
                                                    fontSize: '1rem',
                                                }}
                                                aria-hidden
                                            >
                                                ◆
                                            </span>
                                            {ottUnlocked ? 'Manage / extend pass' : 'Pay to watch'}
                                        </button>
                                        <div
                                            aria-hidden
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                color: ottUnlocked ? 'rgba(200,160,80,0.35)' : '#c8a050',
                                                fontSize: '1.65rem',
                                                fontWeight: 300,
                                                lineHeight: 1,
                                                flexShrink: 0,
                                                textShadow: ottUnlocked ? 'none' : '0 0 24px rgba(200,160,80,0.35)',
                                            }}
                                        >
                                            →
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '8px',
                                                flexWrap: 'wrap',
                                                flex: '1 1 200px',
                                                minWidth: 0,
                                                opacity: ottUnlocked ? 1 : 0.88,
                                            }}
                                        >
                                            {details.providers.map((p) => (
                                                <button
                                                    key={p.provider_id}
                                                    type="button"
                                                    disabled={!ottUnlocked}
                                                    title={ottUnlocked ? `Open ${p.provider_name}` : 'Unlock with OTT pass first'}
                                                    onClick={() => handleWatchProviderClick(p)}
                                                    style={{
                                                        padding: '8px 14px',
                                                        borderRadius: '10px',
                                                        border: 'none',
                                                        cursor: ottUnlocked ? 'pointer' : 'not-allowed',
                                                        background: ottUnlocked
                                                            ? 'linear-gradient(135deg, #c8843c, #d4a060)'
                                                            : 'linear-gradient(135deg, #5a5048, #3a3430)',
                                                        color: ottUnlocked ? '#fff' : '#7a7068',
                                                        fontWeight: 700,
                                                        fontSize: '0.78rem',
                                                        filter: ottUnlocked ? 'none' : 'grayscale(1)',
                                                        opacity: ottUnlocked ? 1 : 0.55,
                                                        transition: 'opacity 0.2s, filter 0.2s',
                                                    }}
                                                >
                                                    ▶ {p.provider_name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                                {details?.trailer ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowTrailer(true)}
                                        style={{
                                            padding: '10px 20px',
                                            borderRadius: '10px',
                                            border: 'none',
                                            cursor: 'pointer',
                                            fontFamily: 'inherit',
                                            background: 'linear-gradient(135deg, #e03030, #c82020)',
                                            color: '#fff',
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            boxShadow: '0 4px 16px rgba(224,48,48,0.3)',
                                        }}
                                    >
                                        <svg viewBox="0 0 20 20" fill="currentColor" style={{ width: '14px', height: '14px' }}>
                                            <path d="M4 4l12 6-12 6z" />
                                        </svg>
                                        Play trailer
                                    </button>
                                ) : null}
                            </div>

                            {isLoggedIn ? (
                                <div
                                    style={{
                                        borderTop: '1px solid rgba(200,160,80,0.12)',
                                        paddingTop: '14px',
                                        marginTop: '4px',
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: '0.68rem',
                                            fontWeight: 700,
                                            color: '#7a6850',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.08em',
                                            marginBottom: '10px',
                                        }}
                                    >
                                        Reviews
                                    </div>
                                    {reviewsLoading ? (
                                        <p style={{ color: '#7a6850', fontSize: '0.8rem' }}>Loading reviews…</p>
                                    ) : reviews.length === 0 ? (
                                        <p style={{ color: '#7a6850', fontSize: '0.8rem', marginBottom: '12px' }}>No reviews yet.</p>
                                    ) : (
                                        <ul style={{ listStyle: 'none', margin: '0 0 14px', padding: 0 }}>
                                            {reviews.map((r, idx) => (
                                                <li
                                                    key={r.id != null ? r.id : `${r.username}-${idx}`}
                                                    style={{
                                                        background: 'rgba(245,237,224,0.04)',
                                                        border: '1px solid rgba(200,160,80,0.10)',
                                                        borderRadius: '10px',
                                                        padding: '10px 12px',
                                                        marginBottom: '8px',
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                                        <div>
                                                            <span style={{ fontWeight: 700, color: '#f5ede0', fontSize: '0.82rem' }}>{r.username}</span>
                                                            <span style={{ color: '#c8a050', fontSize: '0.78rem', marginLeft: '8px' }}>
                                                                {'★'.repeat(Math.min(5, r.rating || 0))}
                                                                <span style={{ color: '#5a5040' }}>{'☆'.repeat(Math.max(0, 5 - (r.rating || 0)))}</span>
                                                            </span>
                                                        </div>
                                                        {r.id != null &&
                                                        currentUsername &&
                                                        r.username === currentUsername ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => onDeleteReview(r.id)}
                                                                style={{
                                                                    background: 'transparent',
                                                                    border: 'none',
                                                                    color: '#e8735a',
                                                                    cursor: 'pointer',
                                                                    fontSize: '0.72rem',
                                                                    fontWeight: 700,
                                                                }}
                                                            >
                                                                Delete
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                    <p style={{ margin: '6px 0 0', color: '#c8b898', fontSize: '0.8rem', lineHeight: 1.5 }}>{r.comment}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setWriteReviewOpen(true)}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            padding: '12px 20px',
                                            borderRadius: '14px',
                                            border: '1px solid rgba(200,160,80,0.35)',
                                            background: 'linear-gradient(135deg, rgba(200,160,80,0.14), rgba(122,184,212,0.08))',
                                            color: '#f0d898',
                                            fontWeight: 800,
                                            fontSize: '0.84rem',
                                            fontFamily: 'inherit',
                                            cursor: 'pointer',
                                            boxShadow: '0 8px 28px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06)',
                                            transition: 'transform 0.2s, border-color 0.2s',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-1px)';
                                            e.currentTarget.style.borderColor = 'rgba(240,200,120,0.45)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.borderColor = 'rgba(200,160,80,0.35)';
                                        }}
                                    >
                                        <span
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                width: '34px',
                                                height: '34px',
                                                borderRadius: '10px',
                                                background: 'linear-gradient(145deg, #c8843c, #a86828)',
                                                color: '#1a1208',
                                                fontSize: '1.1rem',
                                            }}
                                            aria-hidden
                                        >
                                            ✎
                                        </span>
                                        Write a review
                                    </button>
                                </div>
                            ) : null}
                        </>
                    )}
                </div>
            </div>

            {writeReviewOpen ? (
                <div
                    role="presentation"
                    onClick={(e) => {
                        e.stopPropagation();
                        setWriteReviewOpen(false);
                    }}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 60,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px 16px',
                        background: 'rgba(6,4,2,0.75)',
                        backdropFilter: 'blur(18px)',
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="write-review-title"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            width: '100%',
                            maxWidth: '440px',
                            maxHeight: 'min(560px, 88vh)',
                            overflow: 'auto',
                            borderRadius: '22px',
                            border: '1px solid rgba(200,160,80,0.24)',
                            background: 'linear-gradient(168deg, rgba(32,28,22,0.98) 0%, rgba(12,10,8,0.99) 55%)',
                            boxShadow: '0 32px 90px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05)',
                            padding: '22px 22px 20px',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: '14px',
                                marginBottom: '16px',
                            }}
                        >
                            <div style={{ minWidth: 0 }}>
                                <div
                                    style={{
                                        fontSize: '0.62rem',
                                        fontWeight: 800,
                                        letterSpacing: '0.14em',
                                        color: '#7ab8d4',
                                        textTransform: 'uppercase',
                                        marginBottom: '6px',
                                    }}
                                >
                                    Your review
                                </div>
                                <h3
                                    id="write-review-title"
                                    style={{
                                        margin: 0,
                                        fontSize: 'clamp(1rem, 3.5vw, 1.2rem)',
                                        fontWeight: 800,
                                        color: '#f5ede0',
                                        letterSpacing: '-0.02em',
                                        lineHeight: 1.25,
                                    }}
                                >
                                    {movie.title}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setWriteReviewOpen(false)}
                                aria-label="Close review form"
                                style={{
                                    flexShrink: 0,
                                    width: '38px',
                                    height: '38px',
                                    borderRadius: '12px',
                                    border: '1px solid rgba(200,160,80,0.2)',
                                    background: 'rgba(245,237,224,0.06)',
                                    color: '#c8b8a0',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontFamily: 'inherit',
                                }}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '18px', height: '18px' }}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleReviewSubmit}>
                            <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#8a7868', lineHeight: 1.55 }}>
                                Rate this title and share a quick take—keep it spoiler-free if you can.
                            </p>

                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#a08060', marginBottom: '10px' }}>Rating</div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }} role="group" aria-label="Star rating">
                                    {[1, 2, 3, 4, 5].map((n) => {
                                        const active = n <= rating;
                                        return (
                                            <button
                                                key={n}
                                                type="button"
                                                onClick={() => setRating(n)}
                                                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                                                aria-pressed={active}
                                                style={{
                                                    width: '46px',
                                                    height: '46px',
                                                    borderRadius: '12px',
                                                    border: `1px solid ${active ? 'rgba(240,192,96,0.5)' : 'rgba(200,160,80,0.14)'}`,
                                                    background: active
                                                        ? 'linear-gradient(145deg, rgba(240,200,120,0.22), rgba(180,120,50,0.1))'
                                                        : 'rgba(245,237,224,0.04)',
                                                    color: active ? '#f0c060' : '#4a4038',
                                                    fontSize: '1.28rem',
                                                    cursor: 'pointer',
                                                    fontFamily: 'inherit',
                                                    lineHeight: 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    transition: 'border-color 0.15s, background 0.15s, color 0.15s',
                                                }}
                                            >
                                                ★
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <label
                                htmlFor="review-comment"
                                style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#a08060', marginBottom: '8px' }}
                            >
                                Review
                            </label>
                            <textarea
                                id="review-comment"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="What did you think? Tone, pacing, performances…"
                                rows={5}
                                style={{
                                    width: '100%',
                                    resize: 'vertical',
                                    minHeight: '120px',
                                    background: 'rgba(8,6,4,0.65)',
                                    border: '1px solid rgba(200,160,80,0.2)',
                                    borderRadius: '14px',
                                    color: '#f5ede0',
                                    padding: '14px 14px',
                                    fontSize: '0.84rem',
                                    fontFamily: 'inherit',
                                    lineHeight: 1.55,
                                    boxSizing: 'border-box',
                                    outline: 'none',
                                }}
                            />

                            <div
                                style={{
                                    display: 'flex',
                                    gap: '10px',
                                    justifyContent: 'flex-end',
                                    marginTop: '18px',
                                    flexWrap: 'wrap',
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setWriteReviewOpen(false)}
                                    style={{
                                        padding: '11px 18px',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(200,160,80,0.22)',
                                        background: 'transparent',
                                        color: '#c8a898',
                                        fontWeight: 700,
                                        fontSize: '0.82rem',
                                        cursor: 'pointer',
                                        fontFamily: 'inherit',
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingReview || !comment.trim()}
                                    style={{
                                        padding: '11px 22px',
                                        borderRadius: '12px',
                                        border: 'none',
                                        cursor: submittingReview ? 'wait' : !comment.trim() ? 'not-allowed' : 'pointer',
                                        background: 'linear-gradient(135deg, #d49840, #c07028)',
                                        color: '#1a1008',
                                        fontWeight: 800,
                                        fontSize: '0.82rem',
                                        fontFamily: 'inherit',
                                        boxShadow: '0 6px 24px rgba(200,120,40,0.35)',
                                        opacity: !comment.trim() ? 0.45 : 1,
                                    }}
                                >
                                    {submittingReview ? 'Posting…' : 'Post review'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}

            {ottModalOpen ? (
                <div
                    role="presentation"
                    onClick={() => {
                        if (!ottPayBusy) setOttModalOpen(false);
                    }}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 85,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px 14px',
                        background: 'rgba(4,2,1,0.72)',
                        backdropFilter: 'blur(22px) saturate(1.15)',
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ott-modal-title"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            width: '100%',
                            maxWidth: '520px',
                            maxHeight: 'min(92vh, 720px)',
                            overflow: 'auto',
                            borderRadius: '24px',
                            border: '1px solid rgba(200,160,80,0.3)',
                            background: 'linear-gradient(175deg, rgba(26,22,18,0.99) 0%, rgba(10,8,6,0.99) 100%)',
                            boxShadow: '0 40px 100px rgba(0,0,0,0.65), 0 0 0 1px rgba(122,184,212,0.12), inset 0 1px 0 rgba(255,255,255,0.05)',
                        }}
                    >
                        <div style={{ position: 'relative', minHeight: 'clamp(200px, 32vw, 260px)', background: '#120e0a' }}>
                            {movie.poster_path ? (
                                <img
                                    src={`${TMDB_POSTER_BASE}${movie.poster_path}`}
                                    alt=""
                                    style={{
                                        width: '100%',
                                        height: 'clamp(200px, 32vw, 260px)',
                                        objectFit: 'cover',
                                        objectPosition: 'center 42%',
                                        display: 'block',
                                        opacity: 0.88,
                                    }}
                                />
                            ) : (
                                <div
                                    style={{
                                        height: 'clamp(200px, 32vw, 260px)',
                                        background: 'linear-gradient(135deg, #2a2420, #1a1410)',
                                    }}
                                />
                            )}
                            <div
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background:
                                        'linear-gradient(to top, rgba(10,8,6,0.98) 0%, rgba(10,8,6,0.5) 45%, rgba(20,16,12,0.25) 100%)',
                                }}
                            />
                            <div
                                style={{
                                    position: 'absolute',
                                    top: '12px',
                                    right: '12px',
                                    display: 'flex',
                                    gap: '8px',
                                    alignItems: 'center',
                                }}
                            >
                                <span
                                    style={{
                                        fontSize: '0.58rem',
                                        fontWeight: 800,
                                        letterSpacing: '0.14em',
                                        textTransform: 'uppercase',
                                        color: '#1a1008',
                                        padding: '5px 10px',
                                        borderRadius: '8px',
                                        background: 'linear-gradient(135deg, #f0c060, #c8843c)',
                                    }}
                                >
                                    Movie night
                                </span>
                                <button
                                    type="button"
                                    disabled={ottPayBusy}
                                    onClick={() => setOttModalOpen(false)}
                                    aria-label="Close"
                                    style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(245,237,224,0.2)',
                                        background: 'rgba(8,6,4,0.65)',
                                        color: '#e8dcc8',
                                        cursor: ottPayBusy ? 'wait' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontFamily: 'inherit',
                                    }}
                                >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '18px', height: '18px' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <div style={{ position: 'absolute', left: '20px', right: '20px', bottom: '16px' }}>
                                <div
                                    style={{
                                        fontSize: '0.62rem',
                                        fontWeight: 800,
                                        letterSpacing: '0.14em',
                                        color: '#7ab8d4',
                                        textTransform: 'uppercase',
                                        marginBottom: '6px',
                                    }}
                                >
                                    OTT bundle
                                </div>
                                <h2
                                    id="ott-modal-title"
                                    style={{
                                        margin: '0 0 8px',
                                        fontSize: 'clamp(1.25rem, 4vw, 1.5rem)',
                                        fontWeight: 900,
                                        color: '#f5ede0',
                                        letterSpacing: '-0.03em',
                                        lineHeight: 1.15,
                                        textShadow: '0 2px 24px rgba(0,0,0,0.6)',
                                    }}
                                >
                                    Watch 32+ OTT with this — only at{' '}
                                    <span style={{ color: '#7ab8d4' }}>₹1199</span>
                                </h2>
                                <p
                                    style={{
                                        margin: 0,
                                        fontSize: '0.8rem',
                                        color: '#b8a898',
                                        lineHeight: 1.45,
                                        maxWidth: '42ch',
                                    }}
                                >
                                    Unlock every partner button for{' '}
                                    <strong style={{ color: '#f0c060' }}>{movie.title}</strong>. Plans from{' '}
                                    <strong style={{ color: '#f0c060' }}>₹399</strong> — pick what fits you.
                                </p>
                            </div>
                        </div>

                        <div style={{ padding: '20px 20px 22px' }}>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
                                    gap: '10px',
                                    marginBottom: '18px',
                                }}
                            >
                                {OTT_PLANS.map((plan) => {
                                    const sel = ottPlanId === plan.id;
                                    return (
                                        <button
                                            key={plan.id}
                                            type="button"
                                            disabled={ottPayBusy}
                                            onClick={() => setOttPlanId(plan.id)}
                                            style={{
                                                padding: '12px 10px',
                                                borderRadius: '14px',
                                                border: sel ? '2px solid rgba(240,192,96,0.65)' : '1px solid rgba(200,160,80,0.2)',
                                                background: sel
                                                    ? 'linear-gradient(160deg, rgba(200,160,80,0.18), rgba(122,184,212,0.08))'
                                                    : 'rgba(245,237,224,0.04)',
                                                cursor: ottPayBusy ? 'wait' : 'pointer',
                                                fontFamily: 'inherit',
                                                textAlign: 'left',
                                                transition: 'border-color 0.15s, background 0.15s',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    fontSize: '0.68rem',
                                                    fontWeight: 800,
                                                    color: sel ? '#f0c060' : '#8a7868',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.06em',
                                                    marginBottom: '4px',
                                                }}
                                            >
                                                {plan.label}
                                            </div>
                                            <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#f5ede0', marginBottom: '4px' }}>
                                                ₹{plan.price}
                                            </div>
                                            <div style={{ fontSize: '0.68rem', color: '#7a6858', fontWeight: 600 }}>{plan.hint}</div>
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                disabled={ottPayBusy}
                                onClick={handleOttProceedPayment}
                                style={{
                                    width: '100%',
                                    padding: '15px 20px',
                                    borderRadius: '14px',
                                    border: 'none',
                                    cursor: ottPayBusy ? 'wait' : 'pointer',
                                    fontFamily: 'inherit',
                                    fontWeight: 800,
                                    fontSize: '0.9rem',
                                    color: '#1a0e08',
                                    background: 'linear-gradient(135deg, #e8b848, #c07028)',
                                    boxShadow: '0 8px 32px rgba(200,120,40,0.35)',
                                }}
                            >
                                {OTT_DUMMY_UNLOCK
                                    ? 'Unlock access (demo — no payment)'
                                    : ottPayBusy
                                      ? 'Opening Razorpay…'
                                      : `Proceed to payment · ₹${(OTT_PLANS.find((x) => x.id === ottPlanId) || OTT_PLANS[2]).price}`}
                            </button>
                            <p
                                style={{
                                    margin: '12px 0 0',
                                    fontSize: '0.72rem',
                                    color: '#6a6058',
                                    lineHeight: 1.5,
                                    textAlign: 'center',
                                }}
                            >
                                {OTT_DUMMY_UNLOCK
                                    ? 'REACT_APP_OTT_DUMMY_UNLOCK is on — streaming buttons unlock without Razorpay.'
                                    : 'Secured by Razorpay. After success, platform buttons in this movie modal unlock for your account on this device.'}
                            </p>
                        </div>
                    </div>
                </div>
            ) : null}

            {showTrailer && details?.trailer?.key ? (
                <div
                    role="presentation"
                    onClick={(e) => {
                        e.stopPropagation();
                        setShowTrailer(false);
                    }}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 200,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px 16px',
                        background: 'rgba(4,2,0,0.94)',
                        backdropFilter: 'blur(12px)',
                    }}
                >
                    <div
                        role="dialog"
                        aria-label="Trailer"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: 'relative',
                            width: '100%',
                            maxWidth: 'min(960px, 92vw)',
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setShowTrailer(false)}
                            style={{
                                position: 'absolute',
                                top: '-44px',
                                right: 0,
                                zIndex: 2,
                                padding: '8px 16px',
                                borderRadius: '50px',
                                border: '1px solid rgba(245,237,224,0.25)',
                                background: 'rgba(12,10,8,0.85)',
                                color: '#f5ede0',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                            }}
                        >
                            Close
                        </button>
                        <div
                            style={{
                                position: 'relative',
                                width: '100%',
                                paddingBottom: '56.25%',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                border: '1px solid rgba(200,160,80,0.2)',
                                boxShadow: '0 24px 80px rgba(0,0,0,0.75)',
                                background: '#000',
                            }}
                        >
                            <iframe
                                title={`Trailer: ${movie.title || 'Movie'}`}
                                src={`https://www.youtube.com/embed/${details.trailer.key}?autoplay=1&rel=0&modestbranding=1`}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    border: 'none',
                                }}
                            />
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
};

export default MovieDetailModal;
