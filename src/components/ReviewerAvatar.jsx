import React, { useState } from 'react';

function pickPhotoUrl(row) {
    if (!row || typeof row !== 'object') return '';
    const u =
        row.profilePhoto ??
        row.profile_photo ??
        row.profileImageUrl ??
        row.profile_image_url ??
        row.avatarUrl ??
        row.avatar_url ??
        row.photoUrl ??
        row.photo;
    return typeof u === 'string' && u.trim() ? u.trim() : '';
}

/** Same helper — exported for dashboard poster tiles */
export const pickReviewerPhotoUrl = pickPhotoUrl;

/**
 * Reviewer circle avatar: remote photo when URL works, else username initial.
 * referrerPolicy="no-referrer" helps some hosts (e.g. LinkedIn) that block wrong Referer.
 */
function ReviewerAvatar({ reviewer, size = 40 }) {
    const [failed, setFailed] = useState(false);
    const photoUrl = pickPhotoUrl(reviewer);
    const username = reviewer?.username || reviewer?.reviewerName || '';
    const initial = (username[0] || '?').toUpperCase();
    const showImg = Boolean(photoUrl) && !failed;

    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                flexShrink: 0,
                overflow: 'hidden',
                background: showImg ? '#1a1610' : 'linear-gradient(135deg, #7ab8d4, #5a98b4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: size * 0.38,
                color: showImg ? undefined : '#111',
                border: '1px solid rgba(200,160,80,0.18)',
            }}
        >
            {showImg ? (
                <img
                    src={photoUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="async"
                    onError={() => setFailed(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', display: 'block' }}
                />
            ) : (
                initial
            )}
        </div>
    );
}

export default ReviewerAvatar;
