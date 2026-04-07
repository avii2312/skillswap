import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission } from '@/lib/community-permissions';

// GET /api/communities/[id] - Get group detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const group = await db.communityGroup.findUnique({
      where: { id },
      include: { creator: true },
    });

    if (!group || !group.isActive) {
      return NextResponse.json({ error: 'Community not found' }, { status: 404 });
    }

    // Get membership info if logged in
    const userId = verifyAuth(request);
    let myRole = null;
    let myCustomTitle = null;
    if (userId) {
      const membership = await db.groupMember.findFirst({
        where: { groupId: id, userId },
      });
      myRole = membership?.role || null;
      myCustomTitle = membership?.customTitle || null;
    }

    // Get recent members (top 10)
    const recentMembers = await db.groupMember.findMany({
      where: { groupId: id },
      orderBy: { joinedAt: 'desc' },
      take: 10,
      include: { user: true },
    });

    // Get upcoming events count
    const eventCount = await db.groupEvent.count({ where: { groupId: id } });

    return NextResponse.json({
      group: { ...group, myRole, myCustomTitle },
      recentMembers,
      eventCount,
    });
  } catch (error) {
    console.error('Community detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch community' }, { status: 500 });
  }
}

// PUT /api/communities/[id] - Update group info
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

    if (!member || !hasPermission(member.role, 'edit_group')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, banner, category } = body;

    const updateData: any = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (banner !== undefined) updateData.banner = banner;
    if (category !== undefined) updateData.category = category;

    const group = await db.communityGroup.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ group });
  } catch (error) {
    console.error('Community update error:', error);
    return NextResponse.json({ error: 'Failed to update community' }, { status: 500 });
  }
}

// DELETE /api/communities/[id] - Delete group (owner only)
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

    // Check if superadmin
    const user = await db.user.findUnique({ where: { id: userId } });
    const isSuperAdmin = user?.isSuperadmin;

    if (!isSuperAdmin) {
      const member = await db.groupMember.findFirst({
        where: { groupId: id, userId },
      });
      if (!member || !hasPermission(member.role, 'delete_group')) {
        return NextResponse.json({ error: 'Only the owner can delete a group' }, { status: 403 });
      }
    }

    // Soft delete
    await db.communityGroup.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Community delete error:', error);
    return NextResponse.json({ error: 'Failed to delete community' }, { status: 500 });
  }
}
