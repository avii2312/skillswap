import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, canManageUser, getAssignableRoles, type GroupRole } from '@/lib/community-permissions';

// GET /api/communities/[id]/members - List members
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');

    const where: any = { groupId: id };
    if (role) where.role = role;

    const members = await db.groupMember.findMany({
      where,
      orderBy: { joinedAt: 'asc' },
      include: { user: true },
    });

    return NextResponse.json({ members });
  } catch (error) {
    console.error('Members list error:', error);
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
  }
}

// POST /api/communities/[id]/members - Join group
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const group = await db.communityGroup.findUnique({ where: { id } });
    if (!group || !group.isActive) {
      return NextResponse.json({ error: 'Community not found' }, { status: 404 });
    }

    // Check if already a member
    const existing = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (existing) {
      return NextResponse.json({ error: 'Already a member' }, { status: 400 });
    }

    // Private group → create join request
    if (group.privacy === 'private') {
      const existingRequest = await db.groupJoinRequest.findFirst({
        where: { groupId: id, userId, status: 'pending' },
      });
      if (existingRequest) {
        return NextResponse.json({ error: 'Join request already pending' }, { status: 400 });
      }

      await db.groupJoinRequest.create({
        data: { groupId: id, userId },
      });

      return NextResponse.json({ message: 'Join request sent', pending: true }, { status: 201 });
    }

    // Public group → join directly
    const member = await db.groupMember.create({
      data: { groupId: id, userId, role: 'member' },
    });

    // Increment member count
    await db.communityGroup.update({
      where: { id },
      data: { memberCount: group.memberCount + 1 },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error('Join group error:', error);
    return NextResponse.json({ error: 'Failed to join community' }, { status: 500 });
  }
}

// DELETE /api/communities/[id]/members - Leave group or kick member
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get('userId') || userId; // kick or self-leave

    if (targetUserId !== userId) {
      // Kicking another member - check permissions
      const actorMember = await db.groupMember.findFirst({
        where: { groupId: id, userId },
      });
      const targetMember = await db.groupMember.findFirst({
        where: { groupId: id, userId: targetUserId },
      });

      if (!actorMember || !targetMember) {
        return NextResponse.json({ error: 'Member not found' }, { status: 404 });
      }

      if (!hasPermission(actorMember.role as GroupRole, 'kick_member') ||
          !canManageUser(actorMember.role as GroupRole, targetMember.role as GroupRole)) {
        return NextResponse.json({ error: 'Cannot kick this member' }, { status: 403 });
      }
    }

    // Can't leave if you're the owner (must transfer first)
    const memberToRemove = await db.groupMember.findFirst({
      where: { groupId: id, userId: targetUserId },
    });
    if (!memberToRemove) {
      return NextResponse.json({ error: 'Not a member' }, { status: 404 });
    }

    if (memberToRemove.role === 'owner' && targetUserId === userId) {
      return NextResponse.json({ error: 'Transfer ownership before leaving' }, { status: 400 });
    }

    await db.groupMember.delete({ where: { id: memberToRemove.id } });

    // Decrement member count
    const group = await db.communityGroup.findUnique({ where: { id } });
    if (group) {
      await db.communityGroup.update({
        where: { id },
        data: { memberCount: Math.max(0, group.memberCount - 1) },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Leave/kick error:', error);
    return NextResponse.json({ error: 'Failed to remove member' }, { status: 500 });
  }
}

// PUT /api/communities/[id]/members - Update member role or custom title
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
    const body = await request.json();
    const { targetUserId, role, customTitle } = body;

    if (!targetUserId) {
      return NextResponse.json({ error: 'targetUserId required' }, { status: 400 });
    }

    // Check actor permissions
    const actorMember = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    const targetMember = await db.groupMember.findFirst({
      where: { groupId: id, userId: targetUserId },
    });

    if (!actorMember || !targetMember) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Check if superadmin
    const user = await db.user.findUnique({ where: { id: userId } });
    const isSuperAdmin = user?.isSuperadmin;

    const updateData: any = {};

    // Role change
    if (role !== undefined) {
      if (!isSuperAdmin) {
        if (!hasPermission(actorMember.role as GroupRole, 'set_role')) {
          return NextResponse.json({ error: 'Cannot change roles' }, { status: 403 });
        }
        if (!canManageUser(actorMember.role as GroupRole, targetMember.role as GroupRole)) {
          return NextResponse.json({ error: 'Cannot manage this member' }, { status: 403 });
        }
        const assignable = getAssignableRoles(actorMember.role as GroupRole);
        if (!assignable.includes(role)) {
          return NextResponse.json({ error: `Cannot assign role: ${role}` }, { status: 403 });
        }
      }

      // If promoting to owner, demote current owner to admin
      if (role === 'owner') {
        if (actorMember.role !== 'owner' && !isSuperAdmin) {
          return NextResponse.json({ error: 'Only the owner can transfer ownership' }, { status: 403 });
        }
        await db.groupMember.update({
          where: { id: actorMember.id },
          data: { role: 'admin' },
        });
      }

      updateData.role = role;
    }

    // Custom title change (admin+ can set for anyone below them)
    if (customTitle !== undefined) {
      if (!isSuperAdmin && !hasPermission(actorMember.role as GroupRole, 'set_custom_title')) {
        return NextResponse.json({ error: 'Cannot set custom titles' }, { status: 403 });
      }
      updateData.customTitle = customTitle || null;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const updated = await db.groupMember.update({
      where: { id: targetMember.id },
      data: updateData,
    });

    return NextResponse.json({ member: updated });
  } catch (error) {
    console.error('Update member error:', error);
    return NextResponse.json({ error: 'Failed to update member' }, { status: 500 });
  }
}
