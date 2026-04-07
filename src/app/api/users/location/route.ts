import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// PUT - Update user location
export async function PUT(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { latitude, longitude, city, country } = body;

    // Validate coordinates
    if (latitude !== undefined && (latitude < -90 || latitude > 90)) {
      return NextResponse.json(
        { error: 'Invalid latitude. Must be between -90 and 90' },
        { status: 400 }
      );
    }

    if (longitude !== undefined && (longitude < -180 || longitude > 180)) {
      return NextResponse.json(
        { error: 'Invalid longitude. Must be between -180 and 180' },
        { status: 400 }
      );
    }

    // Update user location
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        latitude: latitude ?? undefined,
        longitude: longitude ?? undefined,
        city: city ?? undefined,
        country: country ?? undefined,
        locationUpdatedAt: new Date(),
      },
    });

    return NextResponse.json({
      user: {
        id: updatedUser.id,
        latitude: updatedUser.latitude,
        longitude: updatedUser.longitude,
        city: updatedUser.city,
        country: updatedUser.country,
        locationUpdatedAt: updatedUser.locationUpdatedAt,
      }
    });

  } catch (error) {
    console.error('Update location error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
