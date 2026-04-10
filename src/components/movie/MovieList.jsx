import React, { useRef } from 'react';
import MovieCard from './MovieCard';

const MovieList = ({ title, movies, onMovieClick }) => {
    const scrollRef = useRef(null);

    const scrollLeft = () => {
        if (scrollRef.current) scrollRef.current.scrollBy({ left: -600, behavior: 'smooth' });
    };

    const scrollRight = () => {
        if (scrollRef.current) scrollRef.current.scrollBy({ left: 600, behavior: 'smooth' });
    };

    if (!movies || movies.length === 0) return null;

    return (
        <div className="mb-12 w-full relative group">
            <div className="px-6 md:px-12 mb-5">
                <h2 className="text-2xl font-black text-white flex items-center gap-3">
                    <span className="w-2 h-8 rounded-full bg-gradient-to-b from-purple-500 to-pink-500 inline-block"></span>
                    {title}
                </h2>
            </div>

            {/* Left Scroll Control */}
            <button
                onClick={scrollLeft}
                className="absolute left-2 md:left-6 top-[55%] z-20 bg-black/60 hover:bg-purple-600 p-3 rounded-full backdrop-blur-md border border-white/10 opacity-0 group-hover:opacity-100 transition-all -translate-y-1/2 text-white hidden md:block"
                aria-label="Scroll left"
            >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
            </button>

            {/* Scrollable Container */}
            <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto px-6 md:px-12 pb-8 pt-2 scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} // Hide scrollbar cleanly
            >
                {movies.map((movie) => (
                    <div key={movie.id} className="flex-none">
                        <MovieCard movie={movie} onClick={onMovieClick} />
                    </div>
                ))}
            </div>

            {/* Right Scroll Control */}
            <button
                onClick={scrollRight}
                className="absolute right-2 md:right-6 top-[55%] z-20 bg-black/60 hover:bg-purple-600 p-3 rounded-full backdrop-blur-md border border-white/10 opacity-0 group-hover:opacity-100 transition-all -translate-y-1/2 text-white hidden md:block"
                aria-label="Scroll right"
            >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
            </button>
        </div>
    );
};

export default MovieList;
