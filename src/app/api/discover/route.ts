import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// Haversine formula to calculate distance between two points
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// Calculate match score based on skill compatibility
function calculateMatchScore(
  userTeachSkills: string[],
  userLearnSkills: string[],
  matchTeachSkills: string[],
  matchLearnSkills: string[]
): number {
  let score = 60; // Base score

  // +10 points for each skill the user wants to learn that the match can teach
  for (const skill of userLearnSkills) {
    if (matchTeachSkills.includes(skill)) {
      score += 10;
    }
  }

  // +10 points for each skill the user can teach that the match wants to learn
  for (const skill of userTeachSkills) {
    if (matchLearnSkills.includes(skill)) {
      score += 10;
    }
  }

  // Add some randomness for variety (0-5%)
  score += Math.random() * 5;

  return Math.min(Math.round(score), 98); // Cap at 98%
}

export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawLat = searchParams.get('lat');
    const rawLng = searchParams.get('lng');
    const rawRadius = searchParams.get('radius');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    
    // Validate and sanitize latitude/longitude
    let latitude: number | undefined;
    let longitude: number | undefined;
    let radiusKm: number = 50;
    
    if (rawLat !== null) {
      const parsed = parseFloat(rawLat);
      if (!isNaN(parsed) && parsed >= -90 && parsed <= 90) {
        latitude = parsed;
      }
    }
    
    if (rawLng !== null) {
      const parsed = parseFloat(rawLng);
      if (!isNaN(parsed) && parsed >= -180 && parsed <= 180) {
        longitude = parsed;
      }
    }
    
    if (rawRadius !== null) {
      const parsed = parseFloat(rawRadius);
      if (!isNaN(parsed) && parsed > 0 && parsed <= 500) {
        radiusKm = parsed;
      }
    }
    
    // Validate pagination
    const validPage = Math.max(1, Math.min(page, 100));
    const validLimit = Math.max(1, Math.min(limit, 50));
    const skillFilter = searchParams.get('skills')?.split(',').filter(Boolean) || [];
    const cityFilter = searchParams.get('city') || '';
    const locationMode = searchParams.get('locationMode') || 'nearby'; // 'nearby', 'global', 'city'
    const skillType = searchParams.get('skillType') || 'both'; // 'teach', 'learn', 'both'
    const sortBy = searchParams.get('sortBy') || 'matchScore'; // 'distance', 'matchScore', 'recent', 'aura'
    const excludeLiked = searchParams.get('excludeLiked') !== 'false'; // default true

    // Get current user with their skills and likes
    const currentUser = await db.user.findUnique({
      where: { id: userId },
      include: {
        teachSkills: { include: { skill: true } },
        learnSkills: { include: { skill: true } },
        likesGiven: true,
      },
    });

    if (!currentUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get blocked user IDs (both directions)
    const [blocksAsBlocker, blocksAsBlocked] = await Promise.all([
      db.block.findMany({ where: { blockerId: userId } }),
      db.block.findMany({ where: { blockedId: userId } }),
    ]);
    const blockedUserIds = new Set([
      ...blocksAsBlocker.map((b: any) => b.blockedId),
      ...blocksAsBlocked.map((b: any) => b.blockerId),
    ]);

    // Get IDs of users already liked
    const likedUserIds = currentUser.likesGiven.map((match) => match.likeeId);

    // Get user's skills for matching
    const userTeachSkills = currentUser.teachSkills.map((ts) => ts.skill.name);
    const userLearnSkills = currentUser.learnSkills.map((ls) => ls.skill.name);

    // Build query conditions
    const whereConditions: any = {
      id: { not: userId },
    };

    // Exclude already liked users
    if (excludeLiked) {
      whereConditions.id = { not: userId, notIn: likedUserIds };
    }

    // Location filtering
    if (locationMode === 'city' && cityFilter) {
      whereConditions.city = { contains: cityFilter, mode: 'insensitive' };
    }

    // Skill filtering with skillType - use raw SQL subquery for better performance
    // Note: Full SQL filtering for skills requires complex JOINs which may vary by database
    // For now, we'll fetch users and do skill filtering in memory
    // In production, consider using a raw SQL query with JOINs

    // Fetch potential matches with basic filtering
    const allUsers = await db.user.findMany({
      where: whereConditions,
      include: {
        teachSkills: { include: { skill: true } },
        learnSkills: { include: { skill: true } },
      },
    });

    // Filter out blocked users
    let filteredUsers = allUsers.filter((user: any) => !blockedUserIds.has(user.id));
    // Apply skill filtering in JavaScript (for complex skill matching)
    if (skillFilter.length > 0) {
      filteredUsers = filteredUsers.filter(user => {
        const userTeachSkills = user.teachSkills.map(ts => ts.skill.name);
        const userLearnSkills = user.learnSkills.map(ls => ls.skill.name);
        
        if (skillType === 'teach') {
          return skillFilter.some(skill => userTeachSkills.includes(skill));
        } else if (skillType === 'learn') {
          return skillFilter.some(skill => userLearnSkills.includes(skill));
        } else {
          // Both - user must have at least one matching skill in either direction
          return skillFilter.some(skill => 
            userTeachSkills.includes(skill) || userLearnSkills.includes(skill)
          );
        }
      });
    }

    // Filter by distance and calculate match scores
    const usersWithDistance = filteredUsers
      .map((user) => {
        let distance = 0;

        // Calculate distance if both users have location
        if (
          latitude &&
          longitude &&
          user.latitude &&
          user.longitude
        ) {
          distance = calculateDistance(
            latitude,
            longitude,
            user.latitude,
            user.longitude
          );
        }

        // Calculate match score
        const matchTeachSkills = user.teachSkills.map((ts) => ts.skill.name);
        const matchLearnSkills = user.learnSkills.map((ls) => ls.skill.name);
        const matchScore = calculateMatchScore(
          userTeachSkills,
          userLearnSkills,
          matchTeachSkills,
          matchLearnSkills
        );

        // Aura bonus: high-aura users get a match score boost
        const auraPoints = user.auraPoints || 0;
        const auraBonus = Math.min(Math.floor(auraPoints / 50), 10); // Up to +10% for 500+ aura
        const boostedMatchScore = Math.min(matchScore + auraBonus, 99);

        // Determine if user is "featured" (top aura tier)
        const isFeatured = auraPoints >= 200;

        return {
          ...user,
          password: undefined,
          fcmToken: undefined,
          refreshTokens: undefined,
          distance: Math.round(distance * 10) / 10,
          hasLocation: !!(user.latitude && user.longitude),
          matchScore: boostedMatchScore,
          isFeatured,
        };
      })
      // Filter by radius for 'nearby' mode
      .filter((user) => {
        // For 'global' mode, don't filter by distance
        if (locationMode === 'global') return true;
        
        // For 'city' mode, only include users with matching city
        if (locationMode === 'city' && cityFilter) {
          return user.city?.toLowerCase() === cityFilter.toLowerCase();
        }
        
        // For 'nearby' mode, filter by radius
        if (!latitude || !longitude) return true;
        if (!user.latitude || !user.longitude) return true; // Include users without location
        return user.distance <= radiusKm;
      })
      // Sort results
      .sort((a, b) => {
        switch (sortBy) {
          case 'distance':
            // Put users with location first, then sort by distance
            if (!a.hasLocation && !b.hasLocation) return 0;
            if (!a.hasLocation) return 1;
            if (!b.hasLocation) return -1;
            return a.distance - b.distance;
          case 'recent':
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case 'aura':
            // Sort by aura points descending, featured users first
            return (b.auraPoints || 0) - (a.auraPoints || 0);
          case 'matchScore':
          default:
            // Featured users get priority, then sort by match score
            if (a.isFeatured && !b.isFeatured) return -1;
            if (!a.isFeatured && b.isFeatured) return 1;
            return b.matchScore - a.matchScore;
        }
      });

    // Paginate results
    const total = usersWithDistance.length;
    const startIndex = (validPage - 1) * validLimit;
    const endIndex = startIndex + validLimit;
    const paginatedUsers = usersWithDistance.slice(startIndex, endIndex);

    // Remove sensitive data
    const sanitizedUsers = paginatedUsers.map(({ password, fcmToken, ...user }) => user);

    return NextResponse.json({
      users: sanitizedUsers,
      pagination: {
        page: validPage,
        limit: validLimit,
        total,
        totalPages: Math.ceil(total / validLimit),
        hasMore: endIndex < total,
      },
    });

  } catch (error) {
    console.error('Discovery error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
