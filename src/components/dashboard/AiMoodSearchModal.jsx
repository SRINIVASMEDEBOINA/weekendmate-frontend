import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { movieService } from '../../services/movieService';

/** Above dashboard header (40), sign-out (100), movie detail (50); portal avoids main stacking context. */
const AI_MOOD_MODAL_Z = 200;

const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

/**
 * Phrases must include the keyword OpenAIService.analyzeMood checks (lowercase contains).
 * @see OpenAIService.java — sad, happy, excited, romantic, angry, bored, stressed, scared, nostalgic
 */
const MOOD_PRESETS = [
    { id: 'sad', emoji: '🌧️', label: 'Sad', phrase: 'I feel sad', blurb: 'Comedy & family comfort' },
    { id: 'happy', emoji: '☀️', label: 'Happy', phrase: 'I feel happy', blurb: 'Comedy & animation' },
    { id: 'excited', emoji: '⚡', label: 'Excited', phrase: 'I feel excited', blurb: 'Action & thriller' },
    { id: 'romantic', emoji: '💕', label: 'Romantic', phrase: 'I feel romantic', blurb: 'Romance & drama' },
    { id: 'angry', emoji: '🔥', label: 'Angry', phrase: 'I feel angry', blurb: 'Action & crime' },
    { id: 'bored', emoji: '🥱', label: 'Bored', phrase: 'I feel bored', blurb: 'Adventure & comedy' },
    { id: 'stressed', emoji: '😮‍💨', label: 'Stressed', phrase: 'I feel stressed', blurb: 'Family & animation' },
    { id: 'scared', emoji: '👻', label: 'Scared', phrase: 'I feel scared', blurb: 'Horror & thriller' },
    { id: 'nostalgic', emoji: '🎞️', label: 'Nostalgic', phrase: 'I feel nostalgic', blurb: 'Drama & history' },
];

function MoodPosterCard({ movie, onClick }) {
    const [hovered, setHovered] = useState(false);
    const rating = movie.vote_average != null && Number.isFinite(Number(movie.vote_average))
        ? Number(movie.vote_average).toFixed(1)
        : '—';
    const year = movie.release_date && typeof movie.release_date === 'string' ? movie.release_date.substring(0, 4) : '';
    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                width: '100%',
                aspectRatio: '2/3',
                borderRadius: '14px',
                overflow: 'hidden',
                cursor: 'pointer',
                position: 'relative',
                border: '1px solid rgba(200,160,80,0.14)',
                transform: hovered ? 'scale(1.04) translateY(-3px)' : 'none',
                transition: 'transform 0.28s cubic-bezier(0.34,1.4,0.64,1), box-shadow 0.28s',
                boxShadow: hovered ? '0 18px 40px rgba(0,0,0,0.55), 0 0 0 1px rgba(200,160,80,0.2)' : '0 6px 20px rgba(0,0,0,0.35)',
                zIndex: hovered ? 2 : 1,
            }}
        >
            {movie.poster_path ? (
                <img
                    src={`${TMDB_POSTER_BASE}${movie.poster_path}`}
                    alt=""
                    loading="lazy"
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        transform: hovered ? 'scale(1.06)' : 'scale(1)',
                        transition: 'transform 0.45s ease',
                    }}
                />
            ) : (
                <div
                    style={{
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(160deg,#1a1610,#0e0c08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        textAlign: 'center',
                        fontSize: '0.78rem',
                        color: '#8a7860',
                        fontWeight: 600,
                    }}
                >
                    {movie.title}
                </div>
            )}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(8,6,4,0.96) 0%, rgba(8,6,4,0.35) 42%, transparent 100%)',
                    opacity: hovered ? 1 : 0.55,
                    transition: 'opacity 0.25s',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    padding: '10px',
                }}
            >
                <div
                    style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: '#f5ede0',
                        lineHeight: 1.3,
                        marginBottom: '4px',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                    }}
                >
                    {movie.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#c8a050' }}>★ {rating}</span>
                    {year ? <span style={{ fontSize: '0.62rem', color: '#6a5848' }}>{year}</span> : null}
                </div>
            </div>
        </div>
    );
}

/** One-line CTA under the nav — opens the modal */
export function AiMoodSearchTrigger({ onOpen, isReviewerMode }) {
    const accent = isReviewerMode ? '#7ab8d4' : '#c8843c';
    const accent2 = isReviewerMode ? '#5a98b4' : '#d4a060';
    const fontUi = "'DM Sans', sans-serif";
    const stripBg = isReviewerMode
        ? 'linear-gradient(90deg, rgba(122,184,212,0.1), rgba(200,160,80,0.06))'
        : 'linear-gradient(145deg, rgba(245,237,224,0.07) 0%, rgba(18,14,10,0.55) 100%)';
    const stripBorder = isReviewerMode ? 'rgba(122,184,212,0.22)' : 'rgba(200,160,80,0.28)';
    const textSoft = '#c8a898';
    const textLead = '#d4c8b8';
    const textBody = '#f5ede0';
    const textWarm = '#d4a060';
    const textGold = '#e8c070';
    const textCyan = '#9ecae0';
    return (
        <>
            <style>
                {`
                @keyframes wm-mood-cta-float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-3px); }
                }
                .wm-mood-cta-actions {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-shrink: 0;
                    animation: wm-mood-cta-float 2.4s ease-in-out infinite;
                }
                .wm-mood-cta-arrow {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 44px;
                    height: 44px;
                    border-radius: 12px;
                    cursor: pointer;
                    font-family: ${fontUi};
                    transition: transform 0.28s cubic-bezier(0.34, 1.4, 0.64, 1), box-shadow 0.25s ease, border-color 0.25s ease, filter 0.25s ease;
                }
                .wm-mood-cta-arrow:hover {
                    transform: translateY(-3px) scale(1.04);
                    filter: brightness(1.08);
                }
                .wm-mood-cta-arrow:active {
                    transform: translateY(0) scale(0.98);
                    transition-duration: 0.12s;
                }
                @keyframes wm-mood-primary-breathe {
                    0%, 100% { transform: scale(1); filter: brightness(1); }
                    50% { transform: scale(1.02); filter: brightness(1.05); }
                }
                .wm-mood-cta-primary {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    padding: 11px 18px;
                    border-radius: 12px;
                    border: none;
                    font-weight: 700;
                    font-size: 0.84rem;
                    font-family: ${fontUi};
                    letter-spacing: 0.02em;
                    cursor: pointer;
                    line-height: 1.25;
                    text-align: center;
                    max-width: 224px;
                    animation: wm-mood-primary-breathe 2.5s ease-in-out infinite;
                    transition: transform 0.28s cubic-bezier(0.34, 1.4, 0.64, 1), box-shadow 0.25s ease, filter 0.25s ease;
                }
                .wm-mood-cta-primary:hover {
                    animation: none;
                    transform: translateY(-3px) scale(1.03);
                    filter: brightness(1.08);
                    box-shadow: 0 10px 28px rgba(0,0,0,0.35) !important;
                }
                .wm-mood-cta-primary:active {
                    animation: none;
                    transform: translateY(0) scale(0.98);
                    transition-duration: 0.12s;
                }
            `}
            </style>
            <div
                style={{
                    margin: '0 clamp(12px, 4vw, 2rem) 18px',
                    padding: '12px clamp(14px, 3vw, 22px)',
                    borderRadius: '16px',
                    background: stripBg,
                    border: `1px solid ${stripBorder}`,
                    boxShadow: 'inset 0 1px 0 rgba(255,245,230,0.06), 0 4px 20px rgba(0,0,0,0.2)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '12px 14px',
                    justifyContent: 'space-between',
                    fontFamily: fontUi,
                }}
            >
                <p
                    style={{
                        margin: 0,
                        fontSize: '0.88rem',
                        fontWeight: 500,
                        lineHeight: 1.5,
                        flex: '1 1 min(100%, 280px)',
                        letterSpacing: '0.02em',
                        color: textSoft,
                        fontFamily: fontUi,
                    }}
                >
                    <span style={{ color: textLead, fontWeight: 600 }}>Nothing specific to search?</span>{' '}
                    <span style={{ color: textBody, fontWeight: 600 }}>OK—let’s </span>
                    {isReviewerMode ? (
                        <>
                            <span style={{ color: textCyan, fontWeight: 700 }}>match</span>
                            <span style={{ color: textBody, fontWeight: 600 }}> films to your </span>
                            <span style={{ color: textGold, fontWeight: 700 }}>mood</span>
                        </>
                    ) : (
                        <>
                            <span style={{ color: textWarm, fontWeight: 700 }}>match</span>
                            <span style={{ color: textBody, fontWeight: 600 }}> films to your </span>
                            <span style={{ color: textGold, fontWeight: 700 }}>mood</span>
                        </>
                    )}
                    <span style={{ color: textBody, fontWeight: 600 }}>.</span>
                </p>
                <div className="wm-mood-cta-actions">
                    <button
                        type="button"
                        onClick={onOpen}
                        aria-label="Open mood-based picks with AI"
                        title="Open mood picks"
                        className="wm-mood-cta-arrow"
                        style={{
                            border: `1px solid ${isReviewerMode ? 'rgba(122,184,212,0.45)' : 'rgba(200,160,80,0.4)'}`,
                            background: isReviewerMode
                                ? 'linear-gradient(145deg, rgba(122,184,212,0.2), rgba(90,152,180,0.08))'
                                : 'linear-gradient(145deg, rgba(200,132,60,0.22), rgba(212,160,96,0.08))',
                            boxShadow: `inset 0 1px 0 rgba(255,245,230,0.1), 0 4px 16px ${isReviewerMode ? 'rgba(122,184,212,0.15)' : 'rgba(200,132,60,0.15)'}`,
                        }}
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                            <path
                                d="M5 12h14M13 5l7 7-7 7"
                                stroke={accent}
                                strokeWidth="2.35"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                    <button
                        type="button"
                        onClick={onOpen}
                        className="wm-mood-cta-primary"
                        style={{
                            background: `linear-gradient(135deg, ${accent}, ${accent2})`,
                            color: '#0a0806',
                            boxShadow: `0 6px 22px ${isReviewerMode ? 'rgba(122,184,212,0.28)' : 'rgba(200,132,60,0.3)'}`,
                        }}
                    >
                        Mood based picks with AI
                    </button>
                </div>
            </div>
        </>
    );
}

function buildPageWindow(current, total, max = 7) {
    if (total <= max) return Array.from({ length: total }, (_, i) => i + 1);
    const half = Math.floor(max / 2);
    let start = Math.max(1, current - half);
    let end = Math.min(total, start + max - 1);
    if (end - start + 1 < max) start = Math.max(1, end - max + 1);
    const pages = [];
    for (let p = start; p <= end; p += 1) pages.push(p);
    return pages;
}

/**
 * Full-screen mood picker + results + paginated grid
 */
export default function AiMoodSearchModal({ open, onClose, onMovieClick, isReviewerMode }) {
    const accent = isReviewerMode ? '#7ab8d4' : '#c8843c';
    const accentMuted = isReviewerMode ? 'rgba(122,184,212,0.2)' : 'rgba(200,132,60,0.2)';

    const [draft, setDraft] = useState('');
    const [results, setResults] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const [lastMood, setLastMood] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async (moodText, pageNum) => {
        const m = String(moodText || '').trim();
        if (!m) {
            setError('Pick a mood below or describe how you feel in your own words.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const res = await movieService.recommendByMood(m, pageNum);
            const list = Array.isArray(res?.results) ? res.results : [];
            setResults(list);
            setPage(res?.page ?? pageNum);
            setTotalPages(Math.max(1, Number(res?.total_pages) || 1));
            const tr = res?.total_results;
            setTotalResults(typeof tr === 'number' && Number.isFinite(tr) ? tr : list.length);
            setLastMood(m);
        } catch (e) {
            setError(e?.message || 'Could not load suggestions.');
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!open) return;
        setDraft('');
        setResults([]);
        setPage(1);
        setTotalPages(1);
        setTotalResults(0);
        setLastMood('');
        setError('');
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, [open]);

    const onPreset = (phrase) => {
        setDraft(phrase);
        load(phrase, 1);
    };

    const onSubmitCustom = () => load(draft, 1);

    const goPage = (p) => {
        if (p < 1 || p > totalPages || p === page || !lastMood) return;
        load(lastMood, p);
    };

    if (!open) return null;

    const windowPages = buildPageWindow(page, totalPages, 7);

    const overlay = (
        <div
            className="ai-mood-modal-overlay"
            role="presentation"
            onClick={onClose}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: AI_MOOD_MODAL_Z,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                minHeight: '100dvh',
                boxSizing: 'border-box',
                paddingTop: 'max(12px, env(safe-area-inset-top, 0px))',
                paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
                paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))',
                paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
                background: 'rgba(4,3,2,0.78)',
                backdropFilter: 'blur(16px) saturate(1.2)',
                WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
            }}
        >
            <div
                className="ai-mood-modal-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ai-mood-modal-title"
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: 'min(960px, calc(100vw - 24px))',
                    maxWidth: '100%',
                    maxHeight: 'min(900px, calc(100dvh - max(24px, env(safe-area-inset-top, 0px)) - max(24px, env(safe-area-inset-bottom, 0px))))',
                    margin: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '22px',
                    overflow: 'hidden',
                    background: 'linear-gradient(165deg, rgba(26,22,18,0.98) 0%, rgba(10,8,6,0.99) 55%)',
                    border: `1px solid ${accentMuted}`,
                    boxShadow: '0 40px 100px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,245,230,0.04) inset',
                    flexShrink: 0,
                }}
            >
                {/* Header */}
                <div
                    className="ai-mood-modal-header"
                    style={{
                        flexShrink: 0,
                        padding: '18px 20px 16px',
                        borderBottom: '1px solid rgba(200,160,80,0.1)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                        background: 'linear-gradient(180deg, rgba(200,132,60,0.08) 0%, transparent 100%)',
                    }}
                >
                    <div style={{ minWidth: 0 }}>
                        <div
                            style={{
                                fontSize: '0.6rem',
                                fontWeight: 800,
                                letterSpacing: '0.18em',
                                textTransform: 'uppercase',
                                color: accent,
                                marginBottom: '6px',
                            }}
                        >
                            Weekend Mate · AI
                        </div>
                        <h2
                            id="ai-mood-modal-title"
                            style={{
                                margin: 0,
                                fontSize: 'clamp(1.15rem, 3vw, 1.45rem)',
                                fontWeight: 800,
                                color: '#f5ede0',
                                letterSpacing: '-0.02em',
                                lineHeight: 1.2,
                            }}
                        >
                            Mood search
                        </h2>
                        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: '#8a7868', lineHeight: 1.5, maxWidth: '520px' }}>
                            Tap how you feel—we map it to genres on the server—or describe your vibe, then browse pages of picks.
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={onClose}
                        style={{
                            flexShrink: 0,
                            width: '40px',
                            height: '40px',
                            borderRadius: '12px',
                            border: '1px solid rgba(200,160,80,0.2)',
                            background: 'rgba(8,6,4,0.6)',
                            color: '#c8a050',
                            cursor: 'pointer',
                            fontSize: '1.25rem',
                            lineHeight: 1,
                            fontFamily: 'inherit',
                        }}
                    >
                        ×
                    </button>
                </div>

                {/* Scroll body */}
                <div style={{ overflowY: 'auto', flex: 1, minHeight: 0, padding: '16px 20px 20px' }}>
                    <p style={{ margin: '0 0 10px', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.14em', color: '#6a5848', textTransform: 'uppercase' }}>
                        How do you feel?
                    </p>
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 140px), 1fr))',
                            gap: '10px',
                            marginBottom: '20px',
                        }}
                    >
                        {MOOD_PRESETS.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                disabled={loading}
                                onClick={() => onPreset(m.phrase)}
                                style={{
                                    textAlign: 'left',
                                    padding: '12px 14px',
                                    borderRadius: '14px',
                                    border: `1px solid ${lastMood && draft === m.phrase ? `${accent}55` : 'rgba(200,160,80,0.16)'}`,
                                    background:
                                        lastMood && draft === m.phrase
                                            ? `linear-gradient(145deg, ${accent}22, rgba(8,6,4,0.5))`
                                            : 'rgba(8,6,4,0.45)',
                                    cursor: loading ? 'wait' : 'pointer',
                                    fontFamily: 'inherit',
                                    transition: 'border-color 0.2s, background 0.2s',
                                }}
                            >
                                <div style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{m.emoji}</div>
                                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f0e8d8' }}>{m.label}</div>
                                <div style={{ fontSize: '0.65rem', color: '#7a6858', marginTop: '4px', lineHeight: 1.35 }}>{m.blurb}</div>
                            </button>
                        ))}
                    </div>

                    <p style={{ margin: '0 0 8px', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.14em', color: '#6a5848', textTransform: 'uppercase' }}>
                        Or describe in your own words
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                        <div style={{ flex: '1 1 220px', position: 'relative' }}>
                            <svg
                                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', opacity: 0.4 }}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke={accent}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        onSubmitCustom();
                                    }
                                }}
                                placeholder="e.g. I feel nostalgic for the 90s…"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    padding: '12px 14px 12px 44px',
                                    borderRadius: '12px',
                                    border: '1px solid rgba(200,160,80,0.22)',
                                    background: 'rgba(4,3,2,0.55)',
                                    color: '#f5ede0',
                                    fontSize: '0.88rem',
                                    fontFamily: 'inherit',
                                    outline: 'none',
                                }}
                            />
                        </div>
                        <button
                            type="button"
                            disabled={loading || !draft.trim()}
                            onClick={onSubmitCustom}
                            style={{
                                padding: '12px 22px',
                                borderRadius: '12px',
                                border: 'none',
                                fontWeight: 800,
                                fontSize: '0.85rem',
                                fontFamily: 'inherit',
                                cursor: loading || !draft.trim() ? 'not-allowed' : 'pointer',
                                opacity: loading || !draft.trim() ? 0.5 : 1,
                                background: `linear-gradient(135deg, ${accent}, ${isReviewerMode ? '#5a98b4' : '#d4a060'})`,
                                color: '#0a0806',
                            }}
                        >
                            {loading ? 'Searching…' : 'Search mood'}
                        </button>
                    </div>

                    {error ? (
                        <div
                            style={{
                                marginBottom: '14px',
                                padding: '10px 12px',
                                borderRadius: '10px',
                                background: 'rgba(232,115,90,0.1)',
                                border: '1px solid rgba(232,115,90,0.28)',
                                color: '#e8a090',
                                fontSize: '0.82rem',
                                lineHeight: 1.45,
                            }}
                        >
                            {error}
                        </div>
                    ) : null}

                    {lastMood ? (
                        <div style={{ marginBottom: '12px', fontSize: '0.78rem', color: '#8a7868' }}>
                            Showing page <strong style={{ color: '#d4c4b0' }}>{page}</strong> of{' '}
                            <strong style={{ color: '#d4c4b0' }}>{totalPages}</strong>
                            {totalResults ? (
                                <span style={{ marginLeft: '8px', color: '#6a5848' }}>
                                    · {totalResults.toLocaleString()} titles in this set
                                </span>
                            ) : null}
                            <div style={{ marginTop: '6px', color: '#7a6858', fontStyle: 'italic' }}>
                                &ldquo;{lastMood}&rdquo;
                            </div>
                        </div>
                    ) : null}

                    {loading && !results.length ? (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    border: `3px solid ${accentMuted}`,
                                    borderTopColor: accent,
                                    animation: 'spin 0.75s linear infinite',
                                }}
                            />
                        </div>
                    ) : null}

                    {results.length > 0 ? (
                        <>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 118px), 1fr))',
                                    gap: '14px',
                                    marginBottom: '20px',
                                    opacity: loading ? 0.55 : 1,
                                    transition: 'opacity 0.2s',
                                }}
                            >
                                {results.map((movie) => (
                                    <MoodPosterCard
                                        key={`${movie.id}-${page}`}
                                        movie={movie}
                                        onClick={() => {
                                            onClose();
                                            onMovieClick(movie);
                                        }}
                                    />
                                ))}
                            </div>

                            {totalPages > 1 ? (
                                <div
                                    style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        paddingTop: '8px',
                                        borderTop: '1px solid rgba(200,160,80,0.1)',
                                    }}
                                >
                                    <button
                                        type="button"
                                        disabled={loading || page <= 1}
                                        onClick={() => goPage(page - 1)}
                                        style={{
                                            padding: '8px 14px',
                                            borderRadius: '10px',
                                            border: '1px solid rgba(200,160,80,0.25)',
                                            background: 'rgba(8,6,4,0.5)',
                                            color: '#c8a050',
                                            fontWeight: 700,
                                            fontSize: '0.78rem',
                                            cursor: loading || page <= 1 ? 'not-allowed' : 'pointer',
                                            fontFamily: 'inherit',
                                            opacity: page <= 1 ? 0.45 : 1,
                                        }}
                                    >
                                        ← Prev
                                    </button>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                                        {windowPages[0] > 1 ? (
                                            <>
                                                <PageBtn p={1} current={page} go={goPage} disabled={loading} accent={accent} />
                                                {windowPages[0] > 2 ? (
                                                    <span style={{ color: '#5a5048', padding: '0 4px', fontSize: '0.8rem' }}>…</span>
                                                ) : null}
                                            </>
                                        ) : null}
                                        {windowPages.map((p) => (
                                            <PageBtn key={p} p={p} current={page} go={goPage} disabled={loading} accent={accent} />
                                        ))}
                                        {windowPages[windowPages.length - 1] < totalPages ? (
                                            <>
                                                {windowPages[windowPages.length - 1] < totalPages - 1 ? (
                                                    <span style={{ color: '#5a5048', padding: '0 4px', fontSize: '0.8rem' }}>…</span>
                                                ) : null}
                                                <PageBtn p={totalPages} current={page} go={goPage} disabled={loading} accent={accent} />
                                            </>
                                        ) : null}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={loading || page >= totalPages}
                                        onClick={() => goPage(page + 1)}
                                        style={{
                                            padding: '8px 14px',
                                            borderRadius: '10px',
                                            border: '1px solid rgba(200,160,80,0.25)',
                                            background: 'rgba(8,6,4,0.5)',
                                            color: '#c8a050',
                                            fontWeight: 700,
                                            fontSize: '0.78rem',
                                            cursor: loading || page >= totalPages ? 'not-allowed' : 'pointer',
                                            fontFamily: 'inherit',
                                            opacity: page >= totalPages ? 0.45 : 1,
                                        }}
                                    >
                                        Next →
                                    </button>
                                </div>
                            ) : null}
                        </>
                    ) : null}

                    {!loading && lastMood && results.length === 0 && !error ? (
                        <p style={{ color: '#7a6850', fontSize: '0.88rem', textAlign: 'center', padding: '32px 12px' }}>
                            No movies on this page. Try another mood or page.
                        </p>
                    ) : null}
                </div>
            </div>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @media (max-width: 640px) {
                    .ai-mood-modal-overlay {
                        align-items: flex-start !important;
                        padding-top: max(8px, env(safe-area-inset-top, 0px)) !important;
                    }
                    .ai-mood-modal-dialog {
                        border-radius: 16px !important;
                        max-height: calc(100dvh - max(16px, env(safe-area-inset-top, 0px)) - max(16px, env(safe-area-inset-bottom, 0px))) !important;
                        width: 100% !important;
                    }
                }
                @media (max-width: 640px) and (max-height: 720px) {
                    .ai-mood-modal-dialog .ai-mood-modal-header {
                        padding: 14px 16px 12px !important;
                    }
                }
            `}</style>
        </div>
    );

    return createPortal(overlay, document.body);
}

function PageBtn({ p, current, go, disabled, accent }) {
    const active = p === current;
    return (
        <button
            type="button"
            disabled={disabled || active}
            onClick={() => go(p)}
            style={{
                minWidth: '36px',
                padding: '8px 10px',
                borderRadius: '10px',
                border: active ? `1px solid ${accent}66` : '1px solid rgba(200,160,80,0.2)',
                background: active ? `${accent}28` : 'rgba(8,6,4,0.45)',
                color: active ? '#f5ede0' : '#a89880',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: disabled || active ? 'default' : 'pointer',
                fontFamily: 'inherit',
            }}
        >
            {p}
        </button>
    );
}
