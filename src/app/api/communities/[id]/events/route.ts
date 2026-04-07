import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, type GroupRole } from '@/lib/community-permissions';

// GET /api/communities/[id]/events - List group events
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);

    const where: any = { groupId: id };
    if (status) where.status = status;

    const events = await db.groupEvent.findMany({
      where,
      orderBy: { startsAt: 'asc' },
      take: limit,
      include: { creator: true },
    });

    // Attach RSVP status for logged-in user
    const userId = verifyAuth(request);
    let eventsWithRsvp = events;
    if (userId) {
      eventsWithRsvp = await Promise.all(
        events.map(async (e: any) => {
          const rsvp = await db.eventAttendee.findFirst({
            where: { eventId: e.id, userId },
          });
          return { ...e, myRsvp: rsvp?.status || null };
        })
      );
    }

    return NextResponse.json({ events: eventsWithRsvp });
  } catch (error) {
    console.error('Events list error:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

// POST /api/communities/[id]/events - Create event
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

    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'create_event')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, eventType, location, meetLink, startsAt, endsAt, capacity } = body;

    if (!title || title.trim().length < 3) {
      return NextResponse.json({ error: 'Event title required (min 3 chars)' }, { status: 400 });
    }
    if (!startsAt) {
      return NextResponse.json({ error: 'Start time required' }, { status: 400 });
    }

    const event = await db.groupEvent.create({
      data: {
        groupId: id,
        creatorId: userId,
        title: title.trim(),
        description: description?.trim() || null,
        eventType: eventType || 'online',
        location: location || null,
        meetLink: meetLink || null,
        startsAt: new Date(startsAt),
        endsAt: endsAt ? new Date(endsAt) : null,
        capacity: capacity ? parseInt(capacity) : null,
        attendeeCount: 1,
      },
    });

    // Auto-RSVP creator as going
    await db.eventAttendee.create({
      data: { eventId: event.id, userId, status: 'going' },
    });

    return NextResponse.json({ event: { ...event, myRsvp: 'going' } }, { status: 201 });
  } catch (error) {
    console.error('Create event error:', error);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
