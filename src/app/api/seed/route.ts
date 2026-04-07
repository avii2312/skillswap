import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

// SECURITY: Block seed endpoint in production unless explicitly allowed
const isSeedBlocked = process.env.NODE_ENV === 'production' && process.env.ALLOW_SEED !== 'true'

// POST - Seed the database with initial data (disabled in production unless ALLOW_SEED=true)
export async function POST() {
  // Disable seed endpoint in production by default
  if (isSeedBlocked) {
    return NextResponse.json(
      { error: 'Seed endpoint is disabled in production' },
      { status: 403 }
    )
  }
  
  // Optional: Check for secret token if provided
  const seedSecret = process.env.SEED_SECRET
  if (seedSecret) {
    // In a real implementation, you'd check a header or query param
    // For now, we'll just require the environment to be set
    console.log('Seed endpoint accessed with secret configured')
  }
  
  try {
    // Check if data already exists
    const existingUsers = await db.user.count()
    if (existingUsers > 0) {
      return NextResponse.json({
        message: 'Database already seeded. No changes made.',
        testUser: {
          email: 'test@skillswap.com',
          password: 'password123'
        }
      })
    }

    // Create skills
    const skills = await Promise.all([
      db.skill.create({ data: { name: 'Guitar', category: 'Music' } }),
      db.skill.create({ data: { name: 'Piano', category: 'Music' } }),
      db.skill.create({ data: { name: 'Coding', category: 'Tech' } }),
      db.skill.create({ data: { name: 'Web Development', category: 'Tech' } }),
      db.skill.create({ data: { name: 'Python', category: 'Tech' } }),
      db.skill.create({ data: { name: 'React', category: 'Tech' } }),
      db.skill.create({ data: { name: 'Math', category: 'Academic' } }),
      db.skill.create({ data: { name: 'Physics', category: 'Academic' } }),
      db.skill.create({ data: { name: 'Spanish', category: 'Language' } }),
      db.skill.create({ data: { name: 'French', category: 'Language' } }),
      db.skill.create({ data: { name: 'Japanese', category: 'Language' } }),
      db.skill.create({ data: { name: 'Video Editing', category: 'Creative' } }),
      db.skill.create({ data: { name: 'Photography', category: 'Creative' } }),
      db.skill.create({ data: { name: 'Graphic Design', category: 'Creative' } }),
      db.skill.create({ data: { name: 'Skateboarding', category: 'Sports' } }),
      db.skill.create({ data: { name: 'Yoga', category: 'Sports' } }),
      db.skill.create({ data: { name: 'Cooking', category: 'Lifestyle' } }),
      db.skill.create({ data: { name: 'Meditation', category: 'Lifestyle' } }),
    ])

    // Create a test user with password (for login testing)
    const hashedPassword = await hashPassword('password123')
    const testUser = await db.user.create({
      data: {
        email: 'test@skillswap.com',
        name: 'Test User',
        password: hashedPassword,
        avatar: 'TU',
        bio: 'Test account for login functionality testing',
        auraPoints: 100,
        sessionsCompleted: 0,
        dayStreak: 1
      }
    })

    // Create users with skills
    const users = await Promise.all([
      db.user.create({
        data: {
          email: 'alex@skillswap.com',
          name: 'Alex Chen',
          avatar: 'AC',
          bio: 'Full-stack developer passionate about teaching coding. Love to learn creative skills!',
          auraPoints: 450,
          sessionsCompleted: 23,
          dayStreak: 7
        }
      }),
      db.user.create({
        data: {
          email: 'maya@skillswap.com',
          name: 'Maya Rodriguez',
          avatar: 'MR',
          bio: 'Professional skateboarder and photographer. Looking to expand my skillset!',
          auraPoints: 380,
          sessionsCompleted: 19,
          dayStreak: 4
        }
      }),
      db.user.create({
        data: {
          email: 'jordan@skillswap.com',
          name: 'Jordan Lee',
          avatar: 'JL',
          bio: 'Language enthusiast and tutor. Love meeting new people and exchanging knowledge!',
          auraPoints: 520,
          sessionsCompleted: 31,
          dayStreak: 12
        }
      }),
      db.user.create({
        data: {
          email: 'sam@skillswap.com',
          name: 'Sam Taylor',
          avatar: 'ST',
          bio: 'Computer science student who loves teaching programming and wants to improve in STEM!',
          auraPoints: 290,
          sessionsCompleted: 12,
          dayStreak: 3
        }
      }),
    ])

    // Assign skills to users (teach and learn)
    await Promise.all([
      // Alex: teaches coding, wants to learn video editing & music
      db.teachSkill.create({ data: { userId: users[0].id, skillId: skills[2].id, level: 'Advanced' } }), // Coding
      db.teachSkill.create({ data: { userId: users[0].id, skillId: skills[3].id, level: 'Advanced' } }), // Web Dev
      db.learnSkill.create({ data: { userId: users[0].id, skillId: skills[11].id, level: 'Beginner' } }), // Video Editing
      db.learnSkill.create({ data: { userId: users[0].id, skillId: skills[0].id, level: 'Beginner' } }), // Guitar

      // Maya: teaches skateboarding & photography, wants to learn guitar & math
      db.teachSkill.create({ data: { userId: users[1].id, skillId: skills[14].id, level: 'Advanced' } }), // Skateboarding
      db.teachSkill.create({ data: { userId: users[1].id, skillId: skills[12].id, level: 'Advanced' } }), // Photography
      db.learnSkill.create({ data: { userId: users[1].id, skillId: skills[0].id, level: 'Beginner' } }), // Guitar
      db.learnSkill.create({ data: { userId: users[1].id, skillId: skills[6].id, level: 'Beginner' } }), // Math

      // Jordan: teaches Spanish & French, wants to learn video editing & animation
      db.teachSkill.create({ data: { userId: users[2].id, skillId: skills[8].id, level: 'Advanced' } }), // Spanish
      db.teachSkill.create({ data: { userId: users[2].id, skillId: skills[9].id, level: 'Advanced' } }), // French
      db.learnSkill.create({ data: { userId: users[2].id, skillId: skills[11].id, level: 'Beginner' } }), // Video Editing
      db.learnSkill.create({ data: { userId: users[2].id, skillId: skills[13].id, level: 'Beginner' } }), // Graphic Design

      // Sam: teaches coding & React, wants to learn math & physics
      db.teachSkill.create({ data: { userId: users[3].id, skillId: skills[2].id, level: 'Advanced' } }), // Coding
      db.teachSkill.create({ data: { userId: users[3].id, skillId: skills[5].id, level: 'Advanced' } }), // React
      db.learnSkill.create({ data: { userId: users[3].id, skillId: skills[6].id, level: 'Beginner' } }), // Math
      db.learnSkill.create({ data: { userId: users[3].id, skillId: skills[7].id, level: 'Beginner' } }), // Physics
    ])

    // Create some sessions
    await Promise.all([
      db.session.create({
        data: {
          skillTaught: 'Video Editing',
          skillLearned: 'Python Basics',
          date: new Date('2024-01-15'),
          duration: 60,
          status: 'completed',
          auraEarned: 50,
          teacherId: users[0].id,
          learnerId: users[0].id // Self session for demo
        }
      }),
      db.session.create({
        data: {
          skillTaught: 'Guitar',
          skillLearned: 'Skateboarding Basics',
          date: new Date('2024-01-20'),
          duration: 60,
          status: 'completed',
          auraEarned: 50,
          teacherId: users[1].id,
          learnerId: users[1].id
        }
      }),
      db.session.create({
        data: {
          skillTaught: 'Math',
          skillLearned: 'Spanish Conversation',
          date: new Date('2024-01-25'),
          duration: 60,
          status: 'scheduled',
          auraEarned: 0,
          teacherId: users[2].id,
          learnerId: users[2].id
        }
      }),
    ])

    // Create rewards (physical + digital stickers)
    await Promise.all([
      db.reward.create({ data: { name: 'Notion Pro', description: '1 month of Notion Pro', cost: 500, icon: '📝' } }),
      db.reward.create({ data: { name: 'Canva Premium', description: '1 month of Canva Premium', cost: 450, icon: '🎨' } }),
      db.reward.create({ data: { name: 'Spotify Premium', description: '1 month of Spotify Premium', cost: 400, icon: '🎵' } }),
      db.reward.create({ data: { name: 'AirPods Case', description: 'Enter to win AirPods case', cost: 300, icon: '🎧' } }),
      db.reward.create({ data: { name: 'Tech Keyboard', description: 'Enter to win RGB keyboard', cost: 800, icon: '⌨️' } }),
      db.reward.create({ data: { name: 'iPad Stand', description: 'Enter to win iPad stand', cost: 600, icon: '📱' } }),
      // Digital sticker badges
      db.reward.create({ data: { name: 'Polyglot Badge', description: 'Show off ur language skills', cost: 100, icon: 'sticker:polyglot' } }),
      db.reward.create({ data: { name: 'Quick Learner Badge', description: 'For fast learners who slay', cost: 80, icon: 'sticker:quick-learner' } }),
      db.reward.create({ data: { name: 'Session King Badge', description: 'Crown for session legends', cost: 150, icon: 'sticker:session-king' } }),
      db.reward.create({ data: { name: 'Helpful Hero Badge', description: 'For ppl who always help out', cost: 120, icon: 'sticker:helpful-hero' } }),
      db.reward.create({ data: { name: 'Night Owl Badge', description: 'Late night grind sticker', cost: 90, icon: 'sticker:night-owl' } }),
      db.reward.create({ data: { name: 'Streak Master Badge', description: '7+ day streak flex', cost: 200, icon: 'sticker:streak-master' } }),
    ])

    return NextResponse.json({ 
      message: 'Database seeded successfully',
      data: {
        users: users.length,
        skills: skills.length,
        sessions: 3,
        rewards: 6
      }
    }, { status: 201 })
  } catch (error) {
    console.error('Error seeding database:', error)
    return NextResponse.json({ error: 'Failed to seed database' }, { status: 500 })
  }
}

// GET - Check if database is seeded
export async function GET() {
  try {
    const userCount = await db.user.count()
    const skillCount = await db.skill.count()
    const rewardCount = await db.reward.count()

    return NextResponse.json({
      seeded: userCount > 0,
      counts: {
        users: userCount,
        skills: skillCount,
        rewards: rewardCount
      }
    })
  } catch (error) {
    console.error('Error checking seed status:', error)
    return NextResponse.json({ error: 'Failed to check seed status' }, { status: 500 })
  }
}
