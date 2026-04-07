import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, canManageUser, type GroupRole } from '@/lib/community-permissions';

// POST /api/communities/[id]/members/mute - Mute a member
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: groupId } = await params;

    const body = await request.json();
    const { userId: targetUserId, durationMinutes } = body;

    if (!targetUserId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 });
    }

    if (!durationMinutes || typeof durationMinutes !== 'number' || durationMinutes < 1) {
      return NextResponse.json({ error: 'durationMinutes must be a positive number' }, { status: 400 });
    }

    // Check actor membership and permissions
    const actorMember = await db.groupMember.findFirst({
      where: { groupId, userId },
    });
    if (!actorMember || !hasPermission(actorMember.role as GroupRole, 'mute_member')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Check target membership
    const targetMember = await db.groupMember.findFirst({
      where: { groupId, userId: targetUserId },
    });
    if (!targetMember) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Check role hierarchy - can't mute someone of equal or higher role
    if (!canManageUser(actorMember.role as GroupRole, targetMember.role as GroupRole)) {
      return NextResponse.json({ error: 'Cannot mute this member' }, { status: 403 });
    }

    // Calculate muted_until timestamp
    const mutedUntil = new Date(Date.now() + durationMinutes * 60 * 1000);

    const updated = await db.groupMember.update({
      where: { id: targetMember.id },
      data: { mutedUntil },
    });

    return NextResponse.json({
      success: true,
      member: updated,
      mutedUntil: mutedUntil.toISOString(),
    });
  } catch (error) {
    console.error('Mute member error:', error);
    return NextResponse.json({ error: 'Failed to mute member' }, { status: 500 });
  }
}
