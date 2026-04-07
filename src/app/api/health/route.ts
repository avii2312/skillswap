import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

/**
 * GET /api/health
 * Health check endpoint for container orchestration and monitoring
 */
export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime?.() || 0,
    services: {
      database: 'unknown',
    },
    version: process.env.APP_VERSION || '1.0.0',
  };

  try {
    // Check database connection
    await pool.query('SELECT 1');
    health.services.database = 'healthy';
  } catch (error: any) {
    health.services.database = 'unhealthy';
    health.status = 'degraded';
    console.error('Database health check failed:', error?.message || error);
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  
  return NextResponse.json(health, { status: statusCode });
}

/**
 * HEAD /api/health
 * Lightweight health check for load balancers
 */
export async function HEAD() {
  try {
    await pool.query('SELECT 1');
    return new NextResponse(null, { status: 200 });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
