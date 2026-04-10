import React from 'react';

// Use TMDB base image URL for posters
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

const MovieCard = ({ movie, onClick }) => {
    const imageUrl = movie.poster_path
        ? `${TMDB_IMAGE_BASE}${movie.poster_path}`
        : 'https://via.placeholder.com/500x750/1e293b/FFFFFF?text=No+Poster';

    return (
        <div
            onClick={() => onClick(movie)}
            className="min-w-[150px] md:min-w-[200px] bg-slate-800/50 rounded-2xl overflow-hidden cursor-pointer group relative border border-white/5 hover:border-purple-500/50 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-[0_10px_30px_-10px_rgba(168,85,247,0.4)]"
        >
            <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
                <img
                    src={imageUrl}
                    alt={movie.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                />

                {/* Gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030014] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                {/* Rating badge */}
                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md text-xs font-bold text-yellow-400 flex items-center gap-1 border border-white/10">
                    ⭐ {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}
                </div>
            </div>

            {/* Title info that slides up on hover */}
            <div className="p-4 absolute bottom-0 left-0 w-full translate-y-full group-hover:translate-y-0 transition-transform duration-300 bg-black/80 backdrop-blur-md">
                <h3 className="font-bold text-white text-sm truncate">{movie.title}</h3>
                <p className="text-xs text-purple-300 mt-1">{movie.release_date ? movie.release_date.split('-')[0] : 'Unknown'}</p>
            </div>
        </div>
    );
};

export default MovieCard;
