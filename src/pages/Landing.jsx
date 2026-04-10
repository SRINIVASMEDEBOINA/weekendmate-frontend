import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRAND_LOGO_SRC } from '../brand/brandAssets';

/* ─── DATA ─────────────────────────────────────────────── */
/* ~80% South Indian (Telugu, Tamil, Kannada, Malayalam), ~20% Hindi */
const MOVIES = [
  { title: 'RRR', year: '2022', genre: 'Action', rating: '8.0', bg: 'linear-gradient(160deg,#2d1008,#8b2500)', icon: '🔥', poster: 'https://upload.wikimedia.org/wikipedia/en/d/d7/RRR_Poster.jpg' },
  { title: 'Kantara', year: '2022', genre: 'Drama', rating: '8.2', bg: 'linear-gradient(160deg,#1a2a0a,#3d5010)', icon: '🌾', poster: 'https://pbs.twimg.com/media/GvO-Sy6WMAAYb2i.jpg' },
  { title: 'KGF Chapter 2', year: '2022', genre: 'Action', rating: '8.3', bg: 'linear-gradient(160deg,#1a1008,#4a3018)', icon: '👑', poster: 'https://posterwa.com/cdn/shop/files/KGF1_1efddd90-f686-4e72-b6d7-10f976ad1c88.jpg?v=1693928797' },
  { title: 'Jailer', year: '2023', genre: 'Action', rating: '7.8', bg: 'linear-gradient(160deg,#0a0a12,#1a1a3a)', icon: '⛓️', poster: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRi9u61AL0AbcQsAbM5UBz9x1jnVle_1FUFfg&s' },
  { title: 'Premalu', year: '2024', genre: 'Romance', rating: '8.1', bg: 'linear-gradient(160deg,#1a0a2a,#4a2060)', icon: '💜', poster: 'https://assets-in.bmscdn.com/iedb/movies/images/mobile/thumbnail/xlarge/premalu-telugu-et00389637-1709549109.jpg' },
  { title: 'Vikram', year: '2022', genre: 'Action', rating: '8.4', bg: 'linear-gradient(160deg,#0a1218,#1a3048)', icon: '🎭', poster: 'https://m.media-amazon.com/images/M/MV5BNDEyMWQ0ZDktNTY0MC00YWRkLWFlMjQtMDUxMjRlMDhmMmRlXkEyXkFqcGc@._V1_.jpg' },
  { title: 'Baahubali 2', year: '2017', genre: 'Epic', rating: '8.2', bg: 'linear-gradient(160deg,#2a1808,#6b3020)', icon: '⚔️', poster: 'https://upload.wikimedia.org/wikipedia/en/thumb/9/93/Baahubali_2_The_Conclusion_poster.jpg/250px-Baahubali_2_The_Conclusion_poster.jpg' },
  { title: 'Jai Bhim', year: '2021', genre: 'Drama', rating: '8.9', bg: 'linear-gradient(160deg,#1a0a0a,#3a1010)', icon: '⚖️', poster: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRBWWMaFp2nElsnPLACik8yl3TtOv-JGno-yQ&s' },
  { title: 'Dangal', year: '2016', genre: 'Sports', rating: '8.4', bg: 'linear-gradient(160deg,#0a1a2a,#103050)', icon: '🤼', poster: 'https://lh6.googleusercontent.com/proxy/VlEXBKEu7ThFL1FCCWwe2i0HEIH0b_UjlastXT0ceXcitH8QvSuOknJMV0FYBJLMbmZGmztT252DsoQ7Y40RfcO8Rgwfr_VQbERXTUHZ' },
  { title: 'Gully Boy', year: '2019', genre: 'Drama', rating: '7.9', bg: 'linear-gradient(160deg,#1a1020,#301828)', icon: '🎤', poster: 'https://m.media-amazon.com/images/M/MV5BOWFkY2M3NDctZGEzMS00M2VmLTgzMTAtZWFiNjVmZDc5NWFjXkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg' },
];

const OTT_PLATFORMS = [
  { name: 'NETFLIX', color: '#E50914' },
  { name: 'Prime Video', color: '#00A8E0' },
  { name: 'Disney+ Hotstar', color: '#1A73E8' },
  { name: 'ZEE5', color: '#c8843c' },
  { name: 'Apple TV+', color: '#e0d8cc' },
  { name: 'SonyLIV', color: '#E50914' },
  { name: 'JioCinema', color: '#FF6B35' },
  { name: 'Mubi', color: '#f0c060' },
  { name: 'Max', color: '#B060F0' },
  { name: 'Hulu', color: '#1CE783' },
  { name: 'Peacock', color: '#FA7B12' },
  { name: 'Crunchyroll', color: '#FF6600' },
];

/**
 * Hero OTT wall — Simple Icons CDN (CC0). Multiple URLs = try next if slug 404s.
 * Empty logos → styled monogram fallback.
 */
const HERO_OTT_INDIAN = [
  { name: 'Netflix', color: '#E50914', logos: ['https://cdn.simpleicons.org/netflix'] },
  { name: 'Prime Video', color: '#00A8E0', logos: ['https://download.logo.wine/logo/Prime_Video/Prime_Video-Logo.wine.png'] },
  { name: 'Disney+ Hotstar', color: '#1A73E8', logos: ['https://static.vecteezy.com/system/resources/previews/046/437/282/non_2x/disney-plus-hotstar-app-icon-free-png.png'] },
  { name: 'ZEE5', color: '#e8b020', logos: ['https://upload.wikimedia.org/wikipedia/commons/5/5a/Zee5-official-logo.jpeg'] },
  { name: 'Sony LIV', color: '#e02020', logos: ['https://blog.reelgood.com/wp-content/uploads/2025/11/Sony-LIV-1024x683.png'] },
  { name: 'JioCinema', color: '#FF6B35', logos: ['https://img-cdn.publive.online/fit-in/640x430/filters:format(webp)/bmi/media/media_files/o4wxW0mgesTOt9CYEOlO.jpg'] },
  { name: 'Aha', color: '#ff6b2c', logos: ['https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Aha_OTT_Logo.svg/500px-Aha_OTT_Logo.svg.png?_=20210408112448'] },
  { name: 'SUN NXT', color: '#c41e3a', logos: ['https://static.vecteezy.com/system/resources/thumbnails/051/336/401/small_2x/sun-nxt-transparent-icon-free-png.png'] },
  { name: 'Hoichoi', color: '#7c3aed', logos: ['https://upload.wikimedia.org/wikipedia/commons/b/b0/Hoichoi-720p-transperant.png'] },
  { name: 'Lionsgate Play', color: '#c9a227', logos: ['https://www.campaignindia.in/media/CIN/20230720101142_lionsgateplay.png'] },
  { name: 'Discovery+', color: '#1e3a5f', logos: ['https://wp.cghnyc.com/media/DiscoveryPlus_ColorBand.jpg'] },
  { name: 'ManoramaMAX', color: '#0d9488', logos: ['https://upload.wikimedia.org/wikipedia/commons/f/fb/Manorama-Max.png'] },
  { name: 'Epic On', color: '#b45309', logos: ['https://upload.wikimedia.org/wikipedia/commons/9/94/Epic_On_logo.png'] },
  { name: 'Chaupal', color: '#dc2626', logos: ['https://upload.wikimedia.org/wikipedia/commons/a/a0/Chaupal-logo.jpg'] },
  { name: 'Stage', color: '#ea580c', logos: ['https://play-lh.googleusercontent.com/ZwvZF2sbxAGdNLICvwqAsehI5falaW4oAIK0Nd0L9k529FEBCCybxrLhrtzW8NlOfbA_6rY3TJWvRpPztDIfvnM'] },
  { name: 'Apple TV+', color: '#e0d8cc', logos: ['https://static.vecteezy.com/system/resources/previews/073/495/154/non_2x/apple-tv-logo-rounded-glossy-icon-with-transparent-background-free-png.png'] },
  { name: 'YouTube', color: '#ff0000', logos: ['https://cdn.simpleicons.org/youtube'] },
  { name: 'Google TV', color: '#4285f4', logos: ['https://cdn.simpleicons.org/googletv'] },
];

function monogramFromName(name) {
  const parts = String(name).replace(/\+/g, ' ').match(/[a-zA-Z0-9]+/g) || [];
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return '•';
}

function HeroOttBrandMark({ name, color, logos }) {
  const list = Array.isArray(logos) ? logos.filter(Boolean) : [];
  const [idx, setIdx] = useState(0);
  const src = list[idx];
  if (!src) {
    return <span className="hero-ott-fallback" style={{ color: '#f5ede0', borderColor: `${color}66` }}>{monogramFromName(name)}</span>;
  }
  return (
    <img
      key={src}
      src={src}
      alt=""
      className="hero-ott-logo-img"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

function rotateOtt(arr, n) {
  if (!arr.length) return [];
  const k = ((n % arr.length) + arr.length) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

/** 3-row marquee — each row starts at a different rotation so logos rarely line up in one column. */
function HeroOttShowcase({ items }) {
  const n = items.length;
  const third = n ? Math.floor(n / 3) : 0;
  const offsetMid = n ? (third + Math.max(2, Math.floor(n * 0.11))) % n : 0;
  let offsetLow = n ? (2 * third + Math.max(1, Math.floor(n * 0.07))) % n : 0;
  if (n > 2 && offsetLow === offsetMid) offsetLow = (offsetMid + Math.max(1, Math.floor(n * 0.19))) % n;
  const rows = [
    { duration: 52, reverse: false, offset: 0 },
    { duration: 76, reverse: true, offset: offsetMid },
    { duration: 62, reverse: false, offset: offsetLow },
  ];

  const scrollToPlatforms = () => {
    document.getElementById('platforms')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="hero-ott-showcase">
      <div className="hero-ott-head">
        <p className="hero-ott-headline">
          <span className="hero-ott-headline-num">32+</span>
          <span className="hero-ott-headline-title">OTT platforms</span>
          <span className="hero-ott-headline-sep" aria-hidden>
            ·
          </span>
          <span className="hero-ott-headline-rest">
            Curated across <span className="hero-ott-headline-hl">Indian</span> and{' '}
            <span className="hero-ott-headline-hl">global</span> apps
          </span>
        </p>
      </div>
      <button
        type="button"
        className="hero-ott-chip-btn"
        onClick={scrollToPlatforms}
        aria-label="View top Indian OTT platforms"
      >
        <span className="hero-ott-chip-btn-tag">Top</span>
        <span className="hero-ott-chip-btn-text">Top Indian OTTs</span>
        <span className="hero-ott-chip-btn-play" aria-hidden>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </button>
      <div className="hero-ott-stage" aria-hidden="true">
        {rows.map((row, ri) => {
          const seq = rotateOtt(items, row.offset);
          const doubled = [...seq, ...seq];
          return (
            <div key={ri} className="hero-ott-row-wrap">
              <div className="hero-ott-track">
                <div
                  className={`hero-ott-marquee${row.reverse ? ' hero-ott-marquee--rev' : ''}`}
                  style={{ animationDuration: `${row.duration}s` }}
                >
                  {doubled.map((p, i) => (
                    <div
                      key={`${ri}-${i}-${p.name}`}
                      className="hero-ott-tile"
                      style={{
                        borderColor: 'rgba(200,132,60,0.18)',
                        color: p.color,
                        background: `linear-gradient(165deg, rgba(200,132,60,0.07) 0%, rgba(8,6,4,0.55) 45%, rgba(6,5,4,0.72) 100%)`,
                        boxShadow: '0 6px 22px rgba(0,0,0,0.4)',
                      }}
                    >
                      <div className="hero-ott-logo-wrap">
                        <HeroOttBrandMark name={p.name} color={p.color} logos={p.logos} />
                      </div>
                      <span className="hero-ott-tile-name">{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TESTIMONIALS = [
  { initial: 'R', name: 'Rahul S.', tag: 'Sci-Fi Fanatic · Hyderabad', text: 'Finally an app that gets me. I used to spend 45 minutes choosing a movie. Now I just open Weekend Mate and boom — perfect pick every time.' },
  { initial: 'P', name: 'Priya K.', tag: 'Drama Enthusiast · Mumbai', text: 'The AI mood matching is uncanny. I told it I wanted something emotional but not heavy on a Sunday morning — it nailed it perfectly.' },
  { initial: 'A', name: 'Arjun M.', tag: 'Binge Watcher · Bangalore', text: 'Tracking movies across 6 OTT platforms was a nightmare. Now my entire watchlist lives in one gorgeous app. Absolute game changer.' },
];

/* ─── REVEAL HOOK ───────────────────────────────────────── */
function useReveal(threshold = 0.1) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.unobserve(el); } }, { threshold });
    obs.observe(el); return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

function Reveal({ children, delay = 0, y = 24, style = {} }) {
  const [ref, v] = useReveal();
  return (
    <div ref={ref} style={{ opacity: v ? 1 : 0, transform: v ? 'none' : `translateY(${y}px)`, transition: `opacity 0.7s ease ${delay}s, transform 0.7s ease ${delay}s`, ...style }}>
      {children}
    </div>
  );
}

/** Replace `poster` with `/posters/yourfile.jpg` when you have real assets; falls back to emoji + gradient on error. */
function PosterImage({ movie, wrapClass, imgClass, fallbackClass }) {
  const [err, setErr] = useState(false);
  const ok = Boolean(movie.poster) && !err;
  return (
    <div
      className={`${wrapClass || ''} ${ok ? 'poster-wrap--img' : 'poster-wrap--fallback'}`.trim()}
      style={!ok ? { background: movie.bg } : undefined}
    >
      {ok ? (
        <img className={imgClass || ''} src={movie.poster} alt="" loading="lazy" decoding="async" onError={() => setErr(true)} />
      ) : (
        <span className={fallbackClass || ''}>{movie.icon}</span>
      )}
    </div>
  );
}

/* ─── LANDING ───────────────────────────────────────────── */
export default function Landing() {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [moodSelected, setMoodSelected] = useState('😌 Chill');
  const movieRef = useRef(null);
  const drag = useRef({ down: false, startX: 0, scrollL: 0 });

  useEffect(() => { const t = setTimeout(() => setLoaded(true), 1600); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const onMD = e => { drag.current = { down: true, startX: e.pageX - movieRef.current.offsetLeft, scrollL: movieRef.current.scrollLeft }; };
  const onMU = () => { drag.current.down = false; };
  const onMM = e => {
    if (!drag.current.down) return;
    e.preventDefault();
    movieRef.current.scrollLeft = drag.current.scrollL - (e.pageX - movieRef.current.offsetLeft - drag.current.startX) * 1.4;
  };

  return (
    <div style={{ background: '#0a0806', color: '#f0e8d8', fontFamily: "'Outfit', sans-serif", overflowX: 'hidden' }}>
      <style>{CSS}</style>

      {/* ── LOADER ── */}
      <div className={`ldr ${loaded ? 'ldr-out' : ''}`}>
        <div className="ldr-core">
          {[...Array(8)].map((_, i) => <div key={i} className="ldr-hole" style={{ animationDelay: `${i * 0.1}s` }} />)}
          <div className="ldr-scan" />
        </div>
        <p className="ldr-label">Weekend Mate</p>
      </div>

      {/* ── NAVBAR ── */}
      <nav className={`nav ${scrolled ? 'nav-solid' : ''}`}>
        <a href="#home" className="nav-brand wm-brand">
          <img className="wm-brand__logo wm-brand__logo--nav" src={BRAND_LOGO_SRC} alt="" width={50} height={50} decoding="async" />
          <span className="wm-brand__wordmark wm-brand__wordmark--nav">
            <span className="wm-brand__weekend">Weekend</span>
            <span className="wm-brand__mate"> Mate</span>
          </span>
        </a>
        <ul className="nav-menu">
          {[['#home', 'Home'], ['#platforms', 'Platforms'], ['#features', 'Features'], ['#movies', 'Movies'], ['#about', 'Reviews']].map(([href, label]) => (
            <li key={href}><a href={href} className="nav-link">{label}</a></li>
          ))}
        </ul>
        <div className="nav-actions">
          <button type="button" className="btn-ghost" onClick={() => navigate('/register')}>
            Get Started
          </button>
          <button type="button" className="btn-gold" onClick={() => navigate('/login')}>
            Login
          </button>
        </div>
      </nav>

      {/* ════ HERO ════ */}
      <section id="home" className="hero-section">
        <div className="hero-noise" />
        <div className="hero-orb orb1" />
        <div className="hero-orb orb2" />
        <div className="hero-orb orb3" />

        <div className="hero-shell">
          <div className="hero-layout">
            <div className="hero-left">
              <div className="hero-pill fade-in" style={{ animationDelay: '0.1s' }}>
              <span className="pill-dot" />
              AI-Powered Cinema Companion
              </div>
              <h1 className="hero-h1 fade-in" style={{ animationDelay: '0.25s' }}>
                Find your <span className="h1-accent">perfect film</span> every weekend.
              </h1>
              <p className="hero-body fade-in" style={{ animationDelay: '0.4s' }}>
                No more scrolling. No more debate. Weekend Mate reads your mood and curates a queue you'll actually watch — across every platform you own.
              </p>
              <div className="hero-btns fade-in" style={{ animationDelay: '0.55s' }}>
                <button className="btn-primary" onClick={() => navigate('/login')}>
                  Start Free
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </button>
                <button className="btn-soft" onClick={() => navigate('/login')}>Watch Demo</button>
              </div>
              <div className="hero-proof fade-in" style={{ animationDelay: '0.7s' }}>
                <div className="proof-avatars">
                  {['R', 'P', 'A', 'K', 'M'].map((l, i) => (
                    <div key={i} className="proof-av" style={{ marginLeft: i ? '-10px' : 0, zIndex: 5 - i }}>{l}</div>
                  ))}
                </div>
                <div className="proof-text">
                  <span className="proof-num">50,000+</span> cinephiles watching smarter
                </div>
              </div>
            </div>
            <div className="hero-right-col" aria-hidden="true">
              <div className="hero-ott-panel">
                <HeroOttShowcase items={HERO_OTT_INDIAN} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TICKER ── */}
      <div className="ticker-bar">
        <div className="ticker-track">
          {[...Array(2)].map((_, pass) =>
            ['Netflix', 'Prime Video', 'Disney+ Hotstar', 'Apple TV+', 'ZEE5', 'SonyLIV', 'JioCinema', 'Mubi', 'Max', 'Hulu', 'Peacock', 'Crunchyroll', 'Shudder', 'Aha'].map((item, i) => (
              <span key={`${pass}-${i}`} className="ticker-item">{item}<span className="ticker-dot" /></span>
            ))
          )}
        </div>
      </div>

      {/* ════ PLATFORMS ════ */}
      <section id="platforms" className="sec platforms-sec">
        <div className="sec-inner">
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <Reveal><span className="eyebrow" style={{ justifyContent: 'center' }}>All Platforms</span></Reveal>
            <Reveal delay={0.08}><h2 className="sec-h2" style={{ textAlign: 'center', marginBottom: 0 }}>One app. Every stream.</h2></Reveal>
          </div>
          <div className="two-col">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingRight: '20px' }}>
              <Reveal delay={0.16}><p className="sec-body" style={{ fontSize: '1.05rem', maxWidth: '480px' }}>Track your watchlist across every major streaming service — from Netflix blockbusters to Mubi art-house gems — beautifully organised in one place.</p></Reveal>
              <Reveal delay={0.24}>
                <button className="btn-primary" style={{ marginTop: '32px' }} onClick={() => navigate('/login')}>
                  Connect Platforms
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </button>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <div className="ott-grid">
                {OTT_PLATFORMS.map(p => (
                  <div key={p.name} className="ott-tile">
                    <div className="ott-dot" style={{ background: p.color }} />
                    <span className="ott-name" style={{ color: p.color }}>{p.name}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ════ FEATURES ════ */}
      <section id="features" className="sec features-sec">
        <div className="sec-inner">
          <div className="feat-header">
            <Reveal><span className="eyebrow" style={{ justifyContent: 'center' }}>Why Weekend Mate</span></Reveal>
            <Reveal delay={0.08}><h2 className="sec-h2 feat-h2" style={{ marginBottom: 0 }}>Everything a film lover needs.</h2></Reveal>
          </div>

          <div className="feat-bento">

            {/* ── Card 1: Watchlist — row 1, col 1-2 (wide) ── */}
            <Reveal delay={0.05}>
              <div className="bento-card bento-watchlist">
                <div className="bento-num">01</div>
                <div className="bento-icon">🎬</div>
                <h3 className="bento-title">Build Your Watchlist</h3>
                <p className="bento-desc">Save movies all week as you discover them. When Friday hits, your perfect queue is waiting.</p>
                <div className="bento-mock-badges" aria-hidden>
                  {MOVIES.slice(0, 6).map((m) => (
                    <div key={m.title} className="bm-badge">
                      <PosterImage movie={m} wrapClass="bm-badge-poster" imgClass="bm-badge-img" fallbackClass="bm-badge-emoji" />
                      <div className="bm-badge-text">
                        <span className="bm-badge-title">{m.title}</span>
                        <span className="bm-badge-rating">★ {m.rating}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* ── Card 2: AI Mood — row 2, col 1 ── */}
            <Reveal delay={0.1}>
              <div className="bento-card bento-mood">
                <div className="bento-num">02</div>
                <div className="bento-icon">🧠</div>
                <h3 className="bento-title">AI Mood Matching</h3>
                <p className="bento-desc">Tell us how you feel. The right film appears instantly — no scrolling, no debate.</p>
                <div className="mood-chips">
                  {['😊 Happy', '😢 Sad', '😤 Intense', '😌 Chill'].map(m => (
                    <span key={m} className={`mood-chip ${moodSelected === m ? 'mood-on' : ''}`} onClick={() => setMoodSelected(m)}>{m}</span>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* ── Card 3: Rate — row 2, col 2 ── */}
            <Reveal delay={0.15}>
              <div className="bento-card bento-rate">
                <div className="bento-num">03</div>
                <div className="bento-icon">⭐</div>
                <h3 className="bento-title">Rate & Remember</h3>
                <p className="bento-desc">Track every film, build your cinematic history, and watch your taste evolve over time.</p>
                <div className="rate-stars">
                  {[1, 2, 3, 4, 5].map(s => <span key={s} className="rate-star" style={{ animationDelay: `${s * 0.12}s` }}>★</span>)}
                </div>
              </div>
            </Reveal>

            {/* ── Card 4: Regional Cinema — row 1, col 3 (SWAPPED from 6) ── */}
            <Reveal delay={0.2}>
              <div className="bento-card bento-regional">
                <div className="bento-num">04</div>
                <div className="bento-icon">🗣️</div>
                <h3 className="bento-title">Regional Cinema</h3>
                <p className="bento-desc">Telugu, Hindi, Tamil, Malayalam, Kannada — world-class cinema curated with love.</p>
                <div className="lang-tags">
                  {['తెలుగు', 'हिन्दी', 'தமிழ்', 'മലയ', 'ಕನ್ನಡ'].map(l => (
                    <span key={l} className="lang-tag">{l}</span>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* ── Card 5: Favourites — row 1, col 4 ── */}
            <Reveal delay={0.18}>
              <div className="bento-card bento-fav">
                <div className="bento-num">05</div>
                <div className="bento-icon">❤️</div>
                <h3 className="bento-title">Favourites Vault</h3>
                <p className="bento-desc">Keep all-time classics locked in your personal vault. Comfort rewatches, always one tap away.</p>
                <div className="fav-grid">
                  {MOVIES.slice(4, 8).map(m => (
                    <PosterImage key={m.title} movie={m} wrapClass="fav-item fav-item-poster" imgClass="fav-poster-img" fallbackClass="fav-poster-emoji" />
                  ))}
                </div>
              </div>
            </Reveal>

            {/* ── Card 6: Smart Genre Insights — row 2, col 3-4 wide (SWAPPED from 4) ── */}
            <Reveal delay={0.12}>
              <div className="bento-card bento-insights">
                <div className="bento-num">06</div>
                <div className="bento-icon">📊</div>
                <h3 className="bento-title">Smart Genre Insights</h3>
                <p className="bento-desc">Discover your hidden viewing patterns.</p>
                <div className="insight-bars">
                  {[['Thriller', 82, '#c8843c'], ['Sci-Fi', 71, '#7ab8d4'], ['Drama', 58, '#e8735a'], ['Comedy', 44, '#8fbe8a']].map(([l, w, c]) => (
                    <div key={l} className="ib-row">
                      <span className="ib-label">{l}</span>
                      <div className="ib-track"><div className="ib-fill" style={{ width: `${w}%`, background: c }} /></div>
                      <span className="ib-pct" style={{ color: c }}>{w}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

          </div>
        </div>
      </section>

      {/* ════ MOVIES RAIL ════ */}
      <section id="movies" className="sec movies-sec">
        <div className="sec-inner">
          <div className="movies-hdr">
            <div style={{ textAlign: 'center', width: '100%' }}>
              <Reveal><span className="eyebrow" style={{ justifyContent: 'center' }}>Discover</span></Reveal>
              <Reveal delay={0.08}><h2 className="sec-h2" style={{ marginBottom: '8px' }}>Trending this weekend.</h2></Reveal>
              <Reveal><button className="link-all" style={{ margin: '0 auto' }} onClick={() => navigate('/login')}>
                View All
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button></Reveal>
            </div>
          </div>
          <div ref={movieRef} className="movies-rail" onMouseDown={onMD} onMouseUp={onMU} onMouseLeave={onMU} onMouseMove={onMM}>
            {MOVIES.map(m => (
              <div key={m.title} className="movie-card" onClick={() => navigate('/login')}>
                <div className="movie-poster">
                  <PosterImage movie={m} wrapClass="movie-poster-fill" imgClass="movie-poster-img" fallbackClass="movie-icon" />
                  <div className="movie-over">
                    <div className="movie-play">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="#0a0806"><path d="M5 3l14 9-14 9V3z" /></svg>
                    </div>
                  </div>
                  <div className="movie-badge">★ {m.rating}</div>
                </div>
                <div className="movie-info">
                  <p className="movie-title">{m.title}</p>
                  <div style={{ display: 'flex', gap: '7px', alignItems: 'center' }}>
                    <span className="movie-year">{m.year}</span>
                    <span className="movie-genre-tag">{m.genre}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ TESTIMONIALS ════ */}
      <section id="about" className="sec about-sec">
        <div className="sec-inner">
          <Reveal><span className="eyebrow">What They Say</span></Reveal>
          <Reveal delay={0.08}><h2 className="sec-h2">Movie lovers love it.</h2></Reveal>
          <div className="quotes-grid">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1}>
                <div className="quote-card">
                  <div className="q-stars">★★★★★</div>
                  <p className="q-text">"{t.text}"</p>
                  <div className="q-author">
                    <div className="q-av">{t.initial}</div>
                    <div>
                      <p className="q-name">{t.name}</p>
                      <p className="q-tag">{t.tag}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ════ CTA ════ */}
      <section className="sec cta-sec">
        <div className="cta-glow" />
        <Reveal style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <span className="eyebrow" style={{ justifyContent: 'center' }}>Join 50,000+ Cinephiles</span>
          <h2 className="cta-h2">Stop searching. <em>Start watching.</em></h2>
          <p className="sec-body" style={{ maxWidth: '420px', margin: '0 auto 40px', textAlign: 'center' }}>
            Your perfect movie night is three taps away. No more decision paralysis. Just press play.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn-primary btn-lg" onClick={() => navigate('/login')}>
              🎬 Get Started Free
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </button>
            <button className="btn-ghost btn-lg" onClick={() => navigate('/login')}>Already a member? Login →</button>
          </div>
        </Reveal>
      </section>

      {/* ════ FOOTER ════ */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-top">
            <div style={{ maxWidth: 'min(320px, 100%)' }}>
              <div className="footer-brand wm-brand">
                <img className="wm-brand__logo wm-brand__logo--footer" src={BRAND_LOGO_SRC} alt="" width={56} height={56} decoding="async" />
                <span className="wm-brand__wordmark wm-brand__wordmark--footer">
                  <span className="wm-brand__weekend">Weekend</span>
                  <span className="wm-brand__mate"> Mate</span>
                </span>
              </div>
              <p className="footer-tagline">Your personal cinema companion. Discover, organise, and enjoy movies across every platform.</p>
            </div>
            <div className="footer-links">
              {[['Product', ['Features', 'Changelog', 'Roadmap']], ['Platforms', ['Netflix', 'Prime Video', 'Disney+', 'Apple TV+']], ['Company', ['About', 'Blog', 'Careers', 'Contact']]].map(([title, items]) => (
                <div key={title}>
                  <p className="footer-col-title">{title}</p>
                  <ul style={{ listStyle: 'none' }}>
                    {items.map((item) => {
                      const href = item === 'Features' ? '#features' : '#';
                      return (
                        <li key={item} style={{ marginBottom: '9px' }}>
                          <a href={href} className="footer-link">{item}</a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Weekendmate. Made with 🎬 for movie lovers.</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['𝕏', 'in', 'ig'].map(s => <div key={s} className="social-icon">{s}</div>)}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ─── STYLES ────────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');

*, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
html { scroll-behavior:smooth; }
::-webkit-scrollbar { width:3px; }
::-webkit-scrollbar-track { background:#0a0806; }
::-webkit-scrollbar-thumb { background:#2e1e0a; border-radius:2px; }

/* ── LOADER ── */
.ldr { position:fixed; inset:0; z-index:9999; background:#0a0806; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:24px; transition:opacity 0.6s ease, visibility 0.6s ease; }
.ldr-out { opacity:0; visibility:hidden; pointer-events:none; }
.ldr-core { position:relative; width:80px; height:48px; border:1.5px solid rgba(200,132,60,0.3); border-radius:4px; overflow:hidden; display:flex; align-items:center; justify-content:space-around; padding:0 8px; }
.ldr-hole { width:8px; height:8px; border-radius:50%; background:rgba(200,132,60,0.2); border:1.5px solid #c8843c; animation:holePulse 1.2s ease infinite; }
@keyframes holePulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }
.ldr-scan { position:absolute; inset:0; background:linear-gradient(90deg,transparent,rgba(200,132,60,0.25),transparent); animation:scan 1.8s ease infinite; }
@keyframes scan { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
.ldr-label { font-size:0.65rem; font-weight:600; letter-spacing:0.5em; text-transform:uppercase; color:#5a3a18; }

/* ── NAV ── */
.nav { position:fixed; top:0; width:100%; z-index:100; display:flex; align-items:center; justify-content:space-between; padding:20px 64px; transition:all 0.35s ease; }
.nav-solid { background:rgba(6,4,2,0.92); backdrop-filter:blur(24px); border-bottom:1px solid rgba(200,132,60,0.12); padding:13px 64px; }
.nav-brand { text-decoration:none; color:inherit; }
.nav-menu { display:flex; gap:36px; list-style:none; }
.nav-actions { display:flex; gap:12px; align-items:center; }
.nav .nav-link { color:#6a5434; text-decoration:none; font-size:0.88rem; font-weight:500; letter-spacing:0.04em; transition:color 0.25s; }
.nav-link:hover { color:#d4a050; }
.nav .btn-ghost { background:none; border:1px solid rgba(200,132,60,0.28); color:#c8a050; font-family:'Outfit',sans-serif; font-size:0.86rem; font-weight:600; padding:10px 20px; cursor:pointer; border-radius:9px; transition:all 0.2s; letter-spacing:0.02em; }
.nav .btn-ghost:hover { color:#f0e8d8; border-color:rgba(200,132,60,0.55); background:rgba(200,132,60,0.06); }
.btn-ghost { background:none; border:1px solid rgba(200,132,60,0.22); color:#7a6040; font-family:'Outfit',sans-serif; font-size:0.78rem; font-weight:500; padding:8px 18px; cursor:pointer; border-radius:8px; transition:all 0.2s; letter-spacing:0.02em; }
.btn-ghost:hover { color:#f0e8d8; border-color:rgba(200,132,60,0.5); }
.btn-ghost.btn-lg { padding:12px 26px; font-size:0.88rem; border-radius:10px; }
.nav .btn-gold { background:linear-gradient(135deg,#c8843c,#e8a848); color:#0a0806; border:none; font-family:'Outfit',sans-serif; font-size:0.86rem; font-weight:700; padding:10px 22px; cursor:pointer; border-radius:9px; transition:all 0.2s; box-shadow:0 2px 10px rgba(0,0,0,0.35); letter-spacing:0.02em; }
.nav .btn-gold:hover { transform:translateY(-1px); box-shadow:0 4px 16px rgba(0,0,0,0.45); }
.btn-gold { background:linear-gradient(135deg,#c8843c,#e8a848); color:#0a0806; border:none; font-family:'Outfit',sans-serif; font-size:0.78rem; font-weight:700; padding:9px 20px; cursor:pointer; border-radius:8px; transition:all 0.2s; box-shadow:0 2px 10px rgba(0,0,0,0.35); letter-spacing:0.02em; }
.btn-gold:hover { transform:translateY(-1px); box-shadow:0 4px 16px rgba(0,0,0,0.45); }

/* ── HERO ── */
.hero-section {
  min-height:90vh;
  display:flex;
  align-items:center;
  position:relative;
  overflow:hidden;
  padding:100px 64px 60px;
  isolation:isolate;
  background:#000;
}
/* Shell: video is absolute background aligned to right column; layout sits above (not full-screen) */
.hero-shell {
  --hero-layout-gap: clamp(40px, 6vw, 80px);
  max-width:1280px;
  margin:0 auto;
  width:100%;
  position:relative;
  z-index:2;
}
/* Right: no outer card — marquee floats on hero #000 */
.hero-right-col {
  min-width:0;
  pointer-events:none;
  display:flex;
  align-items:center;
  justify-content:flex-end;
  min-height:min(68vh, 640px);
}
.hero-ott-panel {
  position:relative;
  z-index:0;
  width:92%;
  max-width:min(50vw, 640px);
  height:auto;
  min-height:min(62vh, 560px);
  overflow:visible;
  background:transparent;
  border:none;
  box-shadow:none;
  border-radius:0;
  pointer-events:none;
  flex-shrink:0;
  display:flex;
  flex-direction:column;
  justify-content:center;
}

/* ── Hero: Indian OTT wall — on background, no enclosing card ── */
.hero-ott-showcase {
  position:relative;
  z-index:1;
  width:100%;
  flex:1;
  display:flex;
  flex-direction:column;
  justify-content:center;
  gap:clamp(6px, 1.1vh, 11px);
  padding:0 2px;
  overflow:visible;
  pointer-events:none;
}
.hero-ott-showcase * { pointer-events:auto; }
.hero-ott-head {
  flex-shrink:0;
  display:flex;
  flex-direction:column;
  align-items:center;
  text-align:center;
  animation: heroOttBadgeIn 0.85s cubic-bezier(0.22,1,0.36,1) 0.05s both;
}
.hero-ott-headline {
  margin:0;
  padding:0;
  display:flex;
  flex-wrap:wrap;
  align-items:baseline;
  justify-content:center;
  gap:6px 10px;
  font-family:'Outfit',sans-serif;
  font-weight:600;
  line-height:1.35;
  font-size:clamp(0.82rem, 1.35vw, 1.05rem);
  color:#a18a72;
  max-width:100%;
}
.hero-ott-headline-num {
  font-size:clamp(1.35rem, 2.6vw, 1.95rem);
  font-weight:800;
  letter-spacing:-0.04em;
  color:#f0c060;
  font-variant-numeric:tabular-nums;
  text-shadow:0 0 40px rgba(232,168,72,0.22);
}
.hero-ott-headline-title {
  font-size:0.72em;
  font-weight:700;
  letter-spacing:0.2em;
  text-transform:uppercase;
  color:#e8a848;
}
.hero-ott-headline-sep {
  color:rgba(200,132,60,0.45);
  font-weight:500;
  user-select:none;
}
.hero-ott-headline-rest {
  font-weight:500;
  color:#8a7358;
  letter-spacing:0.02em;
}
.hero-ott-headline-hl {
  font-weight:700;
  color:#e8c068;
  letter-spacing:0.03em;
}
@media (min-width:1100px) {
  .hero-ott-headline {
    flex-wrap:nowrap;
    white-space:nowrap;
  }
}
.hero-ott-chip-btn {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:12px;
  margin:0 auto;
  flex-shrink:0;
  cursor:pointer;
  font-family:'Outfit',sans-serif;
  padding:12px 22px 12px 14px;
  border-radius:999px;
  border:1px solid rgba(200,132,60,0.38);
  background:linear-gradient(180deg, rgba(200,132,60,0.14) 0%, rgba(200,132,60,0.06) 100%);
  color:#f0e8d8;
  transition:background 0.2s, border-color 0.2s, transform 0.15s;
  animation: heroOttBadgeIn 1s cubic-bezier(0.22,1,0.36,1) 0.15s both;
}
.hero-ott-chip-btn:hover {
  background:linear-gradient(180deg, rgba(200,132,60,0.22) 0%, rgba(200,132,60,0.1) 100%);
  border-color:rgba(232,168,72,0.55);
  transform:translateY(-1px);
}
.hero-ott-chip-btn:active {
  transform:translateY(0);
}
.hero-ott-chip-btn-tag {
  flex-shrink:0;
  font-size:clamp(0.65rem, 1.1vw, 0.78rem);
  font-weight:800;
  letter-spacing:0.08em;
  text-transform:uppercase;
  color:#fafafa;
  background:#b91c1c;
  padding:6px 12px;
  border-radius:999px;
  line-height:1;
}
.hero-ott-chip-btn-text {
  font-size:clamp(0.78rem, 1.25vw, 0.95rem);
  font-weight:700;
  letter-spacing:0.14em;
  text-transform:uppercase;
  color:#f0e8d8;
}
.hero-ott-chip-btn-play {
  flex-shrink:0;
  width:34px;
  height:34px;
  border-radius:50%;
  background:linear-gradient(135deg,#c8843c,#e8a848);
  border:1px solid rgba(255,245,230,0.25);
  color:#0a0806;
  display:flex;
  align-items:center;
  justify-content:center;
  padding-left:3px;
  margin-left:2px;
  animation: heroOttPlayPulse 2.8s ease-in-out infinite;
}
@keyframes heroOttBadgeIn {
  from { opacity:0; transform: translateY(-12px) scale(0.96); }
  to { opacity:1; transform: none; }
}
@keyframes heroOttPlayPulse {
  0%,100% { transform:scale(1); opacity:1; }
  50% { transform:scale(1.04); opacity:0.92; }
}
.hero-ott-stage {
  flex:1;
  min-height:0;
  display:flex;
  flex-direction:column;
  justify-content:center;
  gap:clamp(10px, 1.6vh, 16px);
  perspective:none;
  transform-style:flat;
}
.hero-ott-row-wrap {
  transform-style:flat;
  transition: transform 0.4s ease;
}
.hero-ott-track {
  overflow:hidden;
  width:100%;
  mask-image:linear-gradient(90deg, transparent 0%, #000 2.5%, #000 97.5%, transparent 100%);
  -webkit-mask-image:linear-gradient(90deg, transparent 0%, #000 2.5%, #000 97.5%, transparent 100%);
}
.hero-ott-marquee {
  display:flex;
  flex-direction:row;
  align-items:stretch;
  gap:18px;
  width:max-content;
  animation: heroOttScrollL linear infinite;
  will-change:transform;
}
.hero-ott-marquee--rev {
  animation-name: heroOttScrollR;
}
@keyframes heroOttScrollL {
  from { transform:translate3d(0,0,0); }
  to { transform:translate3d(-50%,0,0); }
}
@keyframes heroOttScrollR {
  from { transform:translate3d(-50%,0,0); }
  to { transform:translate3d(0,0,0); }
}
.hero-ott-tile {
  flex-shrink:0;
  display:inline-flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:8px;
  min-width:132px;
  max-width:158px;
  min-height:96px;
  padding:12px 14px 10px;
  border-radius:12px;
  border:1px solid rgba(200,132,60,0.14);
  backdrop-filter:blur(10px);
  -webkit-backdrop-filter:blur(10px);
  cursor:default;
  transition:transform 0.35s cubic-bezier(0.34,1.2,0.64,1), box-shadow 0.35s, filter 0.35s, border-color 0.35s;
}
.hero-ott-tile:hover {
  transform:scale(1.04);
  filter:brightness(1.05);
  border-color:rgba(200,132,60,0.28);
  z-index:3;
}
.hero-ott-logo-wrap {
  width:100%;
  min-height:44px;
  display:flex;
  align-items:center;
  justify-content:center;
}
.hero-ott-logo-img {
  height:clamp(32px, 4.5vw, 44px);
  width:auto;
  max-width:min(148px, 34vw);
  object-fit:contain;
  object-position:center;
  filter:none;
}
.hero-ott-fallback {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:44px;
  min-height:44px;
  padding:0 10px;
  border-radius:10px;
  border:1px solid rgba(255,255,255,0.12);
  font-size:0.75rem;
  font-weight:800;
  letter-spacing:0.06em;
  background:rgba(24,24,27,0.85);
  color:#e4e4e7;
}
.hero-ott-tile-name {
  font-size:clamp(0.58rem, 0.95vw, 0.68rem);
  font-weight:600;
  letter-spacing:0.02em;
  color:#c8b8a0 !important;
  text-shadow:none;
  white-space:normal;
  text-align:center;
  line-height:1.25;
  max-width:100%;
}

@media (prefers-reduced-motion: reduce) {
  .hero-ott-marquee { animation:none !important; transform:translate3d(-12%,0,0) !important; }
  .hero-ott-chip-btn-play { animation:none !important; }
}
/* Decorative layers sit behind .hero-shell */
.hero-noise { position:absolute; inset:0; z-index:0; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E"); opacity:0.02; pointer-events:none; }
.hero-orb { position:absolute; border-radius:50%; pointer-events:none; z-index:0; }
.orb1 { top:8%; left:58%; width:520px; height:520px; background:radial-gradient(ellipse,rgba(255,255,255,0.028) 0%,transparent 68%); }
.orb2 { bottom:-15%; right:10%; width:500px; height:500px; background:radial-gradient(ellipse,rgba(255,255,255,0.022) 0%,transparent 65%); }
.orb3 { top:30%; right:25%; width:300px; height:300px; background:radial-gradient(ellipse,rgba(255,255,255,0.02) 0%,transparent 65%); }
.hero-layout {
  position:relative;
  z-index:1;
  width:100%;
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:var(--hero-layout-gap);
  align-items:stretch;
}
.hero-left {
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  justify-content:center;
  gap:0;
  text-align:left;
  min-width:0;
  min-height:min(68vh, 640px);
  position:relative;
  z-index:1;
  background:#000;
  padding-right:clamp(8px, 2vw, 20px);
  margin-right:0;
}
.hero-pill {
  display:inline-flex;
  align-items:center;
  gap:8px;
  font-size:0.72rem;
  font-weight:600;
  letter-spacing:0.18em;
  text-transform:uppercase;
  color:#8a6a34;
  background:rgba(200,132,60,0.08);
  border:1px solid rgba(200,132,60,0.2);
  padding:7px 14px;
  border-radius:50px;
  margin-bottom:28px;
  width:fit-content;
  box-shadow:none;
  filter:none;
}
.pill-dot { width:6px; height:6px; background:#c8843c; border-radius:50%; animation:blink 2s ease infinite; flex-shrink:0; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.2} }
.hero-h1 { font-size:clamp(2.8rem,5.5vw,5.8rem); font-weight:800; line-height:1.0; color:#f0e8d8; letter-spacing:-0.03em; margin-bottom:22px; text-align:left; }
.h1-accent { color:#c8843c; }
.hero-body { font-size:1rem; color:#6a5434; line-height:1.8; max-width:450px; margin-bottom:36px; text-align:left; }
.hero-btns { display:flex; align-items:center; gap:14px; margin-bottom:44px; flex-wrap:wrap; }
.btn-primary { display:inline-flex; align-items:center; gap:9px; background:linear-gradient(135deg,#c8843c,#e8a848); color:#0a0806; border:none; font-family:'Outfit',sans-serif; font-size:0.9rem; font-weight:700; padding:13px 26px; cursor:pointer; border-radius:10px; transition:background 0.2s, transform 0.2s, filter 0.2s; box-shadow:0 2px 12px rgba(0,0,0,0.4); letter-spacing:0.01em; }
.btn-primary:hover { transform:translateY(-1px); box-shadow:0 4px 20px rgba(0,0,0,0.5); }
.btn-primary.btn-lg { font-size:0.98rem; padding:15px 32px; border-radius:12px; }
.btn-soft { background:rgba(200,132,60,0.08); border:1px solid rgba(200,132,60,0.22); color:#c8a050; font-family:'Outfit',sans-serif; font-size:0.9rem; font-weight:500; padding:13px 26px; cursor:pointer; border-radius:10px; transition:all 0.2s; }
.btn-soft:hover { background:rgba(200,132,60,0.15); color:#f0c060; }
/* No cast shadows / streaks on hero background */
.hero-section .hero-btns .btn-primary,
.hero-section .hero-btns .btn-soft {
  box-shadow:none;
  filter:none;
}
.hero-section .hero-btns .btn-primary:hover {
  box-shadow:none;
  filter:brightness(1.06);
  transform:translateY(-1px);
}
.hero-section .hero-btns .btn-soft:hover {
  box-shadow:none;
  filter:none;
}
.hero-proof { display:flex; align-items:center; gap:14px; }
.proof-avatars { display:flex; }
.proof-av { width:32px; height:32px; border-radius:50%; background:linear-gradient(135deg,#3a2010,#6a3c18); border:2px solid #0a0806; display:flex; align-items:center; justify-content:center; font-size:0.72rem; font-weight:700; color:#c8a050; flex-shrink:0; }
.proof-text { font-size:0.8rem; color:#6a5434; }
.proof-num { color:#d4a050; font-weight:600; }

.poster-wrap--img { position:relative; overflow:hidden; }
.poster-wrap--img > img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center top; display:block; }
.poster-wrap--fallback { display:flex; align-items:center; justify-content:center; }

/* ── TICKER ── */
.ticker-bar { background:linear-gradient(90deg,#c8843c,#d4943c,#c8843c); padding:10px 0; overflow:hidden; }
.ticker-track { display:flex; white-space:nowrap; animation:ticker 28s linear infinite; }
.ticker-item { font-size:0.72rem; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:#0a0806; padding:0 26px; display:inline-flex; align-items:center; gap:14px; flex-shrink:0; }
.ticker-dot { width:3px; height:3px; background:rgba(10,8,6,0.3); border-radius:50%; display:inline-block; }
@keyframes ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }

/* ── SECTIONS ── */
.sec { min-height:85vh; display:flex; flex-direction:column; justify-content:center; padding:50px 0; }
.sec-inner { max-width:1280px; margin:0 auto; padding:0 64px; width:100%; }
.eyebrow { display:inline-flex; align-items:center; gap:10px; font-size:0.62rem; font-weight:700; letter-spacing:0.38em; text-transform:uppercase; color:#c8843c; margin-bottom:16px; }
.eyebrow::before { content:''; width:18px; height:1px; background:#c8843c; }
.sec-h2 { font-size:clamp(2.2rem,4vw,4rem); font-weight:700; line-height:1.1; color:#f0e8d8; margin-bottom:20px; letter-spacing:-0.025em; }
.sec-body { font-size:0.95rem; color:#6a5434; line-height:1.8; max-width:420px; }
.two-col { display:grid; grid-template-columns:1fr 1fr; gap:80px; align-items:center; }
.platforms-sec { background:#0c0a08; }
.ott-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1px; background:rgba(200,160,80,0.08); border:1px solid rgba(200,160,80,0.1); border-radius:12px; overflow:hidden; }
.ott-tile { background:#0a0806; aspect-ratio:1.6; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:9px; transition:background 0.25s; cursor:pointer; padding:12px; }
.ott-tile:hover { background:#131008; }
.ott-dot { width:8px; height:8px; border-radius:50%; }
.ott-name { font-size:0.8rem; font-weight:700; letter-spacing:0.04em; text-align:center; }

/* ══════════════════════════════════════
   FEATURES BENTO — FIXED EQUAL ROWS
   ══════════════════════════════════════ */
.features-sec { background:#0a0806; }
.feat-header { margin-bottom:32px; text-align:center; }
.feat-h2 { max-width:100%; margin:0 auto 20px; text-align:center; white-space:nowrap; }

.feat-bento {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: 1fr 1fr;
  height: 64vh;
  min-height: 500px;
  gap: 1px;
  background: rgba(200,160,80,0.15);
  border: 1px solid rgba(200,160,80,0.15);
  border-radius: 16px;
  overflow: hidden;
}

/* Reveal wrappers: fill their grid cell completely */
.feat-bento > div {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

/* ── GRID AREA ASSIGNMENTS (cards 4 & 6 swapped) ── */
.feat-bento > div:nth-child(1) { grid-area: 1 / 1 / 2 / 3; } /* Watchlist — top, wide left  */
.feat-bento > div:nth-child(2) { grid-area: 2 / 1 / 3 / 2; } /* AI Mood   — bottom col 1    */
.feat-bento > div:nth-child(3) { grid-area: 2 / 2 / 3 / 3; } /* Rate      — bottom col 2    */
.feat-bento > div:nth-child(4) { grid-area: 1 / 3 / 2 / 4; } /* Regional  — top col 3 (↕swapped) */
.feat-bento > div:nth-child(5) { grid-area: 1 / 4 / 2 / 5; } /* Fav Vault — top col 4       */
.feat-bento > div:nth-child(6) { grid-area: 2 / 3 / 3 / 5; } /* Insights  — bottom wide right (↕swapped) */

/* bento-card fills the Reveal wrapper */
.bento-card {
  flex: 1;
  min-height: 0;
  background: #0f0c08;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  transition: all 0.25s;
  overflow: hidden;
  position: relative;
  z-index: 1;
}
.bento-card:hover { background:#110e0a; z-index:2; box-shadow:0 0 40px rgba(0,0,0,0.7); }
.bento-num { font-size:0.6rem; font-weight:700; letter-spacing:0.2em; color:rgba(200,160,80,0.25); margin-bottom:4px; }
.bento-icon { font-size:1.4rem; margin-bottom:6px; }
.bento-title { font-size:0.88rem; font-weight:600; color:#c8b080; margin-bottom:5px; line-height:1.3; }
.bento-desc { font-size:0.73rem; color:#5a4020; line-height:1.5; margin-bottom:10px; }

/* Watchlist — 6 movies as equal badges, 3 per row */
.bento-watchlist {
  align-items: center;
  justify-content: flex-start;
  text-align: center;
}
.bento-watchlist .bento-num,
.bento-watchlist .bento-icon {
  align-self: center;
  width: auto;
  text-align: center;
}
.bento-watchlist .bento-title,
.bento-watchlist .bento-desc {
  width: 100%;
  text-align: center;
}
.bento-mock-badges {
  margin-top: 6px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: auto;
  gap: 5px;
  width: 100%;
  max-width: 100%;
  align-self: stretch;
  flex: 1;
  min-height: 0;
  align-content: start;
}
/* Small chip buttons — fixed visual size, not square-as-wide-as-column */
.bm-badge {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 7px;
  padding: 7px 9px 7px 7px;
  min-height: 44px;
  background: rgba(200,132,60,0.08);
  border: 1px solid rgba(200,160,80,0.18);
  border-radius: 8px;
  text-align: left;
  overflow: hidden;
}
.bm-badge-poster {
  position: relative;
  width: 30px;
  height: 30px;
  min-width: 30px;
  min-height: 30px;
  border-radius: 6px;
  flex-shrink: 0;
  border: 1px solid rgba(0,0,0,0.35);
}
.bm-badge-emoji { font-size: 0.78rem; line-height: 1; }
.bm-badge-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  justify-content: center;
}
.bm-badge-title {
  font-size: 0.6rem;
  font-weight: 600;
  color: #b09060;
  line-height: 1.15;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bm-badge-rating {
  font-size: 0.54rem;
  color: #c8a050;
  font-weight: 700;
  line-height: 1;
}

/* Mood */
.bento-mood .mood-chips { display:flex; flex-wrap:wrap; justify-content:center; gap:5px; margin-top:6px; width:100%; }
.mood-chip { padding:4px 9px; border:1px solid rgba(200,160,80,0.12); border-radius:50px; font-size:0.68rem; color:#5a4020; cursor:pointer; transition:all 0.2s; }
.mood-on { border-color:#c8843c; color:#c8a050; background:rgba(200,132,60,0.1); }

/* Rate */
.bento-rate .rate-stars { display:flex; justify-content:center; gap:5px; margin-top:6px; }
.rate-star { font-size:1.25rem; color:#c8a050; animation:starPop 0.5s ease forwards; opacity:0; }
@keyframes starPop { from{opacity:0;transform:scale(0.5)} to{opacity:1;transform:scale(1)} }

/* Insights */
.insight-bars { display:flex; flex-direction:column; gap:8px; margin-top:6px; width:100%; }
.ib-row { display:flex; align-items:center; gap:10px; width:100%; }
.ib-label { font-size:0.62rem; color:#5a4020; text-transform:uppercase; letter-spacing:0.08em; width:50px; text-align:right; flex-shrink:0; }
.ib-track { flex:1; height:4px; background:rgba(255,255,255,0.04); border-radius:3px; overflow:hidden; }
.ib-fill { height:100%; border-radius:3px; }
.ib-pct { font-size:0.62rem; font-weight:700; width:28px; flex-shrink:0; }

/* Favourites */
.fav-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:5px; margin-top:6px; width:100%; }
.fav-item { aspect-ratio:1; border-radius:7px; border:1px solid rgba(200,160,80,0.12); }
.fav-item-poster { display:block; width:100%; height:100%; min-height:0; }
.fav-poster-emoji { font-size:1.05rem; }

/* Regional */
.lang-tags { display:flex; flex-wrap:wrap; justify-content:center; gap:5px; margin-top:6px; width:100%; }
.lang-tag { padding:4px 8px; border:1px solid rgba(200,160,80,0.15); border-radius:5px; font-size:0.67rem; color:#7a6040; }

/* ── MOVIES ── */
.movies-sec { background:#0c0a08; overflow:hidden; }
.movies-hdr { display:flex; align-items:flex-end; justify-content:space-between; margin-bottom:40px; }
.link-all { background:none; border:none; color:#c8843c; font-family:'Outfit',sans-serif; font-size:0.72rem; font-weight:700; letter-spacing:0.15em; text-transform:uppercase; display:inline-flex; align-items:center; gap:7px; cursor:pointer; transition:gap 0.25s, color 0.2s; padding:0; }
.link-all:hover { gap:13px; color:#f0c060; }
.movies-rail { display:flex; gap:14px; overflow-x:auto; padding:6px 0 20px; scrollbar-width:none; cursor:grab; }
.movies-rail::-webkit-scrollbar { display:none; }
.movies-rail:active { cursor:grabbing; }
.movie-card { flex-shrink:0; width:170px; transition:transform 0.35s cubic-bezier(.16,1,.3,1); }
.movie-card:hover { transform:scale(1.05) translateY(-8px); }
.movie-poster { width:100%; aspect-ratio:2/3; border-radius:10px; position:relative; border:1px solid rgba(200,160,80,0.1); overflow:hidden; background:#0c0a08; }
.movie-poster-fill { position:absolute; inset:0; width:100%; height:100%; }
.movie-icon { font-size:2.6rem; z-index:1; transition:transform 0.4s ease; }
.movie-card:hover .movie-icon { transform:scale(1.1); }
.movie-over { position:absolute; inset:0; z-index:2; background:rgba(200,132,60,0.14); opacity:0; display:flex; align-items:center; justify-content:center; transition:opacity 0.3s; }
.movie-card:hover .movie-over { opacity:1; }
.movie-play { width:40px; height:40px; background:linear-gradient(135deg,#c8843c,#f0c060); border-radius:50%; display:flex; align-items:center; justify-content:center; transform:scale(0.5); transition:transform 0.3s; box-shadow:0 4px 18px rgba(200,132,60,0.6); }
.movie-card:hover .movie-play { transform:scale(1); }
.movie-badge { position:absolute; top:8px; right:8px; background:rgba(8,6,4,0.88); backdrop-filter:blur(8px); padding:3px 7px; border-radius:5px; font-size:0.65rem; font-weight:700; color:#c8a050; z-index:2; border:1px solid rgba(200,160,80,0.12); }
.movie-info { padding:10px 2px 0; }
.movie-title { font-size:0.8rem; font-weight:600; color:#b09060; margin-bottom:5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.movie-year { font-size:0.64rem; color:#5a4020; }
.movie-genre-tag { font-size:0.58rem; font-weight:700; color:#c8843c; background:rgba(200,132,60,0.1); border:1px solid rgba(200,160,80,0.18); padding:2px 7px; border-radius:4px; letter-spacing:0.08em; text-transform:uppercase; }

/* ── TESTIMONIALS ── */
.about-sec { background:#0a0806; }
.quotes-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-top:44px; align-items:stretch; }
.quote-card { background:#0f0c08; border:1px solid rgba(200,160,80,0.1); border-radius:14px; padding:32px 28px; transition:border-color 0.25s; display:flex; flex-direction:column; height:100%; }
.quote-card:hover { border-color:rgba(200,160,80,0.24); }
.q-stars { font-size:0.7rem; color:#c8843c; letter-spacing:0.12em; margin-bottom:16px; }
.q-text { font-size:0.88rem; color:#6a5434; line-height:1.8; margin-bottom:24px; font-style:italic; flex:1; }
.q-author { display:flex; align-items:center; gap:12px; margin-top:auto; }
.q-av { width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg,#c8843c,#f0c060); display:flex; align-items:center; justify-content:center; font-size:1rem; font-weight:700; color:#0a0806; flex-shrink:0; }
.q-name { font-size:0.82rem; font-weight:600; color:#b09060; margin-bottom:2px; }
.q-tag { font-size:0.66rem; color:#5a4020; }

/* ── CTA ── */
.cta-sec { background:#0c0a08; position:relative; overflow:hidden; align-items:center; min-height:80vh; }
.cta-glow { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:600px; height:600px; background:radial-gradient(ellipse,rgba(255,255,255,0.04) 0%,transparent 65%); pointer-events:none; }
.cta-h2 { font-size:clamp(2rem,4.5vw,4.5rem); font-weight:800; line-height:1.05; color:#f0e8d8; margin:18px 0 22px; letter-spacing:-0.03em; }
.cta-h2 em { font-style:normal; color:#c8843c; font-weight:800; }

/* ── FOOTER ── */
.footer { background:#0a0806; border-top:1px solid rgba(200,160,80,0.08); padding:56px 0 36px; }
.footer-inner { max-width:1280px; margin:0 auto; padding:0 64px; }
.footer-top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:48px; gap:48px; }
.footer-brand { margin-bottom:12px; }
.footer-tagline { font-size:0.82rem; color:#5a4020; line-height:1.75; }
.footer-links { display:flex; gap:70px; }
.footer-col-title { font-size:0.6rem; font-weight:700; letter-spacing:0.3em; text-transform:uppercase; color:#c8843c; margin-bottom:16px; }
.footer-link { color:#5a4020; text-decoration:none; font-size:0.82rem; transition:color 0.2s; }
.footer-link:hover { color:#c8a050; }
  .footer-bottom { border-top:1px solid rgba(200,160,80,0.08); padding-top:24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; font-size:0.72rem; color:#3a2010; }
.social-icon { width:32px; height:32px; border:1px solid rgba(200,160,80,0.12); border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:0.7rem; color:#5a4020; cursor:pointer; transition:all 0.2s; }
.social-icon:hover { border-color:rgba(200,160,80,0.4); color:#c8a050; }

/* ── FADE IN ── */
.fade-in { opacity:0; animation:fadeInUp 0.75s ease forwards; }
@keyframes fadeInUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }

@media(max-width:1024px) {
  .hero-section { padding:90px 28px 50px; }
  .hero-layout { grid-template-columns:1fr; gap:28px; align-items:stretch; }
  .hero-left {
    background:#000;
    padding-right:0;
    margin-right:0;
    min-height:0;
    justify-content:flex-start;
  }
  .hero-right-col {
    display:flex;
    align-items:center;
    justify-content:center;
    min-height:0;
  }
  .hero-ott-panel {
    position:relative;
    width:min(94vw, 560px);
    max-width:100%;
    height:auto;
    min-height:min(48vh, 400px);
    border:none;
    box-shadow:none;
    background:transparent;
    border-radius:0;
  }
  .hero-ott-showcase {
    gap:6px;
    padding:0 4px 8px;
    justify-content:center;
  }
  .hero-ott-headline { justify-content:center; text-align:center; }
  .hero-ott-chip-btn {
    padding:10px 18px 10px 12px;
    gap:10px;
    max-width:100%;
  }
  .hero-ott-chip-btn-text { font-size:clamp(0.68rem, 2.8vw, 0.82rem); letter-spacing:0.1em; }
  .hero-ott-chip-btn-tag { padding:5px 9px; font-size:0.58rem; }
  .hero-ott-chip-btn-play { width:30px; height:30px; }
  .hero-ott-stage {
    perspective:none;
    gap:8px;
  }
  .hero-ott-row-wrap { transform:none !important; }
  .hero-ott-tile {
    padding:11px 12px 10px;
    gap:8px;
    min-width:118px;
    max-width:138px;
    min-height:92px;
    border-radius:12px;
  }
  .hero-ott-tile-name { font-size:0.62rem !important; letter-spacing:0.02em; }
  .hero-ott-track {
    mask-image:linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
    -webkit-mask-image:linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
  }
  .nav { padding:16px 28px; }
  .nav-solid { padding:11px 28px; }
  .nav-menu { display:none; }
  .sec-inner { padding:0 28px; }
  .two-col { grid-template-columns:1fr; gap:40px; }
  .feat-h2 { white-space:normal; font-size:clamp(2.2rem,6vw,3.5rem); }
  .feat-bento { grid-template-columns:1fr; height:auto; min-height:auto; }
  .feat-bento > div { grid-area:auto !important; grid-column:span 1 !important; grid-row:span 1 !important; min-height:200px; }
  .quotes-grid { grid-template-columns:1fr; }
  .footer-top { flex-direction:column; }
  .footer-links { flex-wrap:wrap; gap:32px; }
}

@media(max-width:640px) {
  .nav { padding:14px 16px !important; }
  .nav-solid { padding:10px 16px !important; }
  .hero-section { padding:88px 16px 48px !important; min-height:85vh; }
  .sec-inner { padding:0 16px !important; }
  .footer-inner { padding:0 16px !important; }
  .ott-grid { grid-template-columns:repeat(2,1fr) !important; }
  .movie-card { width:min(170px,72vw) !important; }
  .movies-hdr { flex-direction:column; align-items:flex-start !important; gap:12px; }
  .cta-sec .sec-inner { text-align:center; }
  .btn-primary.btn-lg, .btn-ghost.btn-lg { width:100%; justify-content:center; }
  .hero-ott-marquee { gap:7px; }
  .hero-ott-tile:hover { transform:scale(1.04); }
}
`;