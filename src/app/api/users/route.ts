import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { verifyAuth } from '@/lib/auth'
import { NextRequest } from 'next/server'

// Zod validation schemas
const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().optional(),
  avatar: z.string().optional(),
  bio: z.string().optional(),
})

const updateUserSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  avatar: z.string().optional(),
  bio: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
})

// GET - Fetch all users or a single user
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('id')

    if (userId) {
      const user = await db.user.findUnique({
        where: { id: userId },
        include: {
          teachSkills: {
            include: { skill: true }
          },
          learnSkills: {
            include: { skill: true }
          }
        }
      })
      
      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      
      return NextResponse.json(user)
    }

    const users = await db.user.findMany({
      include: {
        teachSkills: {
          include: { skill: true }
        },
        learnSkills: {
          include: { skill: true }
        }
      }
    })
    
    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

// POST - Create a new user
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // Validate input with Zod
    const validationResult = createUserSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      )
    }
    
    const { email, name, avatar, bio, password } = validationResult.data

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() }
    })
    
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await db.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        avatar,
        bio,
        password: hashedPassword
      }
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}

// PUT - Update a user (requires authentication)
export async function PUT(request: NextRequest) {
  try {
    // Verify authentication
    const userId = verifyAuth(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    
    // Remove id from body if present (use authenticated user id instead)
    const { id: _, ...updateData } = body

    const user = await db.user.update({
      where: { id: userId },
      data: updateData
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

// DELETE - Delete a user (requires authentication)
export async function DELETE(request: NextRequest) {
  try {
    // Verify authentication
    const userId = verifyAuth(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const targetUserId = searchParams.get('id')

    if (!targetUserId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    // SECURITY: Only allow users to delete their own account
    if (targetUserId !== userId) {
      return NextResponse.json({ error: 'You can only delete your own account' }, { status: 403 })
    }

    await db.user.delete({
      where: { id: targetUserId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
