import { NextRequest, NextResponse } from 'next/server';
import { db, pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, type GroupRole } from '@/lib/community-permissions';

// PUT /api/communities/[id]/events/[eventId] - Edit event
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: groupId, eventId } = await params;

    // Check membership and permissions
    const member = await db.groupMember.findFirst({
      where: { groupId, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'manage_events')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Verify event exists and belongs to this group
    const event = await db.groupEvent.findUnique({ where: { id: eventId } });
    if (!event || event.groupId !== groupId) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const body = await request.json();
    const { title, description, date, time, location, capacity, eventType } = body;

    const updateData: any = {};

    if (title !== undefined) {
      if (!title || title.trim().length < 3) {
        return NextResponse.json({ error: 'Event title required (min 3 chars)' }, { status: 400 });
      }
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    if (date !== undefined) {
      const parsed = new Date(date);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
      }
      updateData.startsAt = parsed;
    }

    if (time !== undefined) {
      if (updateData.startsAt || event.startsAt) {
        // If a new date was also provided use that, otherwise use existing startsAt
        const baseDate = updateData.startsAt ? new Date(updateData.startsAt) : new Date(event.startsAt);
        const [hours, minutes] = time.split(':').map(Number);
        if (!isNaN(hours) && !isNaN(minutes)) {
          baseDate.setHours(hours, minutes, 0, 0);
          updateData.startsAt = baseDate;
        }
      }
    }

    if (location !== undefined) {
      updateData.location = location || null;
    }

    if (capacity !== undefined) {
      const cap = capacity === null ? null : parseInt(capacity);
      if (cap !== null && (isNaN(cap) || cap < 1)) {
        return NextResponse.json({ error: 'Capacity must be a positive number' }, { status: 400 });
      }
      updateData.capacity = cap;
    }

    if (eventType !== undefined) {
      if (!['online', 'in_person', 'hybrid'].includes(eventType)) {
        return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
      }
      updateData.eventType = eventType;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const updated = await db.groupEvent.update({
      where: { id: eventId },
      data: updateData,
    });

    return NextResponse.json({ event: updated });
  } catch (error) {
    console.error('Edit event error:', error);
    return NextResponse.json({ error: 'Failed to edit event' }, { status: 500 });
  }
}

// DELETE /api/communities/[id]/events/[eventId] - Delete event
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: groupId, eventId } = await params;

    // Check membership and permissions
    const member = await db.groupMember.findFirst({
      where: { groupId, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'manage_events')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Verify event exists and belongs to this group
    const event = await db.groupEvent.findUnique({ where: { id: eventId } });
    if (!event || event.groupId !== groupId) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Delete associated attendee records first
    await pool.query('DELETE FROM event_attendee WHERE event_id = $1', [eventId]);

    // Delete the event
    await db.groupEvent.delete({ where: { id: eventId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete event error:', error);
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
