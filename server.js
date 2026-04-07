/**
 * Seekho Custom Server for cPanel Deployment
 * This server combines Next.js with Express for API routes
 */

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const express = require('express');
const cors = require('cors');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || 3000;

// CORS origin allowlist
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:3001'];

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Note: Using direct MySQL connections via src/lib/db.ts instead of Prisma
// @prisma/client removed from dependencies - using mysql2 directly

async function createServerWithExpress() {
  await app.prepare();

  const server = express();

  // Body parser middleware
  server.use(express.json());
  server.use(express.urlencoded({ extended: true }));

  // CORS middleware with origin allowlist
  server.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. server-to-server, curl, mobile apps)
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));
  
  // Let Next.js handle all routes (API routes are handled by Next.js App Router)
  server.all('*', async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Request Error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  });
  
  return server;
}

createServerWithExpress()
  .then((server) => {
    server.listen(port, (err) => {
      if (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
      }
      console.log(`> Seekho server ready on http://${hostname}:${port}`);
      console.log(`> Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  })
  .catch((err) => {
    console.error('Failed to create server:', err);
    process.exit(1);
  });
