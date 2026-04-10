import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getStoredUser } from '../services/authService';
import { reviewerService, normalizeReviewerSuggestions } from '../services/reviewerService';
import { movieService } from '../services/movieService';
import { favoriteReviewerService } from '../services/favoriteReviewerService';
import ReviewerAvatar from '../components/ReviewerAvatar';

const POSTER = 'https://image.tmdb.org/t/p/w500';
const SEE_ALL_THRESHOLD = 6;

async function resolveMovieRows(ids) {
    const list = Array.isArray(ids) ? ids : [];
    return Promise.all(
        list.map(async (movieId) => {
            try {
                const full = await movieService.getFullMovie(movieId);
                return full?.details ? { ...full.details, id: movieId } : { id: movieId, title: `Movie #${movieId}` };
            } catch {
                return { id: movieId, title: `Movie #${movieId}` };
            }
        })
    );
}

function MoviePosterCard({ m, compact }) {
    return (
        <div
            style={{
                border: '1px solid rgba(200,160,80,0.16)',
                borderRadius: compact ? '12px' : '14px',
                overflow: 'hidden',
                background: '#14100c',
                height: '100%',
                boxShadow: compact ? '0 8px 24px rgba(0,0,0,0.35)' : '0 12px 32px rgba(0,0,0,0.4)',
            }}
        >
            {m.poster_path ? (
                <img src={`${POSTER}${m.poster_path}`} alt="" style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', display: 'block' }} />
            ) : (
                <div
                    style={{
                        width: '100%',
                        aspectRatio: '2/3',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#7a6850',
                        fontSize: compact ? '0.75rem' : '0.82rem',
                    }}
                >
                    No poster
                </div>
            )}
            <div style={{ padding: compact ? '10px 10px 12px' : '12px 14px' }}>
                <div
                    style={{
                        fontSize: compact ? '0.8rem' : '0.88rem',
                        fontWeight: 700,
                        marginBottom: compact ? '6px' : '4px',
                        lineHeight: 1.3,
                        display: '-webkit-box',
                        WebkitLineClamp: compact ? 2 : 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}
                >
                    {m.title}
                </div>
                <div style={{ fontSize: compact ? '0.72rem' : '0.78rem', color: '#a08060' }}>
                    ★ {Number(m.vote_average || 0).toFixed(1)}
                    {!compact ? ` · ${m.release_date?.slice(0, 4) || 'N/A'}` : null}
                </div>
            </div>
        </div>
    );
}

/** One row: natural poster width; overflow hidden until “See all”. */
function MoviePickRowStrip({ movies }) {
    if (!movies.length) return null;
    return (
        <div
            style={{
                display: 'flex',
                flexWrap: 'nowrap',
                gap: '16px',
                width: '100%',
                overflow: 'hidden',
                justifyContent: 'flex-start',
            }}
        >
            {movies.map((m) => (
                <div
                    key={m.id}
                    style={{
                        flex: '0 0 auto',
                        width: 'clamp(132px, 18.5vw, 176px)',
                        minWidth: 0,
                    }}
                >
                    <MoviePosterCard m={m} compact />
                </div>
            ))}
        </div>
    );
}

function MoviePickGrid({ movies }) {
    if (!movies.length) return null;
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '18px' }}>
            {movies.map((m) => (
                <MoviePosterCard key={m.id} m={m} compact={false} />
            ))}
        </div>
    );
}

function PickSection({ title, emoji, accentBorder, movies, expanded, onToggleExpand, emptyMessage }) {
    if (!movies.length) {
        return (
            <section>
                <SectionHeader title={title} emoji={emoji} accentBorder={accentBorder} count={0} />
                <p style={{ color: '#7a6850', fontSize: '0.88rem', margin: 0 }}>{emptyMessage || 'Nothing here yet.'}</p>
            </section>
        );
    }
    const showToggle = movies.length > SEE_ALL_THRESHOLD;
    return (
        <section>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginBottom: '14px',
                    paddingBottom: '10px',
                    borderBottom: `1px solid ${accentBorder}`,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span style={{ fontSize: '1.2rem' }}>{emoji}</span>
                    <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f5ede0' }}>{title}</h2>
                    <span style={{ fontSize: '0.75rem', color: '#7a6850', fontWeight: 600 }}>({movies.length})</span>
                </div>
                {showToggle ? (
                    <button
                        type="button"
                        onClick={onToggleExpand}
                        style={{
                            border: '1px solid rgba(200,160,80,0.35)',
                            background: 'rgba(200,160,80,0.08)',
                            color: '#d4a050',
                            borderRadius: '999px',
                            padding: '8px 16px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            flexShrink: 0,
                        }}
                    >
                        {expanded ? 'Show less' : `See all (${movies.length})`}
                    </button>
                ) : null}
            </div>
            {expanded ? <MoviePickGrid movies={movies} /> : <MoviePickRowStrip movies={movies} />}
        </section>
    );
}

function SectionHeader({ title, emoji, accentBorder, count }) {
    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '14px',
                paddingBottom: '10px',
                borderBottom: `1px solid ${accentBorder}`,
            }}
        >
            <span style={{ fontSize: '1.2rem' }}>{emoji}</span>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f5ede0' }}>{title}</h2>
            <span style={{ fontSize: '0.75rem', color: '#7a6850', fontWeight: 600 }}>({count})</span>
        </div>
    );
}

const ReviewerProfile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [profile, setProfile] = useState(null);
    const [weeklyMovies, setWeeklyMovies] = useState([]);
    const [allTimeMovies, setAllTimeMovies] = useState([]);
    const [isFavorite, setIsFavorite] = useState(false);
    const [favBusy, setFavBusy] = useState(false);
    const [favToast, setFavToast] = useState('');
    const [seeAllWeek, setSeeAllWeek] = useState(false);
    const [seeAllAllTime, setSeeAllAllTime] = useState(false);

    const session = getStoredUser();
    const isOwnProfile = session?.userId != null && String(session.userId) === String(id);

    useEffect(() => {
        if (!getStoredUser()?.token) {
            navigate('/login', { replace: true });
            return;
        }

        const load = async () => {
            try {
                setLoading(true);
                const [data, favList, allRev] = await Promise.all([
                    reviewerService.getReviewerProfile(id),
                    favoriteReviewerService.getFavorites().catch(() => []),
                    reviewerService.getAllReviewers().catch(() => []),
                ]);
                const row = Array.isArray(allRev) ? allRev.find((r) => String(r?.id) === String(id)) : null;
                const merged = {
                    ...data,
                    email: data?.email ?? data?.userEmail ?? row?.email,
                    profilePhoto: data?.profilePhoto ?? data?.profile_photo ?? row?.profilePhoto ?? row?.profile_photo,
                    reviewerName: data?.reviewerName ?? data?.username ?? row?.username,
                    username: data?.username ?? row?.username ?? data?.reviewerName,
                    about: data?.about ?? row?.about,
                };
                setProfile(merged);
                setIsFavorite((Array.isArray(favList) ? favList : []).some((f) => String(f.id) === String(id)));

                let email = String(merged?.email ?? '').trim();
                if (!email) {
                    email = String(row?.email ?? '').trim();
                }

                if (email) {
                    const lists = await reviewerService.fetchSuggestionIdListsForReviewerEmail(email);
                    const [wRows, aRows] = await Promise.all([
                        resolveMovieRows(lists.weekly),
                        resolveMovieRows(lists.allTime),
                    ]);
                    setWeeklyMovies(wRows);
                    setAllTimeMovies(aRows);
                } else {
                    const { weekly, allTime } = normalizeReviewerSuggestions(merged);
                    const [wRows, aRows] = await Promise.all([resolveMovieRows(weekly), resolveMovieRows(allTime)]);
                    setWeeklyMovies(wRows);
                    setAllTimeMovies(aRows);
                }
            } catch (e) {
                setError(e.message || 'Could not load reviewer profile');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id, navigate]);

    useEffect(() => {
        setSeeAllWeek(false);
        setSeeAllAllTime(false);
    }, [id]);

    const handleAddFavorite = async () => {
        if (isOwnProfile || isFavorite) return;
        setFavBusy(true);
        setFavToast('');
        try {
            const msg = await favoriteReviewerService.addFavorite(id);
            setIsFavorite(true);
            setFavToast(typeof msg === 'string' ? msg : 'Added to favorites');
            window.setTimeout(() => setFavToast(''), 3000);
        } catch (e) {
            setFavToast(e.message || 'Could not add favorite');
            window.setTimeout(() => setFavToast(''), 4000);
        } finally {
            setFavBusy(false);
        }
    };

    const handleRemoveFavorite = async () => {
        if (isOwnProfile || !isFavorite) return;
        setFavBusy(true);
        setFavToast('');
        try {
            const msg = await favoriteReviewerService.removeFavorite(id);
            setIsFavorite(false);
            setFavToast(typeof msg === 'string' ? msg : 'Reviewer removed from favorites');
            window.setTimeout(() => setFavToast(''), 3000);
        } catch (e) {
            setFavToast(e.message || 'Could not remove favorite');
            window.setTimeout(() => setFavToast(''), 4000);
        } finally {
            setFavBusy(false);
        }
    };

    return (
        <div style={{ minHeight: '100dvh', background: '#0c0a08', color: '#f5ede0', padding: 'max(16px, env(safe-area-inset-top)) clamp(12px, 4vw, 1.25rem) max(28px, env(safe-area-inset-bottom))' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
                <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    style={{
                        marginBottom: '14px',
                        border: '1px solid rgba(200,160,80,0.25)',
                        background: 'transparent',
                        color: '#c8a050',
                        borderRadius: '999px',
                        padding: '8px 14px',
                        cursor: 'pointer',
                        fontWeight: 700,
                    }}
                >
                    ← Back to dashboard
                </button>

                {loading ? <p style={{ color: '#a08060' }}>Loading profile...</p> : null}
                {error ? <p style={{ color: '#e8735a' }}>{error}</p> : null}

                {!loading && !error ? (
                    <>
                        <div
                            style={{
                                border: '1px solid rgba(122,184,212,0.22)',
                                background: 'linear-gradient(135deg, rgba(22,28,32,0.92) 0%, rgba(12,10,8,0.96) 100%)',
                                borderRadius: '16px',
                                padding: '16px 18px',
                                marginBottom: '22px',
                                boxShadow: '0 16px 48px rgba(0,0,0,0.45)',
                            }}
                        >
                            {favToast ? (
                                <div
                                    style={{
                                        marginBottom: '12px',
                                        padding: '8px 12px',
                                        borderRadius: '10px',
                                        background: 'rgba(143,190,138,0.12)',
                                        border: '1px solid rgba(143,190,138,0.25)',
                                        color: '#b8d8b0',
                                        fontSize: '0.8rem',
                                        fontWeight: 600,
                                    }}
                                >
                                    {favToast}
                                </div>
                            ) : null}
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    justifyContent: 'space-between',
                                    gap: '16px',
                                    flexWrap: 'wrap',
                                }}
                            >
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 'clamp(14px, 3vw, 22px)',
                                        flex: '1 1 240px',
                                        minWidth: 0,
                                    }}
                                >
                                    <div
                                        style={{
                                            flexShrink: 0,
                                            padding: '3px',
                                            borderRadius: '50%',
                                            background: 'linear-gradient(135deg, rgba(122,184,212,0.35), rgba(200,160,80,0.25))',
                                        }}
                                    >
                                        <ReviewerAvatar
                                            reviewer={{
                                                ...profile,
                                                username: profile?.reviewerName || profile?.username,
                                                profilePhoto: profile?.profilePhoto ?? profile?.profile_photo,
                                            }}
                                            size={88}
                                        />
                                    </div>
                                    <div style={{ minWidth: 0, textAlign: 'left', paddingTop: '2px' }}>
                                        <div
                                            style={{
                                                fontSize: '0.65rem',
                                                letterSpacing: '0.14em',
                                                textTransform: 'uppercase',
                                                color: '#7ab8d4',
                                                fontWeight: 800,
                                                marginBottom: '6px',
                                            }}
                                        >
                                            Reviewer profile
                                        </div>
                                        <h1
                                            style={{
                                                margin: '0 0 8px',
                                                fontSize: 'clamp(1.25rem, 2.8vw, 1.55rem)',
                                                fontWeight: 800,
                                                lineHeight: 1.2,
                                                letterSpacing: '-0.02em',
                                            }}
                                        >
                                            {profile?.reviewerName || profile?.username || `Reviewer #${id}`}
                                        </h1>
                                        {profile?.about ? (
                                            <p
                                                style={{
                                                    margin: '0 0 10px',
                                                    color: '#b8a898',
                                                    fontSize: '0.88rem',
                                                    lineHeight: 1.5,
                                                    maxWidth: '52ch',
                                                }}
                                            >
                                                {profile.about}
                                            </p>
                                        ) : null}
                                        <p style={{ margin: 0, color: '#8a7868', fontSize: '0.82rem' }}>
                                            <strong style={{ color: '#7ab8d4' }}>{weeklyMovies.length}</strong> this week
                                            <span style={{ margin: '0 8px', opacity: 0.4 }}>·</span>
                                            <strong style={{ color: '#d4a050' }}>{allTimeMovies.length}</strong> all-time
                                        </p>
                                    </div>
                                </div>
                                {!isOwnProfile ? (
                                    <div
                                        style={{
                                            flexShrink: 0,
                                            marginLeft: 'auto',
                                            alignSelf: 'center',
                                            display: 'flex',
                                            alignItems: 'center',
                                        }}
                                    >
                                        {isFavorite ? (
                                            <button
                                                type="button"
                                                disabled={favBusy}
                                                onClick={handleRemoveFavorite}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '8px 16px',
                                                    borderRadius: '999px',
                                                    border: '1px solid rgba(200,120,100,0.45)',
                                                    background: 'rgba(40,24,22,0.85)',
                                                    color: '#e8a898',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    whiteSpace: 'nowrap',
                                                    cursor: favBusy ? 'wait' : 'pointer',
                                                    fontFamily: 'inherit',
                                                    opacity: favBusy ? 0.75 : 1,
                                                }}
                                            >
                                                {favBusy ? 'Removing…' : '✕ Remove from favorites'}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={favBusy}
                                                onClick={handleAddFavorite}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '8px 16px',
                                                    borderRadius: '999px',
                                                    border: 'none',
                                                    cursor: favBusy ? 'wait' : 'pointer',
                                                    fontFamily: 'inherit',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    background: 'linear-gradient(135deg, #e8b848, #c8843c)',
                                                    color: '#1a1208',
                                                    boxShadow: '0 4px 16px rgba(200,132,60,0.3)',
                                                    opacity: favBusy ? 0.75 : 1,
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                <span>⭐</span> {favBusy ? 'Adding…' : 'Add to favorites'}
                                            </button>
                                        )}
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        {weeklyMovies.length === 0 && allTimeMovies.length === 0 ? (
                            <p style={{ color: '#a08060' }}>No picks published yet.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                                <PickSection
                                    title="This week's picks"
                                    emoji="📅"
                                    accentBorder="rgba(122,184,212,0.2)"
                                    movies={weeklyMovies}
                                    expanded={seeAllWeek}
                                    onToggleExpand={() => setSeeAllWeek((v) => !v)}
                                    emptyMessage="No weekly spotlight yet."
                                />
                                <PickSection
                                    title="All-time hall"
                                    emoji="🏆"
                                    accentBorder="rgba(200,160,80,0.22)"
                                    movies={allTimeMovies}
                                    expanded={seeAllAllTime}
                                    onToggleExpand={() => setSeeAllAllTime((v) => !v)}
                                    emptyMessage="No all-time list yet."
                                />
                            </div>
                        )}
                    </>
                ) : null}
            </div>
        </div>
    );
};

export default ReviewerProfile;
