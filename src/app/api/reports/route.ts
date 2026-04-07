import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { z } from 'zod';

const reportSchema = z.object({
  reportedUserId: z.string(),
  reportType: z.enum(['spam', 'harassment', 'inappropriate', 'fake_profile']),
  description: z.string().max(1000).optional(),
});

// POST - Report a user
export async function POST(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validationResult = reportSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { reportedUserId, reportType, description } = validationResult.data;

    // Can't report yourself
    if (reportedUserId === userId) {
      return NextResponse.json(
        { error: 'You cannot report yourself' },
        { status: 400 }
      );
    }

    // Check reported user exists
    const reportedUser = await db.user.findUnique({ where: { id: reportedUserId } });
    if (!reportedUser) {
      return NextResponse.json(
        { error: 'Reported user not found' },
        { status: 404 }
      );
    }

    // Create report
    const report = await db.report.create({
      data: {
        reporterId: userId,
        reportedUserId,
        reportType,
        description: description || null,
        status: 'pending',
        createdAt: new Date(),
      },
    });

    // Notify superadmins
    try {
      const superadmins = await db.user.findMany({
        where: { isSuperadmin: 1 },
      });

      const reporter = await db.user.findUnique({ where: { id: userId } });

      for (const admin of superadmins) {
        await db.notification.create({
          data: {
            userId: admin.id,
            type: 'report',
            title: 'New User Report',
            message: `${reporter?.name || 'A user'} reported ${reportedUser.name || 'a user'} for ${reportType.replace('_', ' ')}`,
            data: JSON.stringify({ reportId: report.id, reportedUserId, reportType }),
            isRead: false,
            createdAt: new Date(),
          },
        });
      }
    } catch (notifError) {
      console.error('Failed to notify superadmins about report:', notifError);
      // Don't fail the request if notification fails
    }

    return NextResponse.json({ success: true, report }, { status: 201 });
  } catch (error) {
    console.error('Report error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET - Admin: list reports
export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is superadmin
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user || !user.isSuperadmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = Math.max(0, parseInt(searchParams.get('skip') || '0'));
    const status = searchParams.get('status');

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [reports, total] = await Promise.all([
      db.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      db.report.count({ where }),
    ]);

    return NextResponse.json({ reports, total });
  } catch (error) {
    console.error('Get reports error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
