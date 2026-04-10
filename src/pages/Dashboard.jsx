import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { movieService } from '../services/movieService';
import { getStoredUser, clearAuth, persistAuth } from '../services/authService';
import { userMovieService } from '../services/userMovieService';
import { userProfileService } from '../services/userProfileService';
import { reviewService } from '../services/reviewService';
import { reviewerService } from '../services/reviewerService';
import { favoriteReviewerService } from '../services/favoriteReviewerService';
import { useToast } from '../context/ToastContext';
import MovieDetailModal from '../components/dashboard/MovieDetailModal';
import AiMoodSearchModal, { AiMoodSearchTrigger } from '../components/dashboard/AiMoodSearchModal';
import UserProfilePage from './UserProfilePage';
import ReviewerAvatar, { pickReviewerPhotoUrl } from '../components/ReviewerAvatar';
import { BRAND_LOGO_SRC } from '../brand/brandAssets';

const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

/** Resolve TMDB / movie id from GET /review/my item (backend may use different keys). */
function getReviewMovieId(row) {
    if (!row || typeof row !== 'object') return null;
    const raw =
        row.movieId ??
        row.movie_id ??
        row.tmdbId ??
        row.tmdb_id ??
        row.movie?.id ??
        row.movie?.movieId;
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : String(raw);
}

/** Review row id for DELETE /review/{id} (GET /review/my may use id, reviewId, review_id). */
function getReviewEntryId(row) {
    if (!row || typeof row !== 'object') return null;
    const raw = row.id ?? row.reviewId ?? row.review_id;
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : String(raw);
}

const LANGUAGES = [
    { id: 'te', label: 'Telugu', flag: '🎬' },
    { id: 'hi', label: 'Hindi', flag: '🎭' },
    { id: 'ta', label: 'Tamil', flag: '🌟' },
    { id: 'ml', label: 'Malayalam', flag: '🎪' },
    { id: 'kn', label: 'Kannada', flag: '🎨' },
];

async function resolveMoviesFromEntries(entries) {
    if (!entries?.length) return [];
    return Promise.all(
        entries.map(async (e) => {
            try {
                const data = await movieService.getFullMovie(e.movieId);
                const d = data.details || {};
                return {
                    id: e.movieId,
                    title: d.title || `Movie ${e.movieId}`,
                    poster_path: d.poster_path,
                    vote_average: d.vote_average,
                    release_date: d.release_date,
                    overview: d.overview,
                };
            } catch {
                return {
                    id: e.movieId,
                    title: `Movie #${e.movieId}`,
                    poster_path: null,
                    vote_average: 0,
                    release_date: '',
                };
            }
        })
    );
}

/* ── CARD CONFIG ──────────────────────────────────── */
const CARDS_PER_ROW = 6;

/* ── MY REVIEWS (GET /review/my) + DELETE /review/{id} ───────────────────────── */
const MyReviewsPage = ({ items, loading, error, onBack, onOpenMovie, onDeleteReview }) => {
    const [confirmId, setConfirmId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const runDelete = async (reviewId) => {
        setDeletingId(reviewId);
        setConfirmId(null);
        try {
            await onDeleteReview(reviewId);
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="dashboard-subpage" style={{ minHeight: '100dvh', background: '#0c0a08', color: '#f5ede0', paddingTop: 'clamp(76px, 22vw, 88px)', paddingBottom: '60px' }}>
            <div style={{
                position: 'fixed', top: 0, width: '100%', zIndex: 40,
                background: 'rgba(12,10,8,0.92)', backdropFilter: 'blur(24px)',
                borderBottom: '1px solid rgba(200,160,80,0.10)', minHeight: '68px',
                display: 'flex', alignItems: 'center', padding: '12px clamp(12px, 4vw, 2rem)', gap: '16px', flexWrap: 'wrap',
            }}>
                <button
                    type="button"
                    onClick={onBack}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(200,160,80,0.10)',
                        border: '1px solid rgba(200,160,80,0.25)', color: '#c8a050', borderRadius: '50px',
                        padding: '8px 18px', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit',
                    }}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '14px', height: '14px' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                </button>
                <span style={{ fontSize: '1.25rem' }}>📝</span>
                <h1 style={{
                    margin: 0, fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em',
                    background: 'linear-gradient(90deg, #f5ede0 60%, #8fbe8a)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}>My reviews</h1>
                <span style={{ fontSize: '0.8rem', color: '#7a6850', fontWeight: 600 }}>
                    {loading ? 'Loading…' : `${items.length} submitted`}
                </span>
            </div>

            <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px clamp(16px, 4vw, 2rem) 0' }}>
                {error ? (
                    <div style={{ padding: '20px', borderRadius: '16px', background: 'rgba(232,115,90,0.08)', border: '1px solid rgba(232,115,90,0.22)', color: '#e8a090' }}>
                        {error}
                    </div>
                ) : null}
                {loading && !items.length ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(200,160,80,0.2)', borderTopColor: '#c8843c', animation: 'spin 0.8s linear infinite' }} />
                    </div>
                ) : null}
                {!loading && !error && items.length === 0 ? (
                    <p style={{ color: '#7a6850', fontSize: '0.95rem', textAlign: 'center', padding: '40px 16px' }}>
                        You have not submitted any reviews yet. Open a movie and share your take.
                    </p>
                ) : null}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                        gap: 'clamp(14px, 2vw, 20px)',
                    }}
                >
                    {items.map((r) => {
                        const mid = getReviewMovieId(r);
                        const reviewId = getReviewEntryId(r);
                        const title = r._movieTitle || (mid != null ? `Movie #${mid}` : null);
                        const stars = Math.min(5, Math.max(0, Number(r.rating) || 0));
                        const posterBtnStyle = {
                            width: '100%',
                            aspectRatio: '2/3',
                            maxHeight: '240px',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            border: '1px solid rgba(200,160,80,0.22)',
                            padding: 0,
                            cursor: mid != null ? 'pointer' : 'default',
                            background: 'linear-gradient(145deg, #1a1610, #0e0c08)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: 'inherit',
                        };
                        const isBusy = deletingId != null && String(deletingId) === String(reviewId);
                        return (
                            <article
                                key={r._key}
                                style={{
                                    borderRadius: '16px',
                                    border: '1px solid rgba(200,160,80,0.16)',
                                    background: 'linear-gradient(165deg, rgba(26,22,18,0.98), rgba(12,10,8,0.99))',
                                    padding: '14px',
                                    boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    minHeight: 0,
                                    opacity: isBusy ? 0.65 : 1,
                                    transition: 'opacity 0.2s, box-shadow 0.2s',
                                    gridColumn: mid == null ? '1 / -1' : undefined,
                                }}
                            >
                                {mid != null ? (
                                    <>
                                        <div style={{ position: 'relative', marginBottom: '12px' }}>
                                            {reviewId != null ? (
                                                <span
                                                    style={{
                                                        position: 'absolute',
                                                        top: '8px',
                                                        right: '8px',
                                                        zIndex: 1,
                                                        fontSize: '0.6rem',
                                                        fontWeight: 800,
                                                        color: '#e8dcc8',
                                                        background: 'rgba(8,6,4,0.75)',
                                                        backdropFilter: 'blur(6px)',
                                                        padding: '4px 8px',
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(200,160,80,0.2)',
                                                    }}
                                                >
                                                    #{reviewId}
                                                </span>
                                            ) : null}
                                            {r._poster ? (
                                                <button type="button" onClick={() => onOpenMovie(mid)} style={posterBtnStyle}>
                                                    <img src={`${TMDB_POSTER_BASE}${r._poster}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                                </button>
                                            ) : (
                                                <button type="button" onClick={() => onOpenMovie(mid)} style={posterBtnStyle}>
                                                    <div style={{ textAlign: 'center', padding: '12px', color: '#7a6850', fontSize: '0.75rem', fontWeight: 700, lineHeight: 1.35 }}>
                                                        <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '6px' }}>🎬</span>
                                                        ID {mid}
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => onOpenMovie(mid)}
                                            style={{
                                                margin: '0 0 8px',
                                                padding: 0,
                                                border: 'none',
                                                background: 'none',
                                                cursor: 'pointer',
                                                fontSize: '0.95rem',
                                                fontWeight: 800,
                                                color: '#f5ede0',
                                                textAlign: 'left',
                                                fontFamily: 'inherit',
                                                lineHeight: 1.3,
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                            }}
                                        >
                                            {title}
                                        </button>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                                            <span
                                                style={{
                                                    fontSize: '0.62rem',
                                                    fontWeight: 700,
                                                    letterSpacing: '0.05em',
                                                    textTransform: 'uppercase',
                                                    color: '#1a1208',
                                                    background: 'rgba(200,160,80,0.38)',
                                                    border: '1px solid rgba(200,160,80,0.3)',
                                                    borderRadius: '6px',
                                                    padding: '3px 8px',
                                                }}
                                            >
                                                ID {mid}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onOpenMovie(mid)}
                                                style={{
                                                    fontSize: '0.7rem',
                                                    fontWeight: 700,
                                                    color: '#7ab8d4',
                                                    background: 'rgba(122,184,212,0.12)',
                                                    border: '1px solid rgba(122,184,212,0.28)',
                                                    borderRadius: '50px',
                                                    padding: '4px 10px',
                                                    cursor: 'pointer',
                                                    fontFamily: 'inherit',
                                                }}
                                            >
                                                Open movie
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div
                                        style={{
                                            marginBottom: '12px',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            background: 'rgba(232,115,90,0.08)',
                                            border: '1px solid rgba(232,115,90,0.2)',
                                            color: '#c8a090',
                                            fontSize: '0.82rem',
                                        }}
                                    >
                                        This review has no <strong style={{ color: '#f5ede0' }}>movieId</strong> from the API—ask backend to include it on{' '}
                                        <code style={{ color: '#e8c080' }}>GET /review/my</code>.
                                    </div>
                                )}
                                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.1em', color: '#8fbe8a', textTransform: 'uppercase' }}>
                                            Your review
                                        </span>
                                        <span style={{ color: '#c8a050', fontSize: '0.8rem', letterSpacing: '0.06em' }}>
                                            {'★'.repeat(stars)}
                                            <span style={{ color: '#4a4038' }}>{'☆'.repeat(5 - stars)}</span>
                                        </span>
                                    </div>
                                    <p
                                        style={{
                                            margin: 0,
                                            color: '#c8b898',
                                            fontSize: '0.86rem',
                                            lineHeight: 1.55,
                                            flex: 1,
                                            display: '-webkit-box',
                                            WebkitLineClamp: 5,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden',
                                        }}
                                    >
                                        {r.comment || '—'}
                                    </p>

                                    {reviewId != null ? (
                                        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(200,160,80,0.1)' }}>
                                            {confirmId != null && String(confirmId) === String(reviewId) ? (
                                                <div
                                                    style={{
                                                        padding: '12px',
                                                        borderRadius: '12px',
                                                        background: 'rgba(232,115,90,0.08)',
                                                        border: '1px solid rgba(232,115,90,0.22)',
                                                    }}
                                                >
                                                    <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#e8b8a8', fontWeight: 600, lineHeight: 1.45 }}>
                                                        Remove permanently?
                                                    </p>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => setConfirmId(null)}
                                                            style={{
                                                                padding: '6px 12px',
                                                                borderRadius: '8px',
                                                                border: '1px solid rgba(200,160,80,0.28)',
                                                                background: 'transparent',
                                                                color: '#c8a050',
                                                                fontWeight: 700,
                                                                fontSize: '0.76rem',
                                                                cursor: isBusy ? 'default' : 'pointer',
                                                                fontFamily: 'inherit',
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => runDelete(reviewId)}
                                                            style={{
                                                                padding: '6px 14px',
                                                                borderRadius: '8px',
                                                                border: 'none',
                                                                background: 'linear-gradient(135deg, #c84838, #a03028)',
                                                                color: '#fff',
                                                                fontWeight: 800,
                                                                fontSize: '0.76rem',
                                                                cursor: isBusy ? 'wait' : 'pointer',
                                                                fontFamily: 'inherit',
                                                            }}
                                                        >
                                                            {isBusy ? 'Deleting…' : 'Delete'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={isBusy || deletingId != null}
                                                    onClick={() => setConfirmId(reviewId)}
                                                    style={{
                                                        width: '100%',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '6px',
                                                        padding: '8px 12px',
                                                        borderRadius: '10px',
                                                        border: '1px solid rgba(232,115,90,0.32)',
                                                        background: 'rgba(232,115,90,0.08)',
                                                        color: '#e8a090',
                                                        fontWeight: 700,
                                                        fontSize: '0.76rem',
                                                        cursor: 'pointer',
                                                        fontFamily: 'inherit',
                                                    }}
                                                >
                                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '13px', height: '13px' }}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                    Remove review
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <p style={{ margin: '12px 0 0', fontSize: '0.68rem', color: '#5a5048', lineHeight: 1.4 }}>
                                            Include <code style={{ color: '#8a7860' }}>id</code> on <code style={{ color: '#8a7860' }}>GET /review/my</code> to enable delete.
                                        </p>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

/* ── ALL MOVIES PAGE ──────────────────────────────────── */
const AllMoviesPage = ({ label, emoji, accent, movies, onMovieClick, onBack }) => (
    <div className="dashboard-subpage" style={{ minHeight: '100dvh', background: '#0c0a08', color: '#f5ede0', paddingTop: 'clamp(76px, 22vw, 88px)', paddingBottom: '60px' }}>
        {/* Back header */}
        <div style={{
            position: 'fixed', top: 0, width: '100%', zIndex: 40,
            background: 'rgba(12,10,8,0.90)', backdropFilter: 'blur(24px)',
            borderBottom: '1px solid rgba(200,160,80,0.10)', minHeight: '68px',
            display: 'flex', alignItems: 'center', padding: '0 clamp(12px, 4vw, 2rem)', gap: '16px', flexWrap: 'wrap',
        }}>
            <button
                onClick={onBack}
                style={{
                    display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(200,160,80,0.10)',
                    border: '1px solid rgba(200,160,80,0.25)', color: '#c8a050', borderRadius: '50px',
                    padding: '8px 18px', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', fontFamily: 'inherit', transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(200,160,80,0.20)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(200,160,80,0.10)'}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '14px', height: '14px' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                Back
            </button>
            <span style={{ fontSize: '1.25rem' }}>{emoji}</span>
            <h1 style={{
                margin: 0, fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em',
                background: `linear-gradient(90deg, #f5ede0 60%, ${accent})`,
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>{label}</h1>
            <span style={{ fontSize: '0.8rem', color: '#7a6850', fontWeight: 600 }}>({movies.length} titles)</span>
        </div>

        <div style={{ padding: '24px clamp(12px, 4vw, 2rem) 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 150px), 1fr))', gap: '18px' }}>
            {movies.map(movie => (
                <MovieCard key={movie.id} movie={movie} onClick={() => onMovieClick(movie)} />
            ))}
        </div>
    </div>
);

/* ── DASHBOARD (mode: user | reviewer — same catalog, different layout & access) ── */
const Dashboard = ({ mode = 'user' }) => {
    const navigate = useNavigate();
    const toast = useToast();
    const isReviewerMode = mode === 'reviewer';
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [popular, setPopular] = useState([]);
    const [topRated, setTopRated] = useState([]);
    const [trending, setTrending] = useState([]);
    const [langMovies, setLangMovies] = useState([]);
    const [selectedLang, setSelectedLang] = useState('te');
    const [langLoading, setLangLoading] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    const [aiMoodModalOpen, setAiMoodModalOpen] = useState(false);

    const [selectedMovie, setSelectedMovie] = useState(null);
    const [movieDetails, setMovieDetails] = useState(null);
    const [modalLoading, setModalLoading] = useState(false);

    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [userMenuScrollable, setUserMenuScrollable] = useState(false);
    const userMenuRef = useRef(null);
    const userMenuPanelRef = useRef(null);
    const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

    const [favoriteMovieIds, setFavoriteMovieIds] = useState([]);
    const [wishlistMovieIds, setWishlistMovieIds] = useState([]);
    const [listsBusy, setListsBusy] = useState(false);
    const [modalReviews, setModalReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [weeklySuggestedIds, setWeeklySuggestedIds] = useState([]);
    const [allTimeSuggestedIds, setAllTimeSuggestedIds] = useState([]);
    /** null | 'week-add' | 'week-remove' | 'all-add' | 'all-remove' */
    const [suggestionPending, setSuggestionPending] = useState(null);
    const [suggestionListsLoading, setSuggestionListsLoading] = useState(false);
    const [suggestionListsError, setSuggestionListsError] = useState('');
    const [myReviewsOpen, setMyReviewsOpen] = useState(false);
    const [myReviews, setMyReviews] = useState({ loading: false, items: [], error: '' });
    const [profilePageOpen, setProfilePageOpen] = useState(false);
    const [profileRevision, setProfileRevision] = useState(0);
    const [reviewerStrip, setReviewerStrip] = useState({ loading: true, items: [], error: '' });

    // "See All" tab state
    const [seeAllTab, setSeeAllTab] = useState(null); // { label, emoji, accent, movies }

    const session = getStoredUser();
    const displayName = session?.username || 'Guest';
    const displayId = session?.userId ?? '—';

    const refreshUserLists = useCallback(async () => {
        if (!getStoredUser()?.token) return;
        try {
            const [fav, wish] = await Promise.all([
                userMovieService.getFavorites(),
                userMovieService.getWishlist(),
            ]);
            setFavoriteMovieIds((fav || []).map((x) => x.movieId));
            setWishlistMovieIds((wish || []).map((x) => x.movieId));
        } catch (e) {
            console.error(e);
        }
    }, []);

    const loadReviewsForMovie = useCallback(async (movieId) => {
        if (!getStoredUser()?.token) return;
        setReviewsLoading(true);
        try {
            const list = await reviewService.getReviews(movieId);
            setModalReviews(Array.isArray(list) ? list : []);
        } catch {
            setModalReviews([]);
        } finally {
            setReviewsLoading(false);
        }
    }, []);

    const refreshMyReviews = useCallback(async () => {
        if (!getStoredUser()?.token) return;
        setMyReviews((s) => ({ ...s, loading: true, error: '' }));
        try {
            const raw = await reviewService.getMyReviews();
            const list = Array.isArray(raw) ? raw : [];
            const enriched = await Promise.all(
                list.map(async (r, idx) => {
                    const mid = getReviewMovieId(r);
                    const rid = getReviewEntryId(r);
                    const _key = rid != null ? `rev-${rid}` : mid != null ? `m-${mid}-${idx}` : `r-${idx}`;
                    if (mid == null) return { ...r, _key };
                    try {
                        const data = await movieService.getFullMovie(mid);
                        const d = data.details || {};
                        return {
                            ...r,
                            movieId: mid,
                            _movieTitle: d.title || `Movie #${mid}`,
                            _poster: d.poster_path || null,
                            _key,
                        };
                    } catch {
                        return { ...r, movieId: mid, _movieTitle: `Movie #${mid}`, _poster: null, _key };
                    }
                })
            );
            setMyReviews({ loading: false, items: enriched, error: '' });
        } catch (e) {
            setMyReviews({ loading: false, items: [], error: e.message || 'Failed to load your reviews' });
        }
    }, []);

    useEffect(() => {
        if (!getStoredUser()?.token) {
            navigate('/login', { replace: true });
        }
    }, [navigate]);

    useEffect(() => {
        const s = getStoredUser();
        if (!s?.token) return;
        const r = String(s.role || '').toUpperCase();
        if (mode === 'user' && r === 'REVIEWER') {
            navigate('/reviewer', { replace: true });
        }
        if (mode === 'reviewer' && r !== 'REVIEWER') {
            navigate('/dashboard', { replace: true });
        }
    }, [mode, navigate]);

    useEffect(() => {
        refreshUserLists();
    }, [refreshUserLists]);

    useEffect(() => {
        refreshMyReviews();
    }, [refreshMyReviews]);

    useEffect(() => {
        const syncProfile = async () => {
            if (!getStoredUser()?.token) return;
            try {
                const data = await userProfileService.getProfile();
                const s = getStoredUser();
                if (!s?.token) return;
                const u = data.username ?? data.userName;
                let ph;
                if (typeof data.profilePhoto === 'string') ph = data.profilePhoto.trim();
                else if (typeof data.profile_photo === 'string') ph = data.profile_photo.trim();
                /* Reviewer headshots live on GET /reviewer/{id}, not always on /user/profile */
                if (String(s.role || '').toUpperCase() === 'REVIEWER' && s.userId) {
                    try {
                        const rev = await reviewerService.getReviewerProfile(s.userId);
                        if (rev && typeof rev === 'object') {
                            const rph = rev.profilePhoto ?? rev.profile_photo;
                            if (typeof rph === 'string' && rph.trim()) ph = rph.trim();
                        }
                    } catch {
                        /* keep ph from user profile */
                    }
                }
                if (!u && ph === undefined) return;
                const em = data.email ?? data.userEmail;
                persistAuth({
                    token: s.token,
                    role: s.role,
                    userId: s.userId,
                    ...(u ? { username: u } : {}),
                    ...(ph !== undefined ? { profilePhoto: ph } : {}),
                    ...(typeof em === 'string' && em.trim() ? { email: em.trim() } : {}),
                });
                setProfileRevision((x) => x + 1);
            } catch {
                /* optional: endpoint or role may differ */
            }
        };
        syncProfile();
    }, []);

    /** GET /reviewer/suggest/week + /all-time — JSON number arrays per API spec. Returns lists or null on failure. */
    const syncSuggestionListsFromApi = useCallback(async () => {
        if (!getStoredUser()?.token) return null;
        setSuggestionListsLoading(true);
        setSuggestionListsError('');
        try {
            const lists = await reviewerService.fetchMySuggestionIdLists();
            setWeeklySuggestedIds(lists.weekly);
            setAllTimeSuggestedIds(lists.allTime);
            return lists;
        } catch (e) {
            const msg = e?.message || 'Could not load suggestion lists';
            setSuggestionListsError(msg);
            console.error(e);
            return null;
        } finally {
            setSuggestionListsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isReviewerMode || !session?.userId) return;
        syncSuggestionListsFromApi();
    }, [isReviewerMode, session?.userId, syncSuggestionListsFromApi]);

    const loadReviewerStrip = useCallback(async () => {
        if (!getStoredUser()?.token || isReviewerMode) {
            setReviewerStrip({ loading: false, items: [], error: '' });
            return;
        }
        setReviewerStrip((s) => ({ ...s, loading: true, error: '' }));
        try {
            const [fav, all] = await Promise.all([
                favoriteReviewerService.getFavorites(),
                reviewerService.getAllReviewers(),
            ]);
            const favList = Array.isArray(fav) ? fav : [];
            const allList = Array.isArray(all) ? all : [];
            const favIds = new Set(favList.map((f) => String(f.id)));
            const others = allList.filter((r) => r != null && !favIds.has(String(r.id)));
            const items = [
                ...favList.map((r) => ({ ...r, _stripFavorite: true })),
                ...others.map((r) => ({ ...r, _stripFavorite: false })),
            ];
            setReviewerStrip({ loading: false, items, error: '' });
        } catch (e) {
            setReviewerStrip({ loading: false, items: [], error: e.message || 'Could not load reviewers' });
        }
    }, [isReviewerMode]);

    useEffect(() => {
        loadReviewerStrip();
    }, [loadReviewerStrip]);

    const handleStripAddFavorite = useCallback(
        async (reviewerId) => {
            try {
                await favoriteReviewerService.addFavorite(reviewerId);
                await loadReviewerStrip();
            } catch (e) {
                toast.error(e.message || 'Could not add favorite');
            }
        },
        [loadReviewerStrip, toast]
    );

    const handleStripRemoveFavorite = useCallback(
        async (reviewerId) => {
            try {
                await favoriteReviewerService.removeFavorite(reviewerId);
                await loadReviewerStrip();
                toast.success('Reviewer removed from favorites');
            } catch (e) {
                toast.error(e.message || 'Could not remove favorite');
            }
        },
        [loadReviewerStrip, toast]
    );

    useEffect(() => {
        const fetchAllMovies = async () => {
            try {
                setLoading(true);
                const [popRes, topRes, trendRes, langRes] = await Promise.all([
                    movieService.getPopularMovies(),
                    movieService.getTopRatedMovies(),
                    movieService.getTrendingMovies(),
                    movieService.getMoviesByLanguage('te'),
                ]);
                setPopular(popRes.results || []);
                setTopRated(topRes.results || []);
                setTrending(trendRes.results || []);
                setLangMovies(langRes.results || []);
            } catch (err) {
                setError('Failed to fetch movies. Ensure the backend (localhost:8080) is running.');
            } finally {
                setLoading(false);
            }
        };
        fetchAllMovies();
    }, []);

    useEffect(() => {
        if (loading) return;
        const fetchLang = async () => {
            setLangLoading(true);
            try {
                const res = await movieService.getMoviesByLanguage(selectedLang);
                setLangMovies(res.results || []);
            } catch (e) { console.error(e); }
            finally { setLangLoading(false); }
        };
        fetchLang();
    }, [selectedLang]);

    useEffect(() => {
        if (!searchQuery.trim()) { setSearchResults([]); return; }
        const delay = setTimeout(async () => {
            setIsSearching(true);
            try {
                const res = await movieService.searchMovies(searchQuery);
                setSearchResults(res.results || []);
            } catch (e) { console.error(e); }
            finally { setIsSearching(false); }
        }, 500);
        return () => clearTimeout(delay);
    }, [searchQuery]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!signOutConfirmOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setSignOutConfirmOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [signOutConfirmOpen]);

    const openModal = async (movie) => {
        setSelectedMovie(movie);
        setModalLoading(true);
        setModalReviews([]);
        try {
            const data = await movieService.getFullMovie(movie.id);
            setMovieDetails({
                details: data.details || movie,
                trailer: data.trailers?.results?.find(t => t.type === 'Trailer' && t.site === 'YouTube') || null,
                providers: data.providers?.results?.IN?.flatrate || data.providers?.results?.US?.flatrate || [],
            });
        } catch (e) { console.error(e); }
        finally { setModalLoading(false); }
        if (getStoredUser()?.token) {
            loadReviewsForMovie(movie.id);
        }
    };

    const closeModal = () => {
        setSelectedMovie(null);
        setMovieDetails(null);
        setModalReviews([]);
    };

    const handleToggleFavorite = async () => {
        if (!selectedMovie) return;
        const id = selectedMovie.id;
        setListsBusy(true);
        try {
            if (favoriteMovieIds.includes(id)) {
                await userMovieService.removeMovie(id);
                setFavoriteMovieIds((prev) => prev.filter((x) => x !== id));
            } else {
                await userMovieService.addMovie(id, 'FAVORITE');
                setFavoriteMovieIds((prev) => [...prev, id]);
            }
        } catch (e) {
            toast.error(e.message || 'Could not update favourites');
        } finally {
            setListsBusy(false);
        }
    };

    const handleToggleWishlist = async () => {
        if (!selectedMovie) return;
        const id = selectedMovie.id;
        setListsBusy(true);
        try {
            if (wishlistMovieIds.includes(id)) {
                await userMovieService.removeMovie(id);
                setWishlistMovieIds((prev) => prev.filter((x) => x !== id));
            } else {
                await userMovieService.addMovie(id, 'WISHLIST');
                setWishlistMovieIds((prev) => [...prev, id]);
            }
        } catch (e) {
            toast.error(e.message || 'Could not update wishlist');
        } finally {
            setListsBusy(false);
        }
    };

    const handleAddReview = async ({ rating, comment }) => {
        if (!selectedMovie) return;
        await reviewService.addReview({ movieId: selectedMovie.id, rating, comment });
        await loadReviewsForMovie(selectedMovie.id);
        await refreshMyReviews();
    };

    const handleDeleteReview = async (reviewId) => {
        try {
            await reviewService.deleteReview(reviewId);
            if (selectedMovie) await loadReviewsForMovie(selectedMovie.id);
            await refreshMyReviews();
        } catch (e) {
            toast.error(e.message || 'Could not delete review');
            throw e;
        }
    };

    const handleSuggestWeek = async () => {
        if (!selectedMovie || !isReviewerMode) return;
        setSuggestionPending('week-add');
        try {
            const msg = await reviewerService.suggestWeek(selectedMovie.id);
            toast.success(msg || 'Added to this week’s picks');
            await syncSuggestionListsFromApi();
        } catch (e) {
            toast.error(e.message || 'Could not add to weekly picks');
        } finally {
            setSuggestionPending(null);
        }
    };

    const handleSuggestAllTime = async () => {
        if (!selectedMovie || !isReviewerMode) return;
        setSuggestionPending('all-add');
        try {
            const msg = await reviewerService.suggestAllTime(selectedMovie.id);
            toast.success(msg || 'Added to all-time hall');
            await syncSuggestionListsFromApi();
        } catch (e) {
            toast.error(e.message || 'Could not add to all-time list');
        } finally {
            setSuggestionPending(null);
        }
    };

    const handleUnsuggestWeek = async () => {
        if (!selectedMovie || !isReviewerMode) return;
        setSuggestionPending('week-remove');
        try {
            const msg = await reviewerService.unsuggestWeek(selectedMovie.id);
            toast.success(msg || 'Removed from this week’s picks');
            await syncSuggestionListsFromApi();
        } catch (e) {
            toast.error(e.message || 'Could not remove from weekly picks');
        } finally {
            setSuggestionPending(null);
        }
    };

    const handleUnsuggestAllTime = async () => {
        if (!selectedMovie || !isReviewerMode) return;
        setSuggestionPending('all-remove');
        try {
            const msg = await reviewerService.unsuggestAllTime(selectedMovie.id);
            toast.success(msg || 'Removed from all-time hall');
            await syncSuggestionListsFromApi();
        } catch (e) {
            toast.error(e.message || 'Could not remove from all-time list');
        } finally {
            setSuggestionPending(null);
        }
    };

    /* ── See All handler ── */
    const openSeeAll = (label, emoji, accent, movies) => {
        setSeeAllTab({ label, emoji, accent, movies });
    };

    const openWishlistPage = async () => {
        setUserMenuOpen(false);
        try {
            const list = await userMovieService.getWishlist();
            const movies = await resolveMoviesFromEntries(list);
            openSeeAll('My Wishlist', '💌', '#e8735a', movies);
        } catch (e) {
            toast.error(e.message || 'Could not load wishlist');
        }
    };

    const openFavoritesPage = async () => {
        setUserMenuOpen(false);
        try {
            const list = await userMovieService.getFavorites();
            const movies = await resolveMoviesFromEntries(list);
            openSeeAll('My Favourites', '⭐', '#f0c060', movies);
        } catch (e) {
            toast.error(e.message || 'Could not load favourites');
        }
    };

    const openMyReviewsPage = () => {
        setUserMenuOpen(false);
        setSeeAllTab(null);
        setProfilePageOpen(false);
        setMyReviewsOpen(true);
        refreshMyReviews();
    };

    const openWeeklySuggestionsPage = async () => {
        setUserMenuOpen(false);
        setMyReviewsOpen(false);
        setProfilePageOpen(false);
        if (!getStoredUser()?.token) {
            toast.info('Sign in to load your picks.');
            return;
        }
        const lists = await syncSuggestionListsFromApi();
        if (!lists) {
            toast.error('Could not load weekly picks. Check reviewer access (403) or API connection.');
            return;
        }
        try {
            const entries = lists.weekly.map((movieId) => ({ movieId }));
            const movies = await resolveMoviesFromEntries(entries);
            openSeeAll("This week's picks", '📅', '#7ab8d4', movies);
        } catch (e) {
            toast.error(e.message || 'Could not resolve movie details');
        }
    };

    const openAllTimeSuggestionsPage = async () => {
        setUserMenuOpen(false);
        setMyReviewsOpen(false);
        setProfilePageOpen(false);
        if (!getStoredUser()?.token) {
            toast.info('Sign in to load your picks.');
            return;
        }
        const lists = await syncSuggestionListsFromApi();
        if (!lists) {
            toast.error('Could not load all-time picks. Check reviewer access (403) or API connection.');
            return;
        }
        try {
            const entries = lists.allTime.map((movieId) => ({ movieId }));
            const movies = await resolveMoviesFromEntries(entries);
            openSeeAll('All-time hall', '🏆', '#d4a050', movies);
        } catch (e) {
            toast.error(e.message || 'Could not resolve movie details');
        }
    };

    const openProfilePage = () => {
        setUserMenuOpen(false);
        setSeeAllTab(null);
        setMyReviewsOpen(false);
        setProfilePageOpen(true);
    };

    const openMovieFromMyReview = (movie) => {
        setMyReviewsOpen(false);
        setTimeout(() => openModal(movie), 50);
    };

    const menuItems = [
        {
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
            label: 'My profile',
            sub: 'Photo & display name',
            color: '#d4a060',
            onClick: openProfilePage,
        },
        { icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />, label: 'Wishlist', sub: `${wishlistMovieIds.length} saved`, color: '#e8735a', onClick: openWishlistPage },
        { icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />, label: 'Favourites', sub: `${favoriteMovieIds.length} saved`, color: '#f0c060', onClick: openFavoritesPage },
        {
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 8h10M7 12h6m-6 4h10M5 4h14a2 2 0 012 2v14l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2z" />,
            label: 'My reviews',
            sub: myReviews.loading ? 'Loading…' : `${myReviews.items.length} submitted`,
            color: '#8fbe8a',
            onClick: openMyReviewsPage,
        },
    ];

    if (isReviewerMode) {
        menuItems.push({
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
            label: "This week's picks",
            sub: `${weeklySuggestedIds.length} in weekly spotlight`,
            color: '#7ab8d4',
            onClick: openWeeklySuggestionsPage,
        });
        menuItems.push({
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />,
            label: 'All-time hall',
            sub: `${allTimeSuggestedIds.length} evergreen picks`,
            color: '#d4a050',
            onClick: openAllTimeSuggestionsPage,
        });
    }

    useLayoutEffect(() => {
        if (!userMenuOpen) {
            setUserMenuScrollable(false);
            return undefined;
        }
        const el = userMenuPanelRef.current;
        if (!el) return undefined;

        const measure = () => {
            const tol = 2;
            setUserMenuScrollable(el.scrollHeight > el.clientHeight + tol);
        };

        measure();
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
        ro?.observe(el);
        window.addEventListener('resize', measure);
        const raf = requestAnimationFrame(measure);
        return () => {
            ro?.disconnect();
            window.removeEventListener('resize', measure);
            cancelAnimationFrame(raf);
        };
    }, [
        userMenuOpen,
        isReviewerMode,
        wishlistMovieIds.length,
        favoriteMovieIds.length,
        myReviews.loading,
        myReviews.items.length,
        weeklySuggestedIds.length,
        allTimeSuggestedIds.length,
        profileRevision,
        displayName,
    ]);

    /* ── User profile (GET/PUT /user/profile) ── */
    if (profilePageOpen) {
        return (
            <>
                <UserProfilePage
                    isReviewer={Boolean(isReviewerMode)}
                    onBack={() => setProfilePageOpen(false)}
                    onSaved={() => {
                        setProfileRevision((x) => x + 1);
                        setProfilePageOpen(false);
                    }}
                />
                <style>{globalStyles}</style>
            </>
        );
    }

    /* ── My reviews full page ── */
    if (myReviewsOpen) {
        return (
            <>
                <MyReviewsPage
                    items={myReviews.items}
                    loading={myReviews.loading}
                    error={myReviews.error}
                    onBack={() => setMyReviewsOpen(false)}
                    onDeleteReview={handleDeleteReview}
                    onOpenMovie={(mid) => {
                        const row = myReviews.items.find((x) => {
                            const id = getReviewMovieId(x);
                            return id != null && String(id) === String(mid);
                        });
                        openMovieFromMyReview({
                            id: mid,
                            title: row?._movieTitle || `Movie #${mid}`,
                            poster_path: row?._poster,
                            vote_average: 0,
                            release_date: '',
                        });
                    }}
                />
                {selectedMovie && (
                    <MovieDetailModal
                        movie={selectedMovie}
                        details={movieDetails}
                        loading={modalLoading}
                        onClose={closeModal}
                        isFavorite={favoriteMovieIds.includes(selectedMovie.id)}
                        isWishlist={wishlistMovieIds.includes(selectedMovie.id)}
                        listsBusy={listsBusy}
                        onToggleFavorite={handleToggleFavorite}
                        onToggleWishlist={handleToggleWishlist}
                        reviews={modalReviews}
                        reviewsLoading={reviewsLoading}
                        onAddReview={handleAddReview}
                        onDeleteReview={handleDeleteReview}
                        currentUsername={session?.username || ''}
                        isLoggedIn={Boolean(session?.token)}
                        isReviewer={isReviewerMode}
                        weeklySuggestedIds={weeklySuggestedIds}
                        allTimeSuggestedIds={allTimeSuggestedIds}
                        onSuggestWeek={handleSuggestWeek}
                        onSuggestAllTime={handleSuggestAllTime}
                        onUnsuggestWeek={handleUnsuggestWeek}
                        onUnsuggestAllTime={handleUnsuggestAllTime}
                        suggestionPending={suggestionPending}
                        suggestionListsLoading={suggestionListsLoading}
                        suggestionListsError={suggestionListsError}
                    />
                )}
                <style>{globalStyles}</style>
            </>
        );
    }

    /* ── If See All tab is open, render it ── */
    if (seeAllTab) {
        return (
            <>
                <AllMoviesPage
                    label={seeAllTab.label}
                    emoji={seeAllTab.emoji}
                    accent={seeAllTab.accent}
                    movies={seeAllTab.movies}
                    onMovieClick={(movie) => {
                        setSeeAllTab(null); // go back to dashboard
                        setTimeout(() => openModal(movie), 50);
                    }}
                    onBack={() => setSeeAllTab(null)}
                />
                {selectedMovie && (
                    <MovieDetailModal
                        movie={selectedMovie}
                        details={movieDetails}
                        loading={modalLoading}
                        onClose={closeModal}
                        isFavorite={favoriteMovieIds.includes(selectedMovie.id)}
                        isWishlist={wishlistMovieIds.includes(selectedMovie.id)}
                        listsBusy={listsBusy}
                        onToggleFavorite={handleToggleFavorite}
                        onToggleWishlist={handleToggleWishlist}
                        reviews={modalReviews}
                        reviewsLoading={reviewsLoading}
                        onAddReview={handleAddReview}
                        onDeleteReview={handleDeleteReview}
                        currentUsername={session?.username || ''}
                        isLoggedIn={Boolean(session?.token)}
                        isReviewer={isReviewerMode}
                        weeklySuggestedIds={weeklySuggestedIds}
                        allTimeSuggestedIds={allTimeSuggestedIds}
                        onSuggestWeek={handleSuggestWeek}
                        onSuggestAllTime={handleSuggestAllTime}
                        onUnsuggestWeek={handleUnsuggestWeek}
                        onUnsuggestAllTime={handleUnsuggestAllTime}
                        suggestionPending={suggestionPending}
                        suggestionListsLoading={suggestionListsLoading}
                        suggestionListsError={suggestionListsError}
                    />
                )}
                <style>{globalStyles}</style>
            </>
        );
    }

    return (
        <div className="min-h-screen text-white font-sans relative overflow-x-hidden" style={{ background: '#0c0a08', fontFamily: "'DM Sans', sans-serif" }}>

            {/* Ambient BG */}
            <div style={{
                position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
                background: 'radial-gradient(ellipse 80% 60% at 20% 0%, rgba(180,120,60,0.10) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 100%, rgba(60,120,100,0.08) 0%, transparent 70%)'
            }} />

            {/* ═══════════════ NAVBAR ═══════════════ */}
            <header style={{
                position: 'fixed', top: 0, width: '100%', zIndex: 40,
                background: 'rgba(8,6,4,0.75)',
                backdropFilter: 'blur(32px) saturate(1.8)',
                WebkitBackdropFilter: 'blur(32px) saturate(1.8)',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}>
                {/* thin gold accent line at very top */}
                <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent 0%, #c8843c 30%, #f0c060 50%, #c8843c 70%, transparent 100%)', opacity: 0.7 }} />

                <div
                    className="dashboard-nav-inner"
                    style={{
                        maxWidth: '1600px',
                        margin: '0 auto',
                        padding: '0 clamp(12px, 4vw, 2rem)',
                        minHeight: '72px',
                        height: 'auto',
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, auto) minmax(0, 1fr) minmax(0, auto)',
                        alignItems: 'center',
                        gap: 'clamp(10px, 2vw, 2rem)',
                        paddingTop: '10px',
                        paddingBottom: '10px',
                    }}
                >

                    {/* ── LEFT: Logo + wordmark ── */}
                    <div
                        className="wm-brand"
                        style={{ cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    >
                        <img
                            className="wm-brand__logo wm-brand__logo--dashboard"
                            src={BRAND_LOGO_SRC}
                            alt="Weekend Mate"
                            width={44}
                            height={44}
                            decoding="async"
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', minWidth: 0 }}>
                            <span className="wm-brand__wordmark wm-brand__wordmark--dashboard">
                                <span className="wm-brand__weekend">Weekend</span>
                                <span className="wm-brand__mate"> Mate</span>
                            </span>
                            {isReviewerMode ? (
                                <span style={{
                                    fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase',
                                    color: '#1a1208', background: 'linear-gradient(135deg, #7ab8d4, #5a98b4)', padding: '4px 10px', borderRadius: '50px',
                                }}>Reviewer</span>
                            ) : null}
                        </div>
                    </div>

                    {/* ── CENTER: Search (~30% narrower max width than before; height comfortable) ── */}
                    <div className="dashboard-nav-search" style={{ position: 'relative', width: '100%', maxWidth: 'min(644px, 100%)', minWidth: 0, justifySelf: 'center' }}>
                        <div
                            className="dashboard-search-shell"
                            style={{
                                position: 'relative',
                                background: 'linear-gradient(145deg, rgba(245,237,224,0.07) 0%, rgba(18,14,10,0.55) 100%)',
                                border: `1px solid ${isReviewerMode ? 'rgba(122,184,212,0.28)' : 'rgba(200,160,80,0.28)'}`,
                                borderRadius: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                transition: 'border-color 0.25s, box-shadow 0.25s',
                                overflow: 'hidden',
                                boxShadow: 'inset 0 1px 0 rgba(255,245,230,0.06), 0 4px 20px rgba(0,0,0,0.25)',
                            }}
                            onFocusCapture={(e) => {
                                const el = e.currentTarget;
                                if (isReviewerMode) {
                                    el.style.borderColor = 'rgba(122,184,212,0.65)';
                                    el.style.boxShadow = '0 0 0 3px rgba(122,184,212,0.15), 0 12px 32px rgba(0,0,0,0.45)';
                                } else {
                                    el.style.borderColor = 'rgba(200,160,80,0.6)';
                                    el.style.boxShadow = '0 0 0 3px rgba(200,132,60,0.14), 0 12px 32px rgba(0,0,0,0.45)';
                                }
                            }}
                            onBlurCapture={(e) => {
                                const el = e.currentTarget;
                                el.style.borderColor = isReviewerMode ? 'rgba(122,184,212,0.28)' : 'rgba(200,160,80,0.28)';
                                el.style.boxShadow = 'inset 0 1px 0 rgba(255,245,230,0.06), 0 4px 20px rgba(0,0,0,0.25)';
                            }}
                        >
                            <svg style={{ position: 'absolute', left: '16px', opacity: 0.5, width: '18px', height: '18px', flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke={isReviewerMode ? '#7ab8d4' : '#c8a050'}>
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search movies, genres, cast…"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="dashboard-search-input"
                                style={{
                                    width: '100%',
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#f5ede0',
                                    padding: '12px 46px 12px 44px',
                                    fontSize: '0.88rem',
                                    outline: 'none',
                                    fontFamily: "'DM Sans', sans-serif",
                                    boxSizing: 'border-box',
                                    letterSpacing: '0.02em',
                                    fontWeight: 500,
                                }}
                            />
                            {!searchQuery && (
                                <div style={{ position: 'absolute', right: '12px', display: 'flex', alignItems: 'center', gap: '3px', opacity: 0.32, pointerEvents: 'none' }}>
                                    <kbd style={{ fontSize: '0.6rem', fontFamily: "'DM Sans', sans-serif", background: 'rgba(200,160,80,0.12)', border: '1px solid rgba(200,160,80,0.22)', borderRadius: '5px', padding: '3px 6px', color: '#b8a078' }}>⌘</kbd>
                                    <kbd style={{ fontSize: '0.6rem', fontFamily: "'DM Sans', sans-serif", background: 'rgba(200,160,80,0.12)', border: '1px solid rgba(200,160,80,0.22)', borderRadius: '5px', padding: '3px 6px', color: '#b8a078' }}>K</kbd>
                                </div>
                            )}
                            {isSearching && (
                                <div style={{ position: 'absolute', right: '14px', width: '16px', height: '16px', border: '2px solid rgba(200,160,80,0.25)', borderTopColor: isReviewerMode ? '#7ab8d4' : '#c8843c', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                            )}
                        </div>
                    </div>

                    {/* ── RIGHT: User menu ── */}
                    <div className="dashboard-nav-user" style={{ display: 'flex', justifyContent: 'flex-end', minWidth: 0 }}>
                        <div ref={userMenuRef} style={{ position: 'relative' }}>
                            {/* Avatar button */}
                            <button
                                onClick={() => setUserMenuOpen(v => !v)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '10px',
                                    background: userMenuOpen ? 'rgba(200,132,60,0.18)' : 'rgba(245,237,224,0.05)',
                                    border: `1px solid ${userMenuOpen ? 'rgba(200,160,80,0.55)' : 'rgba(200,160,80,0.18)'}`,
                                    borderRadius: '50px', padding: '6px 14px 6px 6px',
                                    cursor: 'pointer', transition: 'all 0.22s', fontFamily: 'inherit',
                                }}
                                onMouseEnter={e => { if (!userMenuOpen) { e.currentTarget.style.background = 'rgba(200,132,60,0.12)'; e.currentTarget.style.borderColor = 'rgba(200,160,80,0.40)'; }}}
                                onMouseLeave={e => { if (!userMenuOpen) { e.currentTarget.style.background = 'rgba(245,237,224,0.05)'; e.currentTarget.style.borderColor = 'rgba(200,160,80,0.18)'; }}}
                            >
                                <ReviewerAvatar
                                    key={`nav-${profileRevision}-${session?.profilePhoto || ''}`}
                                    reviewer={{ username: displayName, profilePhoto: session?.profilePhoto }}
                                    size={32}
                                />
                                <div className="dashboard-user-meta" style={{ textAlign: 'left', minWidth: 0 }}>
                                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f5ede0', lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>{displayName}</div>
                                    <div className="dashboard-user-sub" style={{ fontSize: '0.62rem', color: '#c8a050', marginTop: '2px', fontWeight: 600 }}>
                                        {isReviewerMode ? 'Reviewer' : 'Member'} · ID {displayId}
                                    </div>
                                </div>
                                {/* Chevron */}
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '13px', height: '13px', color: '#7a6850', marginLeft: '2px', transition: 'transform 0.2s', transform: userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {/* Dropdown */}
                            {userMenuOpen && (
                                <div
                                    ref={userMenuPanelRef}
                                    className={`dashboard-user-menu-panel${userMenuScrollable ? ' dashboard-user-menu-panel--scrollable' : ''}`}
                                    style={{
                                        position: 'absolute',
                                        top: 'calc(100% + 10px)',
                                        right: 0,
                                        borderRadius: '20px',
                                        padding: '10px',
                                        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
                                        zIndex: 100,
                                        animation: 'menuSlideIn 0.22s cubic-bezier(0.34, 1.25, 0.64, 1)',
                                        background: 'linear-gradient(160deg, rgba(36,32,26,0.97) 0%, rgba(16,13,10,0.99) 45%, rgba(10,8,6,0.995) 100%)',
                                        backdropFilter: 'blur(24px) saturate(1.2)',
                                        WebkitBackdropFilter: 'blur(24px) saturate(1.2)',
                                        border: '1px solid rgba(200,160,80,0.32)',
                                        boxShadow:
                                            '0 24px 48px rgba(0,0,0,0.65), 0 0 0 1px rgba(200,160,80,0.08) inset, 0 1px 0 rgba(255,245,230,0.08) inset, 0 0 40px rgba(200,132,60,0.06)',
                                    }}
                                >
                                    {/* User header */}
                                    <div
                                        style={{
                                            padding: '10px 12px 14px',
                                            marginBottom: '8px',
                                            borderRadius: '16px',
                                            background: 'linear-gradient(180deg, rgba(200,132,60,0.14) 0%, rgba(200,132,60,0.03) 100%)',
                                            border: '1px solid rgba(200,160,80,0.14)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div
                                                style={{
                                                    flexShrink: 0,
                                                    padding: '2px',
                                                    borderRadius: '50%',
                                                    background: 'linear-gradient(135deg, rgba(200,160,80,0.45), rgba(122,184,212,0.35))',
                                                }}
                                            >
                                                <ReviewerAvatar
                                                    key={`menu-${profileRevision}-${session?.profilePhoto || ''}`}
                                                    reviewer={{ username: displayName, profilePhoto: session?.profilePhoto }}
                                                    size={42}
                                                />
                                            </div>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div
                                                    style={{
                                                        fontSize: '0.62rem',
                                                        fontWeight: 800,
                                                        letterSpacing: '0.14em',
                                                        textTransform: 'uppercase',
                                                        color: '#c8843c',
                                                        marginBottom: '4px',
                                                    }}
                                                >
                                                    Signed in
                                                </div>
                                                <div
                                                    style={{
                                                        fontSize: '0.95rem',
                                                        fontWeight: 800,
                                                        color: '#f8f0e4',
                                                        letterSpacing: '-0.02em',
                                                        lineHeight: 1.15,
                                                    }}
                                                >
                                                    {displayName}
                                                </div>
                                                <div
                                                    style={{
                                                        fontSize: '0.7rem',
                                                        color: '#d4a868',
                                                        fontWeight: 600,
                                                        marginTop: '3px',
                                                    }}
                                                >
                                                    {isReviewerMode ? 'Reviewer' : 'Member'} · ID {displayId}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Menu items */}
                                    <div className="dashboard-user-menu-items" style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 2px' }}>
                                        {menuItems.map((item, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={item.onClick}
                                                className="dashboard-user-menu-item"
                                                style={{
                                                    width: '100%',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '14px',
                                                    padding: '12px 12px',
                                                    minHeight: '48px',
                                                    borderRadius: '14px',
                                                    border: '1px solid transparent',
                                                    cursor: 'pointer',
                                                    background: 'rgba(245,237,224,0.03)',
                                                    fontFamily: 'inherit',
                                                    textAlign: 'left',
                                                    transition: 'background 0.2s ease, border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease',
                                                    touchAction: 'manipulation',
                                                    WebkitTapHighlightColor: 'transparent',
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.background = 'linear-gradient(90deg, rgba(200,160,80,0.16) 0%, rgba(245,237,224,0.05) 100%)';
                                                    e.currentTarget.style.borderColor = 'rgba(200,160,80,0.22)';
                                                    e.currentTarget.style.transform = 'translateX(3px)';
                                                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.background = 'rgba(245,237,224,0.03)';
                                                    e.currentTarget.style.borderColor = 'transparent';
                                                    e.currentTarget.style.transform = 'translateX(0)';
                                                    e.currentTarget.style.boxShadow = 'none';
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: '40px',
                                                        height: '40px',
                                                        borderRadius: '12px',
                                                        flexShrink: 0,
                                                        background: `linear-gradient(145deg, ${item.color}35, ${item.color}12)`,
                                                        border: `1px solid ${item.color}45`,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        boxShadow: `0 4px 14px ${item.color}22`,
                                                    }}
                                                >
                                                    <svg viewBox="0 0 24 24" fill="none" stroke={item.color} strokeWidth={1.85} style={{ width: '17px', height: '17px' }}>
                                                        {item.icon}
                                                    </svg>
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f5ede0', lineHeight: 1.2 }}>{item.label}</div>
                                                    <div style={{ fontSize: '0.68rem', color: '#9a8878', marginTop: '4px', fontWeight: 500, lineHeight: 1.3 }}>
                                                        {item.sub}
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>

                                    <div
                                        style={{
                                            height: '1px',
                                            background: 'linear-gradient(90deg, transparent, rgba(200,160,80,0.2), transparent)',
                                            margin: '8px 8px 6px',
                                        }}
                                    />
                                    <div style={{ padding: '0 2px 4px' }}>
                                        <button
                                            type="button"
                                            className="dashboard-user-menu-signout"
                                            onClick={() => {
                                                setUserMenuOpen(false);
                                                setSignOutConfirmOpen(true);
                                            }}
                                            style={{
                                                width: '100%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px',
                                                padding: '12px 12px',
                                                minHeight: '48px',
                                                borderRadius: '14px',
                                                border: '1px solid rgba(232,115,90,0.22)',
                                                cursor: 'pointer',
                                                fontFamily: 'inherit',
                                                background: 'rgba(232,115,90,0.07)',
                                                color: '#f0a090',
                                                transition: 'background 0.2s ease, border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease',
                                                touchAction: 'manipulation',
                                                WebkitTapHighlightColor: 'transparent',
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = 'rgba(232,115,90,0.16)';
                                                e.currentTarget.style.borderColor = 'rgba(232,115,90,0.4)';
                                                e.currentTarget.style.transform = 'translateY(-1px)';
                                                e.currentTarget.style.boxShadow = '0 6px 20px rgba(232,115,90,0.12)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'rgba(232,115,90,0.07)';
                                                e.currentTarget.style.borderColor = 'rgba(232,115,90,0.22)';
                                                e.currentTarget.style.transform = 'translateY(0)';
                                                e.currentTarget.style.boxShadow = 'none';
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '12px',
                                                    flexShrink: 0,
                                                    background: 'linear-gradient(145deg, rgba(232,115,90,0.28), rgba(232,115,90,0.08))',
                                                    border: '1px solid rgba(232,115,90,0.35)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    boxShadow: '0 4px 14px rgba(232,115,90,0.15)',
                                                }}
                                            >
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} style={{ width: '17px', height: '17px' }}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                                </svg>
                                            </div>
                                            <div style={{ fontSize: '0.84rem', fontWeight: 700, lineHeight: 1.2 }}>Sign out</div>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </header>

            {/* MAIN */}
            <main className="dashboard-main-pad" style={{ paddingBottom: '80px', position: 'relative', zIndex: 1 }}>
                {!searchQuery.trim() ? (
                    <AiMoodSearchTrigger
                        onOpen={() => setAiMoodModalOpen(true)}
                        isReviewerMode={isReviewerMode}
                    />
                ) : null}
                <AiMoodSearchModal
                    open={aiMoodModalOpen}
                    onClose={() => setAiMoodModalOpen(false)}
                    onMovieClick={openModal}
                    isReviewerMode={isReviewerMode}
                />
                {isReviewerMode ? (
                    <div style={{ margin: '0 clamp(12px, 4vw, 2rem) 16px' }}>
                        <div
                            className="reviewer-workspace-strip"
                            style={{
                                display: 'flex',
                                flexDirection: 'row',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 'clamp(10px, 2vw, 14px)',
                                padding: '10px 16px',
                                borderRadius: '14px',
                                background: 'linear-gradient(90deg, rgba(122,184,212,0.1), rgba(200,160,80,0.06))',
                                border: '1px solid rgba(122,184,212,0.2)',
                            }}
                        >
                            <span
                                style={{
                                    flexShrink: 0,
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    letterSpacing: '0.14em',
                                    color: '#1a1208',
                                    textTransform: 'uppercase',
                                    background: 'linear-gradient(135deg, #7ab8d4, #5a98b4)',
                                    padding: '6px 11px',
                                    borderRadius: '8px',
                                }}
                            >
                                Workspace
                            </span>
                            <p
                                style={{
                                    margin: 0,
                                    flex: '1 1 200px',
                                    minWidth: 0,
                                    fontSize: '0.88rem',
                                    color: '#b8a898',
                                    lineHeight: 1.5,
                                }}
                            >
                                <span style={{ color: '#d4c8b8' }}>Open any film below</span>
                                {' to write a review, save to '}
                                <strong style={{ color: '#f0e8d8', fontWeight: 600 }}>favourites</strong>
                                {' or '}
                                <strong style={{ color: '#f0e8d8', fontWeight: 600 }}>wishlist</strong>
                                {', and recommend titles to your audience as '}
                                <strong style={{ color: '#9ecae0', fontWeight: 700 }}>This week</strong>
                                {' or '}
                                <strong style={{ color: '#e8c070', fontWeight: 700 }}>All-time</strong>
                                {' picks (from the movie sheet).'}
                            </p>
                        </div>
                        {suggestionListsError ? (
                            <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(232,115,90,0.12)', border: '1px solid rgba(232,115,90,0.25)', color: '#e8a090', fontSize: '0.8rem', lineHeight: 1.45 }}>
                                <strong style={{ display: 'block', marginBottom: '4px' }}>Could not load week / all-time lists</strong>
                                {suggestionListsError}
                                <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#c8a090' }}>Check reviewer sign-in (403) and that /api proxies to your backend.</div>
                            </div>
                        ) : null}
                    </div>
                ) : null}
                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(200,160,80,0.2)', borderTopColor: '#c8843c', animation: 'spin 0.8s linear infinite' }} />
                        <p style={{ color: '#a08060', fontSize: '0.9rem', fontWeight: 500 }}>{isReviewerMode ? 'Loading catalog…' : 'Curating your weekend picks…'}</p>
                    </div>
                ) : error ? (
                    <div style={{ margin: '0 clamp(12px, 4vw, 2rem)', padding: 'clamp(16px, 4vw, 24px)', borderRadius: '16px', background: 'rgba(232,115,90,0.08)', border: '1px solid rgba(232,115,90,0.20)', color: '#e8735a' }}>
                        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Connection Error</div>
                        <div style={{ fontSize: '0.875rem', opacity: 0.8 }}>{error}</div>
                    </div>
                ) : searchQuery.trim().length > 0 ? (
                    <SearchResults query={searchQuery} results={searchResults} isSearching={isSearching} onMovieClick={openModal} />
                ) : (
                    <div>
                        <Section label="Popular Right Now" accent="#c8843c" emoji="🔥" movies={popular} onSeeAll={() => openSeeAll('Popular Right Now', '🔥', '#c8843c', popular)}>
                            <FitRow movies={popular} onMovieClick={openModal} />
                        </Section>

                        <Section label="Top Rated" accent="#8fbe8a" emoji="⭐" movies={topRated} onSeeAll={() => openSeeAll('Top Rated', '⭐', '#8fbe8a', topRated)}>
                            <FitRow movies={topRated} onMovieClick={openModal} />
                        </Section>

                        <Section label="Trending This Week" accent="#7ab8d4" emoji="📈" movies={trending} onSeeAll={() => openSeeAll('Trending This Week', '📈', '#7ab8d4', trending)}>
                            <FitRow movies={trending} onMovieClick={openModal} />
                        </Section>

                        {/* Language Section */}
                        <div style={{ marginTop: '48px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '0 clamp(12px, 4vw, 2rem) 20px', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span style={{ fontSize: '1.25rem' }}>🗣️</span>
                                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f5ede0', letterSpacing: '-0.02em' }}>Regional Cinema</h2>
                                </div>
                                <div style={{ display: 'flex', gap: '6px', background: 'rgba(245,237,224,0.04)', border: '1px solid rgba(200,160,80,0.12)', borderRadius: '50px', padding: '4px' }}>
                                    {LANGUAGES.map(lang => (
                                        <button
                                            key={lang.id}
                                            onClick={() => setSelectedLang(lang.id)}
                                            style={{
                                                padding: '6px 16px', borderRadius: '50px', border: 'none', cursor: 'pointer',
                                                fontSize: '0.825rem', fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.2s',
                                                background: selectedLang === lang.id ? 'linear-gradient(135deg, #c8843c, #d4a060)' : 'transparent',
                                                color: selectedLang === lang.id ? '#fff' : '#a08060',
                                                boxShadow: selectedLang === lang.id ? '0 2px 12px rgba(200,132,60,0.4)' : 'none',
                                            }}
                                        >{lang.label}</button>
                                    ))}
                                </div>
                                {/* See All for Regional */}
                                <button
                                    onClick={() => {
                                        const lang = LANGUAGES.find(l => l.id === selectedLang);
                                        openSeeAll(`${lang?.label} Cinema`, '🗣️', '#c8843c', langMovies);
                                    }}
                                    style={{
                                        marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px',
                                        background: 'transparent', border: '1px solid rgba(200,160,80,0.25)',
                                        color: '#c8a050', borderRadius: '50px', padding: '6px 16px',
                                        cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', fontFamily: 'inherit', transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(200,160,80,0.10)'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                >
                                    See All
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '12px', height: '12px' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>
                            </div>
                            {langLoading ? (
                                <div style={{ height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '3px solid rgba(200,160,80,0.2)', borderTopColor: '#c8843c', animation: 'spin 0.8s linear infinite' }} />
                                </div>
                            ) : (
                                <FitRow movies={langMovies} onMovieClick={openModal} />
                            )}
                        </div>

                        {!isReviewerMode ? (
                            <ReviewerDashboardStrip
                                loading={reviewerStrip.loading}
                                error={reviewerStrip.error}
                                items={reviewerStrip.items}
                                navigate={navigate}
                                onAddFavorite={handleStripAddFavorite}
                                onRemoveFavorite={handleStripRemoveFavorite}
                            />
                        ) : null}
                    </div>
                )}
            </main>

            {signOutConfirmOpen ? (
                <div
                    role="presentation"
                    onClick={() => setSignOutConfirmOpen(false)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 100,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px 16px',
                        background: 'rgba(4,3,2,0.55)',
                        backdropFilter: 'blur(20px) saturate(1.1)',
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="sign-out-title"
                        aria-describedby="sign-out-desc"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            width: '100%',
                            maxWidth: '420px',
                            borderRadius: '22px',
                            border: '1px solid rgba(200,160,80,0.28)',
                            background: 'linear-gradient(168deg, rgba(36,32,28,0.97) 0%, rgba(14,12,10,0.99) 50%, rgba(18,14,12,0.98) 100%)',
                            boxShadow:
                                '0 32px 96px rgba(0,0,0,0.55), 0 0 0 1px rgba(122,184,212,0.08), inset 0 1px 0 rgba(255,255,255,0.06)',
                            overflow: 'hidden',
                            animation: 'modalIn 0.28s cubic-bezier(0.34,1.2,0.64,1)',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: '16px',
                                padding: '22px 22px 16px',
                                borderBottom: '1px solid rgba(200,160,80,0.1)',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0 }}>
                                <div
                                    style={{
                                        flexShrink: 0,
                                        width: '52px',
                                        height: '52px',
                                        borderRadius: '16px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: 'linear-gradient(145deg, rgba(232,115,90,0.18), rgba(200,160,80,0.1))',
                                        border: '1px solid rgba(232,115,90,0.28)',
                                        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                                    }}
                                    aria-hidden
                                >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="#e8a090" strokeWidth={1.75} style={{ width: '26px', height: '26px' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M18 9l3 3m0 0l-3 3m3-3H9" />
                                    </svg>
                                </div>
                                <div style={{ minWidth: 0, paddingTop: '2px', textAlign: 'left' }}>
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
                                        Session
                                    </div>
                                    <h2
                                        id="sign-out-title"
                                        style={{
                                            margin: 0,
                                            fontSize: '1.22rem',
                                            fontWeight: 800,
                                            color: '#f5ede0',
                                            letterSpacing: '-0.03em',
                                            lineHeight: 1.2,
                                        }}
                                    >
                                        Sign out of Weekend Mate?
                                    </h2>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSignOutConfirmOpen(false)}
                                aria-label="Close"
                                style={{
                                    flexShrink: 0,
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '12px',
                                    border: '1px solid rgba(200,160,80,0.18)',
                                    background: 'rgba(245,237,224,0.05)',
                                    color: '#b8a898',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontFamily: 'inherit',
                                    transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                                }}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '18px', height: '18px' }}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <p
                            id="sign-out-desc"
                            style={{
                                margin: 0,
                                padding: '16px 22px 0',
                                fontSize: '0.87rem',
                                color: '#9a8878',
                                lineHeight: 1.6,
                                textAlign: 'left',
                            }}
                        >
                            You’ll need to sign in again to open your favourites, reviews, and profile. Nothing is deleted on the server.
                        </p>
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                                padding: '22px',
                            }}
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    clearAuth();
                                    setSignOutConfirmOpen(false);
                                    navigate('/login');
                                }}
                                style={{
                                    width: '100%',
                                    padding: '14px 18px',
                                    borderRadius: '14px',
                                    border: '1px solid rgba(232,115,90,0.35)',
                                    background: 'linear-gradient(135deg, rgba(232,115,90,0.22), rgba(200,90,70,0.12))',
                                    color: '#f5d4cc',
                                    fontWeight: 800,
                                    fontSize: '0.88rem',
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    boxShadow: '0 4px 20px rgba(232,115,90,0.12)',
                                    transition: 'transform 0.15s, box-shadow 0.15s',
                                }}
                            >
                                Sign out
                            </button>
                            <button
                                type="button"
                                onClick={() => setSignOutConfirmOpen(false)}
                                style={{
                                    width: '100%',
                                    padding: '13px 18px',
                                    borderRadius: '14px',
                                    border: '1px solid rgba(200,160,80,0.2)',
                                    background: 'rgba(245,237,224,0.04)',
                                    color: '#c8b8a0',
                                    fontWeight: 700,
                                    fontSize: '0.86rem',
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                }}
                            >
                                Stay signed in
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {selectedMovie && (
                <MovieDetailModal
                    movie={selectedMovie}
                    details={movieDetails}
                    loading={modalLoading}
                    onClose={closeModal}
                    isFavorite={favoriteMovieIds.includes(selectedMovie.id)}
                    isWishlist={wishlistMovieIds.includes(selectedMovie.id)}
                    listsBusy={listsBusy}
                    onToggleFavorite={handleToggleFavorite}
                    onToggleWishlist={handleToggleWishlist}
                    reviews={modalReviews}
                    reviewsLoading={reviewsLoading}
                    onAddReview={handleAddReview}
                    onDeleteReview={handleDeleteReview}
                    currentUsername={session?.username || ''}
                    isLoggedIn={Boolean(session?.token)}
                    isReviewer={isReviewerMode}
                    weeklySuggestedIds={weeklySuggestedIds}
                    allTimeSuggestedIds={allTimeSuggestedIds}
                    onSuggestWeek={handleSuggestWeek}
                    onSuggestAllTime={handleSuggestAllTime}
                    onUnsuggestWeek={handleUnsuggestWeek}
                    onUnsuggestAllTime={handleUnsuggestAllTime}
                    suggestionPending={suggestionPending}
                    suggestionListsLoading={suggestionListsLoading}
                    suggestionListsError={suggestionListsError}
                />
            )}

            <style>{globalStyles}</style>
        </div>
    );
};

/* ── SECTION WRAPPER with See All ────────────────────── */
const Section = ({ label, emoji, accent, children, onSeeAll }) => (
    <div style={{ marginTop: 'clamp(32px, 6vw, 48px)' }}>
        <div
            className="dashboard-section-head"
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 clamp(12px, 4vw, 2rem) 20px' }}
        >
            <span style={{ fontSize: '1.25rem' }}>{emoji}</span>
            <h2 style={{
                margin: 0, fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em',
                background: `linear-gradient(90deg, #f5ede0 60%, ${accent})`,
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>{label}</h2>
            <div style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, ${accent}30, transparent)`, marginLeft: '8px' }} />
            {/* See All button */}
            <button
                onClick={onSeeAll}
                style={{
                    display: 'flex', alignItems: 'center', gap: '5px',
                    background: 'transparent', border: '1px solid rgba(200,160,80,0.25)',
                    color: '#c8a050', borderRadius: '50px', padding: '6px 16px',
                    cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', fontFamily: 'inherit',
                    flexShrink: 0, transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(200,160,80,0.10)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
                See All
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: '12px', height: '12px' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
            </button>
        </div>
        {children}
    </div>
);

/* ── FIT ROW — always exactly 6 cards, evenly spaced ── */
const FitRow = ({ movies, onMovieClick }) => {
    const visible = movies.slice(0, CARDS_PER_ROW);
    return (
        <div
            className="dashboard-fit-row"
            style={{
                display: 'grid',
                gap: 'clamp(10px, 2vw, 14px)',
                padding: '4px clamp(12px, 4vw, 2rem) 16px',
            }}
        >
            {visible.map(movie => (
                <MovieCard key={movie.id} movie={movie} onClick={() => onMovieClick(movie)} />
            ))}
        </div>
    );
};

/* ── MOVIE CARD ──────────────────────────────────────── */
const MovieCard = ({ movie, onClick }) => {
    const [hovered, setHovered] = useState(false);
    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                width: '100%', aspectRatio: '2/3', borderRadius: '14px', overflow: 'hidden',
                cursor: 'pointer', position: 'relative',
                border: '1px solid rgba(200,160,80,0.12)',
                transform: hovered ? 'scale(1.05) translateY(-4px)' : 'scale(1) translateY(0)',
                transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s',
                boxShadow: hovered ? '0 20px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(200,160,80,0.25)' : '0 4px 16px rgba(0,0,0,0.3)',
                zIndex: hovered ? 10 : 1,
            }}
        >
            {movie.poster_path ? (
                <img
                    src={`${TMDB_POSTER_BASE}${movie.poster_path}`}
                    alt={movie.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.5s', transform: hovered ? 'scale(1.08)' : 'scale(1)' }}
                />
            ) : (
                <div style={{ width: '100%', height: '100%', background: '#18140e', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', textAlign: 'center', fontSize: '0.8rem', color: '#a08060' }}>
                    {movie.title}
                </div>
            )}
            <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(12,10,8,0.97) 0%, rgba(12,10,8,0.4) 45%, transparent 100%)',
                opacity: hovered ? 1 : 0.6, transition: 'opacity 0.3s',
                display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '12px'
            }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f5ede0', lineHeight: '1.3', marginBottom: '4px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {movie.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#c8a050' }}>★ {movie.vote_average?.toFixed(1)}</span>
                    <span style={{ fontSize: '0.65rem', color: '#7a6850' }}>{movie.release_date?.substring(0, 4)}</span>
                </div>
            </div>
        </div>
    );
};

function reviewerAboutText(r) {
    const raw = r?.about ?? r?.About;
    if (raw == null || typeof raw !== 'string') return '';
    return raw.trim();
}

/** Full-bleed profile image (or initial) for reviewer tiles sized like movie posters */
function ReviewerStripCover({ reviewer, hovered }) {
    const [failed, setFailed] = useState(false);
    const url = pickReviewerPhotoUrl(reviewer);
    const showImg = Boolean(url) && !failed;
    const username = reviewer?.username || '';
    const initial = (username[0] || '?').toUpperCase();
    return (
        <>
            {showImg ? (
                <img
                    src={url}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setFailed(true)}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        transition: 'transform 0.5s',
                        transform: hovered ? 'scale(1.08)' : 'scale(1)',
                    }}
                />
            ) : (
                <div
                    style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(145deg, #2a2838, #1a1610)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 'clamp(2rem, 5vw, 3rem)',
                        fontWeight: 800,
                        color: '#7ab8d4',
                    }}
                >
                    {initial}
                </div>
            )}
        </>
    );
}

/** Fixed footer row under image (stacked layout — no overlay on photo) */
const REVIEWER_FOOTER_INNER_HEIGHT = 48;
const REVIEWER_TILE_RADIUS = 14;

/** Footer CTA sits below the image panel; same height for add/remove/busy states */
function ReviewerTileFooterButton({ busy, variant, onClick, children }) {
    const h = REVIEWER_FOOTER_INNER_HEIGHT;
    const isRemove = variant === 'remove';
    return (
        <button
            type="button"
            disabled={busy}
            onClick={onClick}
            style={{
                width: '100%',
                height: h,
                minHeight: h,
                maxHeight: h,
                margin: 0,
                padding: '0 8px',
                border: 'none',
                outline: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0,
                appearance: 'none',
                WebkitAppearance: 'none',
                borderRadius: 0,
                transform: 'translateZ(0)',
                cursor: busy ? 'wait' : 'pointer',
                fontFamily: 'inherit',
                fontWeight: 800,
                fontSize: '0.68rem',
                lineHeight: 1.25,
                letterSpacing: '0.01em',
                opacity: busy ? 0.7 : 1,
                WebkitTapHighlightColor: 'transparent',
                borderTop: `1px solid ${isRemove ? 'rgba(200,100,90,0.28)' : 'rgba(200,160,80,0.22)'}`,
                boxShadow: isRemove ? 'inset 0 1px 0 0 rgba(200,100,90,0.2)' : 'inset 0 1px 0 0 rgba(200,160,80,0.15)',
                background: isRemove
                    ? 'linear-gradient(180deg, #221a18 0%, #120e0c 55%, #0c0a08 100%)'
                    : 'linear-gradient(180deg, #1c1812 0%, #0e0c08 55%, #0c0a08 100%)',
                backgroundColor: isRemove ? '#120e0c' : '#0e0c08',
                color: isRemove ? '#d8a090' : '#f0c060',
            }}
        >
            <span
                style={{
                    display: 'block',
                    width: '100%',
                    maxWidth: '100%',
                    textAlign: 'center',
                    overflow: 'hidden',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                    maxHeight: '2.5em',
                    lineHeight: 1.25,
                }}
            >
                {children}
            </span>
        </button>
    );
}

const reviewerTileShellStyle = (hovered, isFavorite, opts = {}) => ({
    width: '100%',
    aspectRatio: '2/3',
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: `${REVIEWER_TILE_RADIUS}px`,
    overflow: 'hidden',
    position: 'relative',
    border: `1px solid ${isFavorite ? 'rgba(240,192,96,0.22)' : 'rgba(200,160,80,0.12)'}`,
    /* translateY on tiles with a bottom footer caused a visible seam / flash under the button */
    transform: opts.footerTile
        ? hovered
            ? 'scale(1.04)'
            : 'scale(1)'
        : hovered
          ? 'scale(1.05) translateY(-4px)'
          : 'scale(1) translateY(0)',
    transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s',
    boxShadow: hovered
        ? `0 20px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(${isFavorite ? '240,192,96' : '200,160,80'},0.25)`
        : '0 4px 16px rgba(0,0,0,0.3)',
    zIndex: hovered ? 10 : 1,
    background: '#14100c',
    isolation: 'isolate',
});

function ReviewerFavoriteMovieTile({ reviewer, navigate, onRemoveFavorite, busy }) {
    const [hovered, setHovered] = useState(false);
    const about = reviewerAboutText(reviewer);
    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={reviewerTileShellStyle(hovered, true, { footerTile: true })}
        >
            <div
                style={{
                    flex: '1 1 0',
                    minHeight: 0,
                    position: 'relative',
                    width: '100%',
                    background: '#14100c',
                    overflow: 'hidden',
                    transform: 'translateZ(0)',
                }}
            >
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/reviewers/${reviewer.id}`)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/reviewers/${reviewer.id}`);
                        }
                    }}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        cursor: 'pointer',
                        border: 'none',
                        padding: 0,
                        fontFamily: 'inherit',
                        background: '#14100c',
                        color: 'inherit',
                        textAlign: 'left',
                        display: 'block',
                    }}
                >
                    <ReviewerStripCover reviewer={reviewer} hovered={hovered} />
                    <span
                        style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            fontSize: '0.65rem',
                            background: 'linear-gradient(135deg, #f0c060, #c8843c)',
                            color: '#1a1208',
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            border: '2px solid rgba(18,14,10,0.95)',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.45)',
                            pointerEvents: 'none',
                            zIndex: 1,
                        }}
                    >
                        ★
                    </span>
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(to top, rgba(12,10,8,0.97) 0%, rgba(12,10,8,0.45) 50%, transparent 100%)',
                            opacity: hovered ? 1 : 0.72,
                            transition: 'opacity 0.3s',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'flex-end',
                            padding: '12px 12px 10px',
                            pointerEvents: 'none',
                        }}
                    >
                        <div
                            style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: '#f5ede0',
                                lineHeight: 1.3,
                                marginBottom: about ? '4px' : '2px',
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                            }}
                        >
                            {reviewer.username || 'Reviewer'}
                        </div>
                        {about ? (
                            <div
                                style={{
                                    fontSize: '0.65rem',
                                    color: '#c8b898',
                                    lineHeight: 1.35,
                                    marginBottom: '6px',
                                    overflow: 'hidden',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 3,
                                    WebkitBoxOrient: 'vertical',
                                }}
                            >
                                {about}
                            </div>
                        ) : null}
                        <div style={{ fontSize: '0.62rem', fontWeight: 600, color: '#7ab8d4' }}>Tap for picks</div>
                    </div>
                </div>
            </div>
            <ReviewerTileFooterButton
                busy={busy}
                variant="remove"
                onClick={async (e) => {
                    e.stopPropagation();
                    await onRemoveFavorite(reviewer.id);
                }}
            >
                {busy ? 'Removing…' : '✕ Remove from favorites'}
            </ReviewerTileFooterButton>
        </div>
    );
}

function ReviewerOtherMovieTile({ reviewer, navigate, onAddFavorite, busy }) {
    const [hovered, setHovered] = useState(false);
    const about = reviewerAboutText(reviewer);
    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={reviewerTileShellStyle(hovered, false, { footerTile: true })}
        >
            <div
                style={{
                    flex: '1 1 0',
                    minHeight: 0,
                    position: 'relative',
                    width: '100%',
                    background: '#14100c',
                    overflow: 'hidden',
                    transform: 'translateZ(0)',
                }}
            >
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/reviewers/${reviewer.id}`)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/reviewers/${reviewer.id}`);
                        }
                    }}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        cursor: 'pointer',
                        border: 'none',
                        padding: 0,
                        fontFamily: 'inherit',
                        background: '#14100c',
                        color: 'inherit',
                        textAlign: 'left',
                        display: 'block',
                    }}
                >
                    <ReviewerStripCover reviewer={reviewer} hovered={hovered} />
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(to top, rgba(12,10,8,0.98) 0%, rgba(12,10,8,0.42) 45%, transparent 100%)',
                            opacity: hovered ? 1 : 0.65,
                            transition: 'opacity 0.3s',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'flex-end',
                            padding: '12px 12px 10px',
                            pointerEvents: 'none',
                        }}
                    >
                        <div
                            style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: '#f5ede0',
                                lineHeight: 1.3,
                                marginBottom: about ? '4px' : '2px',
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                            }}
                        >
                            {reviewer.username || 'Reviewer'}
                        </div>
                        {about ? (
                            <div
                                style={{
                                    fontSize: '0.65rem',
                                    color: '#c8b898',
                                    lineHeight: 1.35,
                                    marginBottom: '6px',
                                    overflow: 'hidden',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 3,
                                    WebkitBoxOrient: 'vertical',
                                }}
                            >
                                {about}
                            </div>
                        ) : null}
                        <div style={{ fontSize: '0.62rem', fontWeight: 600, color: '#7ab8d4' }}>Tap for picks</div>
                    </div>
                </div>
            </div>
            <ReviewerTileFooterButton
                busy={busy}
                variant="add"
                onClick={async (e) => {
                    e.stopPropagation();
                    await onAddFavorite(reviewer.id);
                }}
            >
                {busy ? 'Adding…' : '⭐ Add to favorites'}
            </ReviewerTileFooterButton>
        </div>
    );
}

/* ── SEARCH RESULTS ──────────────────────────────────── */
/** Member dashboard: same 2:3 tile size as movie rows; favorites first; about when present */
function ReviewerDashboardStrip({ loading, error, items, navigate, onAddFavorite, onRemoveFavorite }) {
    const [addingId, setAddingId] = useState(null);
    const [removingId, setRemovingId] = useState(null);
    const favorites = items.filter((x) => x._stripFavorite);
    const others = items.filter((x) => !x._stripFavorite);

    return (
        <div style={{ marginTop: 'clamp(36px, 8vw, 52px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 clamp(12px, 4vw, 2rem) 16px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.25rem' }}>🎭</span>
                <h2
                    style={{
                        margin: 0,
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        color: '#f5ede0',
                        letterSpacing: '-0.02em',
                        background: 'linear-gradient(90deg, #f5ede0 50%, #7ab8d4)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                    }}
                >
                    Reviewers
                </h2>
                <span style={{ fontSize: '0.75rem', color: '#7a6850', fontWeight: 600 }}>
                    Favorites first · tap the photo for picks · use the bar below for favorites
                </span>
            </div>
            {error ? (
                <p style={{ padding: '0 clamp(12px, 4vw, 2rem)', margin: '0 0 8px', fontSize: '0.82rem', color: '#a08060' }}>{error}</p>
            ) : null}
            {loading ? (
                <div style={{ padding: '0 clamp(12px, 4vw, 2rem) 32px', display: 'flex', justifyContent: 'center' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '3px solid rgba(200,160,80,0.2)', borderTopColor: '#c8843c', animation: 'spin 0.8s linear infinite' }} />
                </div>
            ) : items.length === 0 ? (
                <p style={{ padding: '0 clamp(12px, 4vw, 2rem) 24px', margin: 0, fontSize: '0.88rem', color: '#7a6850' }}>No reviewers to show yet.</p>
            ) : (
                <div
                    className="dashboard-reviewer-grid"
                    style={{
                        display: 'grid',
                        gap: 'clamp(10px, 2vw, 14px)',
                        padding: '4px clamp(12px, 4vw, 2rem) 16px',
                    }}
                >
                    {favorites.map((r) => {
                        const rmBusy = removingId != null && String(removingId) === String(r.id);
                        return (
                            <ReviewerFavoriteMovieTile
                                key={r.id}
                                reviewer={r}
                                navigate={navigate}
                                busy={rmBusy}
                                onRemoveFavorite={async (id) => {
                                    setRemovingId(id);
                                    try {
                                        await onRemoveFavorite(id);
                                    } finally {
                                        setRemovingId(null);
                                    }
                                }}
                            />
                        );
                    })}
                    {others.map((r) => {
                        const busy = addingId != null && String(addingId) === String(r.id);
                        return (
                            <ReviewerOtherMovieTile
                                key={r.id}
                                reviewer={r}
                                navigate={navigate}
                                busy={busy}
                                onAddFavorite={async (id) => {
                                    setAddingId(id);
                                    try {
                                        await onAddFavorite(id);
                                    } finally {
                                        setAddingId(null);
                                    }
                                }}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
}

const SearchResults = ({ query, results, isSearching, onMovieClick }) => (
    <div style={{ padding: '0 clamp(12px, 4vw, 2rem)' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f5ede0', marginBottom: '24px', letterSpacing: '-0.02em' }}>
            Results for <span style={{ color: '#c8843c' }}>"{query}"</span>
        </h2>
        {results.length === 0 && !isSearching ? (
            <p style={{ color: '#7a6850', fontSize: '0.9rem' }}>No movies found. Try a different search.</p>
        ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 150px), 1fr))', gap: '16px' }}>
                {results.map(movie => (
                    <MovieCard key={movie.id} movie={movie} onClick={() => onMovieClick(movie)} />
                ))}
            </div>
        )}
    </div>
);

const globalStyles = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=DM+Serif+Display:ital@0;1&display=swap');
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700&display=swap');
    * { box-sizing: border-box; }
    ::placeholder { color: rgba(200,160,80,0.35); }
    input { -webkit-appearance: none; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeInDown { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
    @keyframes modalIn { from { opacity:0; transform:scale(0.96) translateY(12px); } to { opacity:1; transform:scale(1) translateY(0); } }
    @keyframes menuSlideIn { from { opacity:0; transform:translateY(-10px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
    .dashboard-user-menu-panel {
        width: min(300px, calc(100vw - 24px));
        max-height: min(520px, calc(100vh - 96px));
        max-height: min(520px, calc(100dvh - 96px));
        overflow-x: hidden;
        overflow-y: hidden;
        overscroll-behavior: contain;
        scrollbar-width: none;
    }
    @media (min-width: 1200px) {
        .dashboard-user-menu-panel {
            width: min(328px, calc(100vw - 48px));
            max-height: calc(100vh - 84px);
            max-height: calc(100dvh - 84px);
        }
    }
    .dashboard-user-menu-panel--scrollable {
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: rgba(200, 160, 80, 0.45) transparent;
        -webkit-overflow-scrolling: touch;
    }
    .dashboard-user-menu-panel::-webkit-scrollbar {
        width: 0;
        height: 0;
    }
    .dashboard-user-menu-panel--scrollable::-webkit-scrollbar {
        width: 6px;
    }
    .dashboard-user-menu-panel--scrollable::-webkit-scrollbar-track {
        background: transparent;
    }
    .dashboard-user-menu-panel--scrollable::-webkit-scrollbar-thumb {
        background: rgba(200, 160, 80, 0.35);
        border-radius: 6px;
    }
    .dashboard-user-menu-item:focus-visible {
        outline: 2px solid rgba(200, 160, 80, 0.55);
        outline-offset: 2px;
    }
    .dashboard-user-menu-signout:focus-visible {
        outline: 2px solid rgba(240, 160, 144, 0.65);
        outline-offset: 2px;
    }
    @media (max-width: 1024px) {
        .dashboard-nav-user .dashboard-user-menu-panel {
            right: 0;
            left: auto;
            width: min(300px, calc(100vw - 20px));
        }
    }
    @media (max-width: 480px) {
        .dashboard-nav-user .dashboard-user-menu-panel {
            width: min(340px, calc(100vw - 16px));
            max-height: min(70vh, calc(100vh - 88px));
            max-height: min(70dvh, calc(100dvh - 88px));
            border-radius: 18px;
        }
    }
    ::-webkit-scrollbar { height: 4px; width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(200,160,80,0.2); border-radius: 4px; }

    .dashboard-main-pad { padding-top: 88px; }
    @media (max-width: 1024px) {
        .dashboard-nav-inner {
            grid-template-columns: 1fr !important;
            justify-items: stretch !important;
        }
        .dashboard-nav-inner > div:first-child { justify-self: start; }
        .dashboard-nav-search {
            grid-row: 2;
            width: 100% !important;
            max-width: none !important;
            justify-self: stretch !important;
        }
        .dashboard-nav-user {
            grid-row: 3;
            justify-self: end;
            width: 100%;
            justify-content: flex-end;
        }
        .dashboard-main-pad { padding-top: 148px; }
    }
    @media (max-width: 640px) {
        .dashboard-main-pad { padding-top: 158px; }
        .dashboard-user-sub { display: none; }
        .dashboard-user-meta { max-width: 100px !important; }
        .reviewer-workspace-strip {
            flex-wrap: wrap !important;
        }
        .reviewer-workspace-strip p {
            white-space: normal !important;
            font-size: 0.84rem !important;
        }
    }
    .dashboard-fit-row {
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 108px), 1fr));
    }
    @media (min-width: 480px) {
        .dashboard-fit-row { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); }
    }
    @media (min-width: 900px) {
        .dashboard-fit-row { grid-template-columns: repeat(6, 1fr); }
    }
    .dashboard-reviewer-grid {
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
        align-items: start;
    }
    @media (min-width: 1100px) {
        .dashboard-reviewer-grid { grid-template-columns: repeat(6, 1fr); }
    }
    .dashboard-section-head { flex-wrap: wrap; }
    .dashboard-section-head h2 { min-width: 0; }
    @media (max-width: 640px) {
        .dashboard-nav-inner > div:first-child .wm-brand__logo--dashboard { height: 36px !important; width: auto !important; }
        .dashboard-nav-inner > div:first-child { gap: 10px !important; }
    }
`;

export default Dashboard;