import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { generateSlug, GROUP_CATEGORIES } from '@/lib/community-permissions';

// GET /api/communities - List/search communities
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const myGroups = searchParams.get('my') === 'true';
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const skip = parseInt(searchParams.get('skip') || '0');

    const where: any = { isActive: true };
    if (category && category !== 'all') where.category = category;
    if (search) where.name = { contains: search };

    // If requesting user's groups, filter by membership
    if (myGroups) {
      const userId = verifyAuth(request);
      if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const memberships = await db.groupMember.findMany({ where: { userId } });
      const groupIds = memberships.map((m: any) => m.groupId);
      if (groupIds.length === 0) {
        return NextResponse.json({ groups: [], total: 0 });
      }
      where.id = { in: groupIds };
    }

    const [groups, total] = await Promise.all([
      db.communityGroup.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: { creator: true },
      }),
      db.communityGroup.count({ where }),
    ]);

    // If user is logged in, attach their membership status
    const userId = verifyAuth(request);
    let groupsWithMembership = groups;
    if (userId) {
      groupsWithMembership = await Promise.all(
        groups.map(async (g: any) => {
          const membership = await db.groupMember.findFirst({
            where: { groupId: g.id, userId },
          });
          return { ...g, myRole: membership?.role || null, myCustomTitle: membership?.customTitle || null };
        })
      );
    }

    return NextResponse.json({
      groups: groupsWithMembership,
      total,
      categories: GROUP_CATEGORIES,
    });
  } catch (error) {
    console.error('Community list error:', error);
    return NextResponse.json({ error: 'Failed to fetch communities' }, { status: 500 });
  }
}

// POST /api/communities - Create a new community group
export async function POST(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, banner, category, privacy } = body;

    if (!name || name.trim().length < 3) {
      return NextResponse.json({ error: 'Group name must be at least 3 characters' }, { status: 400 });
    }

    if (name.trim().length > 100) {
      return NextResponse.json({ error: 'Group name too long (max 100)' }, { status: 400 });
    }

    if (category && !GROUP_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 });
    }

    const slug = generateSlug(name.trim());

    // Create group
    const group = await db.communityGroup.create({
      data: {
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        banner: banner || null,
        category: category || 'general',
        privacy: privacy || 'public',
        creatorId: userId,
        memberCount: 1,
      },
    });

    // Add creator as owner
    await db.groupMember.create({
      data: {
        groupId: group.id,
        userId,
        role: 'owner',
      },
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    console.error('Community create error:', error);
    return NextResponse.json({ error: 'Failed to create community' }, { status: 500 });
  }
}
