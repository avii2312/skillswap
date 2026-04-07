import { NextRequest, NextResponse } from 'next/server';
import { db, pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// Superadmin middleware
async function verifySuperAdmin(request: NextRequest): Promise<string | null> {
  const userId = verifyAuth(request);
  if (!userId) return null;

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user?.isSuperadmin) return null;

  return userId;
}

// GET /api/superadmin - Dashboard stats + management data
export async function GET(request: NextRequest) {
  try {
    const userId = await verifySuperAdmin(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized - Superadmin only' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const section = searchParams.get('section') || 'overview';

    if (section === 'overview') {
      const [userCount, groupCount, sessionCount, postCount] = await Promise.all([
        db.user.count(),
        db.communityGroup.count({ where: { isActive: true } }),
        db.session.findMany(),
        db.groupPost.count(),
      ]);

      // Recent signups
      const recentUsers = await db.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      const safeUsers = recentUsers.map((u: any) => {
        const { password, ...safe } = u;
        return safe;
      });

      return NextResponse.json({
        stats: {
          totalUsers: userCount,
          totalGroups: groupCount,
          totalSessions: sessionCount.length,
          totalPosts: postCount,
        },
        recentUsers: safeUsers,
      });
    }

    if (section === 'users') {
      const search = searchParams.get('search') || '';
      const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
      const skip = parseInt(searchParams.get('skip') || '0');

      const where: any = {};
      if (search) {
        where.OR = [
          { name: { contains: search } },
          { email: { contains: search } },
        ];
      }

      const [users, total] = await Promise.all([
        db.user.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip }),
        db.user.count({ where }),
      ]);
      const safeUsers = users.map((u: any) => {
        const { password, ...safe } = u;
        return safe;
      });

      return NextResponse.json({ users: safeUsers, total });
    }

    if (section === 'groups') {
      const groups = await db.communityGroup.findMany({
        orderBy: { createdAt: 'desc' },
        include: { creator: true },
      });
      return NextResponse.json({ groups });
    }

    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  } catch (error) {
    console.error('Superadmin GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/superadmin - Manage users/groups
export async function PUT(request: NextRequest) {
  try {
    const adminId = await verifySuperAdmin(request);
    if (!adminId) {
      return NextResponse.json({ error: 'Unauthorized - Superadmin only' }, { status: 403 });
    }

    const body = await request.json();
    const { action, targetId, data } = body;

    switch (action) {
      case 'ban_user': {
        // Soft-ban: set a flag or delete refresh tokens
        await db.refreshToken.deleteMany({ where: { userId: targetId } });
        return NextResponse.json({ success: true, message: 'User sessions invalidated' });
      }

      case 'set_superadmin': {
        await pool.query('UPDATE "user" SET is_superadmin = $1 WHERE id = $2', [data.isSuperadmin ? 1 : 0, targetId]);
        return NextResponse.json({ success: true });
      }

      case 'delete_group': {
        await db.communityGroup.update({
          where: { id: targetId },
          data: { isActive: false },
        });
        return NextResponse.json({ success: true });
      }

      case 'restore_group': {
        await db.communityGroup.update({
          where: { id: targetId },
          data: { isActive: true },
        });
        return NextResponse.json({ success: true });
      }

      case 'update_user': {
        const updateData: any = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.bio !== undefined) updateData.bio = data.bio;
        if (data.auraPoints !== undefined) updateData.auraPoints = data.auraPoints;

        await db.user.update({
          where: { id: targetId },
          data: updateData,
        });
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Superadmin PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
