const { createProxyMiddleware } = require('http-proxy-middleware');

/**
 * Forwards /api/* to Spring Boot so the browser only talks to :3000 (no CORS, no HTML fallback).
 */
module.exports = function setupProxy(app) {
    app.use(
        '/api',
        createProxyMiddleware({
            target: 'http://localhost:8080',
            changeOrigin: true,
        })
    );
};
