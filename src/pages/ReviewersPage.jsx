import React from 'react';
import { Navigate } from 'react-router-dom';
import { getStoredUser } from '../services/authService';

/**
 * Reviewers are listed on the member dashboard (below Regional Cinema).
 * This route only redirects so old links and bookmarks still work.
 */
const ReviewersPage = () => {
    const session = getStoredUser();
    if (!session?.token) {
        return <Navigate to="/login" replace />;
    }
    if (String(session.role || '').toUpperCase() === 'REVIEWER') {
        return <Navigate to="/reviewer" replace />;
    }
    return <Navigate to="/dashboard" replace />;
};

export default ReviewersPage;
