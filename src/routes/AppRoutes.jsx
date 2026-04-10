import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Dashboard from '../pages/Dashboard';
import ReviewersPage from '../pages/ReviewersPage';
import ReviewerProfile from '../pages/ReviewerProfile';

const AppRoutes = () => {
    return (
        <BrowserRouter>
            <ToastProvider>
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<Dashboard mode="user" />} />
                <Route path="/reviewer" element={<Dashboard mode="reviewer" />} />
                <Route path="/reviewers" element={<ReviewersPage />} />
                <Route path="/reviewers/:id" element={<ReviewerProfile />} />
            </Routes>
            </ToastProvider>
        </BrowserRouter>
    );
};

export default AppRoutes;
