const express = require('express');
const cors = require('cors');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();
app.use(cors());

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const PROPERTY_SERVICE_URL = process.env.PROPERTY_SERVICE_URL || 'http://localhost:5002';
const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://localhost:5003';

function makeProxy(serviceName, target, pathFilter) {
    return createProxyMiddleware({
        target,
        changeOrigin: true,
        pathFilter,
        on: {
            error: (err, req, res) => {
                console.error(`❌ [Gateway] Gagal meneruskan ke ${serviceName}:`, err.message);
                if (!res.headersSent) {
                    res.status(503).json({
                        message: `${serviceName} sedang tidak tersedia.`,
                        error: err.message
                    });
                }
            }
        }
    });
}

// Proxy ke Auth Service (5001)
app.use(makeProxy('Auth Service', AUTH_SERVICE_URL, ['/api/login', '/api/register', '/api/super']));

// Proxy ke Property Service (5002)
app.use(makeProxy('Property Service', PROPERTY_SERVICE_URL, ['/api/gedung', '/uploads']));

// Proxy ke Booking Service (5003)
app.use(makeProxy('Booking Service', BOOKING_SERVICE_URL, ['/api/booking']));

// Swagger / OpenAPI UI
app.get('/swagger.json', (req, res) => {
    res.sendFile(path.join(__dirname, 'swagger.json'));
});

app.get('/api-docs', (req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Swagger UI — Cangkang API</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({ url: '/swagger.json', dom_id: '#swagger-ui' });
  </script>
</body>
</html>`);
});

// Sajikan frontend statis
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 API Gateway berjalan di http://localhost:${PORT}`);
    console.log(`   - Auth Service     -> ${AUTH_SERVICE_URL}`);
    console.log(`   - Property Service -> ${PROPERTY_SERVICE_URL}`);
    console.log(`   - Booking Service  -> ${BOOKING_SERVICE_URL}`);
});
