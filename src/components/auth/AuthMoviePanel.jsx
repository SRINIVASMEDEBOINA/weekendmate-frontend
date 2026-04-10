import React, { useEffect, useState } from 'react';

const ROTATE_MS = 2800;

const TMDB_W780 = 'https://image.tmdb.org/t/p/w780';

const CARD_BG = '#0e0c0a';

/** Lets the poster read through; text stays legible at the bottom */
const POSTER_OVERLAY =
    'linear-gradient(180deg, rgba(4,5,8,0.2) 0%, rgba(4,5,8,0.38) 42%, rgba(3,2,2,0.88) 100%)';

/**
 * Masks top/bottom: JPEG/PNG posters often have a 1–2px white fringe; border-radius clipping
 * also shows a hairline. This layer sits above the art.
 */
const POSTER_EDGE_VIGNETTE = `linear-gradient(180deg, ${CARD_BG} 0%, rgba(14,12,10,0.94) 5px, transparent 24px, transparent calc(100% - 24px), rgba(14,12,10,0.94) calc(100% - 5px), ${CARD_BG} 100%)`;

function cardBackground(posterUrl) {
    return {
        backgroundColor: CARD_BG,
        backgroundImage: `${POSTER_EDGE_VIGNETTE}, ${POSTER_OVERLAY}, url(${posterUrl})`,
        /* Slightly oversize poster so fringe is outside the rounded clip */
        backgroundSize: 'cover, cover, 108% 108%',
        backgroundPosition: 'center, center, center',
        backgroundRepeat: 'no-repeat, no-repeat, no-repeat',
    };
}

/** Login — verified TMDB poster paths */
const MOVIES_LOGIN = [
    {
        title: '3',
        year: '2012',
        director: 'Aishwarya Rajinikanth',
        genre: 'Love · Comedy',
        rating: '7.4',
        poster: `https://i.pinimg.com/736x/30/5a/49/305a4911b39e43efd7aba1646e055503.jpg`,
    },
    {
        title: 'Krishna Gaadi Veera Prema Gaadha',
        year: '2016',
        director: 'Hanu Raghavapudi',
        genre: 'Comedy · Drama',
        rating: '7.4',
        poster: `https://image.pmgstatic.com/cache/resized/w663/files/images/film/posters/160/814/160814490_1bac4b.jpg`,
    },
    {
        title: 'Psycho',
        year: '2020',
        director: 'Mysskin',
        genre: 'Drama · Thriller',
        rating: '6.2',
        poster: `https://m.media-amazon.com/images/M/MV5BMDNiYTRkNjMtZDI2ZS00MWQwLTk1MDYtODllMmYzYjRmYjA4XkEyXkFqcGc@._V1_.jpg`,
    },
];

/** Register — different Indian trio, same TMDB CDN */
const MOVIES_REGISTER = [
    {
        title: '96',
        year: '2018',
        director: 'C. Prem Kumar',
        genre: 'Love · Drama',
        rating: '8.5',
        poster: `https://resizing.flixster.com/-XZAfHZM39UwaGJIFWKAE8fS0ak=/v3/t/assets/p15911775_p_v8_ab.jpg`,
    },
    {
        title: 'Andala Rakshasi',
        year: '2012',
        director: 'Hanu Raghavapudi',
        genre: 'Romance · Drama',
        rating: '6.8',
        poster: `https://m.media-amazon.com/images/S/pv-target-images/d61a3d440c907ba16be6d17b968eb309816fa135b45aed1817cc940f8044c661.jpg`,
    },
    {
        title: 'Gamyam',
        year: '2008',
        director: 'Krish Jagarlamudi',
        genre: 'Drama · Love',
        rating: '8.3',
        poster: `https://preview.redd.it/if-gamyam-is-made-today-im-100-confident-that-whole-movie-v0-hxnrbobw01kg1.jpeg?width=640&crop=smart&auto=webp&s=ef6f9e41ace97c871ddeb9ece98fd8342210158c`,
    },
];

const MOVIES_BY_VARIANT = {
    login: MOVIES_LOGIN,
    register: MOVIES_REGISTER,
};

/** Bottom strip — original mixed poster URLs (not the hero TMDB set) */
const POSTER_STRIP_URLS = [
    'https://mir-s3-cdn-cf.behance.net/project_modules/1400/24623b111384271.6000a082a190a.png',
    'https://i.pinimg.com/736x/69/85/2b/69852b991f3b0832e1e4a03b6492f280.jpg',
    'https://i.pinimg.com/474x/ef/d8/0f/efd80f15c387d0f776176312ec2c849f.jpg',
    'https://i.pinimg.com/736x/8e/4e/13/8e4e131e7ee47cfbbd48b9e9ccffda23.jpg',
    'https://i.redd.it/lf4lwoqi21uc1.jpeg',
    'https://theartflex.com/cdn/shop/files/arjunreddy.jpg?v=1750155766&width=1445',
    'https://m.media-amazon.com/images/M/MV5BMGQ5OTA0NmUtMTI4ZS00NGQwLWJlOWUtYjI2MWMyZjJjN2Y0XkEyXkFqcGc@._V1_.jpg',
    'https://images.fandango.com/ImageRenderer/0/0/redesign/static/img/default_poster.png/0/images/masterrepository/fandango/206645/adirindhi-posterartfinal.jpg',
    'https://i.pinimg.com/736x/f2/7b/3a/f27b3a3230a5548db6987bdffb574977.jpg',
    'https://a.ltrbxd.com/resized/film-poster/2/2/4/4/1/2/224412-poojai-0-230-0-345-crop.jpg?v=950888791b',
    'https://media.themoviedb.org/t/p/w500/bHjMjCmtpfQzQoDjiL9rWWo4ahd.jpg',
];

const stripScrollImages = [...POSTER_STRIP_URLS, ...POSTER_STRIP_URLS, ...POSTER_STRIP_URLS];

function CardFace({ movie }) {
    return (
        <>
            <div className="auth-card-rating">
                <span className="auth-rating-star">★</span>
                {movie.rating} · IMDb
            </div>
            <div className="auth-card-copy">
                <div className="auth-card-genre">{movie.genre}</div>
                <div className="auth-card-title auth-card-title--plain">{movie.title}</div>
                <div className="auth-card-director">
                    {movie.director} · {movie.year}
                </div>
            </div>
            <div className="auth-card-badge">In your weekend queue</div>
        </>
    );
}

/**
 * @param {{ variant?: 'login' | 'register' }} props
 */
const AuthMoviePanel = ({ variant = 'login' }) => {
    const [step, setStep] = useState(0);
    const movies = MOVIES_BY_VARIANT[variant] ?? MOVIES_BY_VARIANT.login;

    useEffect(() => {
        const id = window.setInterval(() => {
            setStep((s) => (s + 1) % 3);
        }, ROTATE_MS);
        return () => window.clearInterval(id);
    }, []);

    const nowShowingLabel =
        variant === 'register' ? 'Now showing — Indian cinema picks' : 'Now showing on 32+ platforms';

    const current = movies[step];

    return (
        <div className="auth-visual" aria-hidden="true">
            <div className="auth-cinema-bg" />
            <div className="auth-scanlines" />

            <div className="auth-visual-content">
                <div className="auth-visual-main">
                    <div className="auth-now-showing">
                        <span className="auth-now-dot" />
                        {nowShowingLabel}
                    </div>

                    <div className="auth-card-stack">
                        <div className="auth-stack-deco auth-stack-deco--back" />
                        <div className="auth-stack-deco auth-stack-deco--mid" />

                        <div
                            key={`${variant}-${step}`}
                            className="auth-movie-card auth-card-hero"
                            style={cardBackground(current.poster)}
                        >
                            <CardFace movie={current} />
                        </div>

                        <div className="auth-float-chip auth-chip-1">🎬 Now showing</div>
                        <div className="auth-float-chip auth-chip-2">
                            <span className="auth-chip-dot" />
                            32+ platforms
                        </div>

                        <div className="auth-stat-float">
                            <span className="auth-stat-num">4.9</span>
                            <div>
                                <div className="auth-stat-stars">★★★★★</div>
                                <div className="auth-stat-label">Weekend Mate</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="auth-poster-strip-wrap">
                    <div className="auth-poster-strip">
                        {stripScrollImages.map((src, i) => (
                            <div key={`${src}-${i}`} className="auth-poster-thumb">
                                <img src={src} alt="" loading="lazy" decoding="async" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthMoviePanel;
