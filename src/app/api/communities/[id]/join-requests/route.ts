import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, type GroupRole } from '@/lib/community-permissions';

// GET /api/communities/[id]/join-requests - List pending requests
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'approve_join')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const requests = await db.groupJoinRequest.findMany({
      where: { groupId: id, status: 'pending' },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Join requests list error:', error);
    return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
  }
}

// PUT /api/communities/[id]/join-requests - Approve or reject
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'approve_join')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { requestId, action } = body; // action: 'approve' | 'reject'

    if (!requestId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'requestId and action (approve/reject) required' }, { status: 400 });
    }

    const joinRequest = await db.groupJoinRequest.findFirst({
      where: { id: requestId, groupId: id, status: 'pending' },
    });
    if (!joinRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (action === 'approve') {
      // Add as member
      await db.groupMember.create({
        data: { groupId: id, userId: joinRequest.userId, role: 'member' },
      });

      // Increment member count
      const group = await db.communityGroup.findUnique({ where: { id } });
      if (group) {
        await db.communityGroup.update({
          where: { id },
          data: { memberCount: group.memberCount + 1 },
        });
      }
    }

    await db.groupJoinRequest.update({
      where: { id: requestId },
      data: {
        status: action === 'approve' ? 'approved' : 'rejected',
        reviewedBy: userId,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, action });
  } catch (error) {
    console.error('Join request action error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
