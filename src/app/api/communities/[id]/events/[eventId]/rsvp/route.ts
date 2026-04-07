import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// POST /api/communities/[id]/events/[eventId]/rsvp - RSVP to event
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, eventId } = await params;

    // Check membership
    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member) {
      return NextResponse.json({ error: 'Must be a member to RSVP' }, { status: 403 });
    }

    const body = await request.json();
    const { status } = body; // 'going' | 'interested' | 'not_going'

    if (!['going', 'interested', 'not_going'].includes(status)) {
      return NextResponse.json({ error: 'Invalid RSVP status' }, { status: 400 });
    }

    const event = await db.groupEvent.findUnique({ where: { id: eventId } });
    if (!event || event.groupId !== id) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Check capacity
    if (status === 'going' && event.capacity && event.attendeeCount >= event.capacity) {
      return NextResponse.json({ error: 'Event is full' }, { status: 400 });
    }

    const existing = await db.eventAttendee.findFirst({
      where: { eventId, userId },
    });

    if (existing) {
      const wasGoing = existing.status === 'going';
      const isNowGoing = status === 'going';

      await db.eventAttendee.update({
        where: { id: existing.id },
        data: { status },
      });

      // Update attendee count
      if (wasGoing && !isNowGoing) {
        await db.groupEvent.update({
          where: { id: eventId },
          data: { attendeeCount: Math.max(0, event.attendeeCount - 1) },
        });
      } else if (!wasGoing && isNowGoing) {
        await db.groupEvent.update({
          where: { id: eventId },
          data: { attendeeCount: event.attendeeCount + 1 },
        });
      }
    } else {
      await db.eventAttendee.create({
        data: { eventId, userId, status },
      });

      if (status === 'going') {
        await db.groupEvent.update({
          where: { id: eventId },
          data: { attendeeCount: event.attendeeCount + 1 },
        });
      }
    }

    // Cancel RSVP
    if (status === 'not_going' && existing) {
      await db.eventAttendee.delete({ where: { id: existing.id } });
    }

    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error('RSVP error:', error);
    return NextResponse.json({ error: 'Failed to RSVP' }, { status: 500 });
  }
}

// GET /api/communities/[id]/events/[eventId]/rsvp - List attendees
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const { eventId } = await params;

    const attendees = await db.eventAttendee.findMany({
      where: { eventId },
      include: { user: true },
      orderBy: { createdAt: 'asc' },
    });

    const going = attendees.filter((a: any) => a.status === 'going');
    const interested = attendees.filter((a: any) => a.status === 'interested');

    return NextResponse.json({ going, interested, total: attendees.length });
  } catch (error) {
    console.error('Attendees list error:', error);
    return NextResponse.json({ error: 'Failed to fetch attendees' }, { status: 500 });
  }
}
