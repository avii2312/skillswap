// API Utility functions for Seekho

// Use relative URL for API calls - works in both dev and production
const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api'

// Types
export interface User {
  id: string
  email: string
  name: string | null
  avatar: string | null
  bio: string | null
  auraPoints: number
  sessionsCompleted: number
  dayStreak: number
  city?: string | null
  country?: string | null
  latitude?: number | null
  longitude?: number | null
  isOnline?: boolean
  lastSeenAt?: string | null
  isSuperadmin?: boolean
  acceptedTermsAt?: string | null
  teachSkills?: UserSkill[]
  learnSkills?: UserSkill[]
}

export interface UserSkill {
  id: string
  level: string
  skill: {
    id: string
    name: string
    category: string
  }
}

export interface Skill {
  id: string
  name: string
  category: string
}

export interface Session {
  id: string
  skillTaught: string
  skillLearned: string
  date: string
  duration: number
  status: string
  auraEarned: number
  meetLink?: string | null
  teacher?: User
  learner?: User
  partner?: string
  partnerAvatar?: string
}

export interface Match {
  id: string
  name: string
  avatar: string | null
  age?: number
  location?: string
  bio?: string
  aura: number
  sessionsCompleted?: number
  canTeach?: string[]
  wantsToLearn?: string[]
  matchPercentage?: number
}

export interface Reward {
  id: string
  name: string
  description: string
  cost: number
  icon: string
  available: boolean
}

// Authenticated fetch wrapper with auto-refresh
async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let res = await fetch(url, { ...options, headers, credentials: 'include' })

  // Auto-refresh on 401 — refresh token is in httpOnly cookie
  if (res.status === 401 && token) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })

    if (refreshRes.ok) {
      const data = await refreshRes.json()
      localStorage.setItem('accessToken', data.accessToken)

      headers['Authorization'] = `Bearer ${data.accessToken}`
      res = await fetch(url, { ...options, headers, credentials: 'include' })
    } else {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('user')
    }
  }

  return res
}

// Auth API
export async function login(email: string, password: string): Promise<any> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || 'Login failed')
  }
  return res.json()
}

export async function register(data: {
  email: string
  password: string
  name: string
  teachSkills?: string[]
  learnSkills?: string[]
}): Promise<any> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || 'Registration failed')
  }
  return res.json()
}

export async function getCurrentUser(): Promise<User> {
  const res = await authFetch(`${API_BASE}/auth/me`)
  if (!res.ok) throw new Error('Not authenticated')
  const data = await res.json()
  return data.user
}

// Users API
export async function getUsers(): Promise<User[]> {
  const res = await authFetch(`${API_BASE}/users`)
  if (!res.ok) throw new Error('Failed to fetch users')
  return res.json()
}

export async function getUser(id: string): Promise<User> {
  const res = await authFetch(`${API_BASE}/users?id=${id}`)
  if (!res.ok) throw new Error('Failed to fetch user')
  return res.json()
}

export async function updateUser(_id: string, data: Partial<User>): Promise<User> {
  const res = await authFetch(`${API_BASE}/users`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to update user')
  return res.json()
}

export async function updateUserSkills(data: {
  teachSkills: Array<{ name: string; category?: string; level?: string }>
  learnSkills: Array<{ name: string; category?: string; level?: string }>
}): Promise<User> {
  const res = await authFetch(`${API_BASE}/users/skills`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to update user skills')
  return res.json()
}

export async function createSkill(data: { name: string; category: string }): Promise<Skill> {
  const res = await fetch(`${API_BASE}/skills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to create skill')
  return res.json()
}

export async function updateLocation(data: {
  latitude?: number
  longitude?: number
  city?: string
  country?: string
}): Promise<any> {
  const res = await authFetch(`${API_BASE}/users/location`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to update location')
  return res.json()
}

// Skills API
export async function getSkills(): Promise<Skill[]> {
  const res = await fetch(`${API_BASE}/skills`)
  if (!res.ok) throw new Error('Failed to fetch skills')
  const data = await res.json()
  // Handle both array response and object with skills property
  return Array.isArray(data) ? data : data.skills || []
}

// Sessions API
export async function getSessions(userId?: string): Promise<Session[]> {
  const url = userId ? `${API_BASE}/sessions?userId=${userId}` : `${API_BASE}/sessions`
  const res = await authFetch(url)
  if (!res.ok) throw new Error('Failed to fetch sessions')
  return res.json()
}

export async function createSession(data: {
  skillTaught: string
  skillLearned: string
  date: string
  duration: number
  teacherId: string
  learnerId: string
}): Promise<Session> {
  const res = await authFetch(`${API_BASE}/sessions`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to create session')
  return res.json()
}

export async function updateSession(id: string, data: { status?: string; auraEarned?: number; meetLink?: string }): Promise<Session> {
  const res = await authFetch(`${API_BASE}/sessions`, {
    method: 'PUT',
    body: JSON.stringify({ id, ...data })
  })
  if (!res.ok) throw new Error('Failed to update session')
  return res.json()
}

// Discovery API
export async function discoverUsers(params: {
  latitude?: number
  longitude?: number
  radius?: number
  page?: number
  limit?: number
  locationMode?: 'nearby' | 'global' | 'city'
  city?: string
  skills?: string[]
  skillType?: 'teach' | 'learn' | 'both'
  sortBy?: 'distance' | 'matchScore' | 'recent' | 'aura'
}): Promise<{ users: any[]; pagination: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean } }> {
  const searchParams = new URLSearchParams()
  
  if (params.latitude) searchParams.set('lat', params.latitude.toString())
  if (params.longitude) searchParams.set('lng', params.longitude.toString())
  if (params.radius) searchParams.set('radius', params.radius.toString())
  if (params.page) searchParams.set('page', params.page.toString())
  if (params.limit) searchParams.set('limit', params.limit.toString())
  if (params.locationMode) searchParams.set('locationMode', params.locationMode)
  if (params.city) searchParams.set('city', params.city)
  if (params.skills?.length) searchParams.set('skills', params.skills.join(','))
  if (params.skillType) searchParams.set('skillType', params.skillType)
  if (params.sortBy) searchParams.set('sortBy', params.sortBy)
  
  const res = await authFetch(`${API_BASE}/discover?${searchParams.toString()}`)
  if (!res.ok) throw new Error('Failed to fetch discover users')
  return res.json()
}

// Matches API
export async function getMatches(): Promise<any[]> {
  const res = await authFetch(`${API_BASE}/matches?type=matches`)
  if (!res.ok) throw new Error('Failed to fetch matches')
  const data = await res.json()
  if (Array.isArray(data)) return data
  return (data.matches || []).map((m: any) => ({
    ...m.user,
    matchPercentage: m.matchScore,
    matchId: m.matchId,
  }))
}

export async function likeUser(likeeId: string): Promise<{ isMutual: boolean }> {
  const res = await authFetch(`${API_BASE}/matches`, {
    method: 'POST',
    body: JSON.stringify({ likeeId })
  })
  if (!res.ok) throw new Error('Failed to like user')
  const data = await res.json()
  return { isMutual: data.isMutual ?? data.match?.isMutual ?? false }
}

// Rewards API
export async function getRewards(): Promise<Reward[]> {
  const res = await fetch(`${API_BASE}/rewards`)
  if (!res.ok) throw new Error('Failed to fetch rewards')
  return res.json()
}

export async function getMyClaimedRewards(): Promise<string[]> {
  const res = await authFetch(`${API_BASE}/rewards?mine=true`)
  if (!res.ok) return []
  const data = await res.json()
  return data.claimedRewardIds || []
}

export async function claimReward(rewardId: string): Promise<{ success: boolean }> {
  const res = await authFetch(`${API_BASE}/rewards`, {
    method: 'POST',
    body: JSON.stringify({ rewardId })
  })
  if (!res.ok) throw new Error('Failed to claim reward')
  return res.json()
}

// Conversations API
export async function getConversations(): Promise<any> {
  const res = await authFetch(`${API_BASE}/conversations`)
  if (!res.ok) throw new Error('Failed to fetch conversations')
  return res.json()
}

export async function getConversation(id: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/conversations/${id}`)
  if (!res.ok) throw new Error('Failed to fetch conversation')
  return res.json()
}

export async function createConversation(otherUserId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/conversations`, {
    method: 'POST',
    body: JSON.stringify({ otherUserId })
  })
  if (!res.ok) throw new Error('Failed to create conversation')
  return res.json()
}

export async function getMessages(conversationId: string, page = 1): Promise<any> {
  const res = await authFetch(`${API_BASE}/conversations/${conversationId}/messages?page=${page}`)
  if (!res.ok) throw new Error('Failed to fetch messages')
  return res.json()
}

export async function sendMessage(conversationId: string, content: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content })
  })
  if (!res.ok) throw new Error('Failed to send message')
  return res.json()
}

// Session Reviews API
export async function getSessionReviews(sessionId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/sessions/${sessionId}/reviews`)
  if (!res.ok) throw new Error('Failed to fetch reviews')
  return res.json()
}

export async function createSessionReview(sessionId: string, data: { revieweeId: string; rating: number; reviewText?: string }): Promise<any> {
  const res = await authFetch(`${API_BASE}/sessions/${sessionId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to create review')
  return res.json()
}

// Notifications API
export async function getNotifications(limit = 50): Promise<{ notifications: any[]; unreadCount: number }> {
  const res = await authFetch(`${API_BASE}/notifications?limit=${limit}`)
  if (!res.ok) throw new Error('Failed to fetch notifications')
  return res.json()
}

export async function markNotificationsRead(notificationIds?: string[]): Promise<{ unreadCount: number }> {
  const res = await authFetch(`${API_BASE}/notifications`, {
    method: 'PUT',
    body: JSON.stringify(notificationIds ? { notificationIds } : { markAll: true }),
  })
  if (!res.ok) throw new Error('Failed to update notifications')
  return res.json()
}

// Change Password API
export async function changePassword(currentPassword: string, newPassword: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/auth/change-password`, {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || 'Failed to change password')
  }
  return res.json()
}

// Forgot Password API
export async function forgotPassword(email: string): Promise<any> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  if (!res.ok) throw new Error('Failed to send reset link')
  return res.json()
}

// Seed API
export async function seedDatabase(): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/seed`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to seed database')
  return res.json()
}

export async function checkSeedStatus(): Promise<{ seeded: boolean; counts: { users: number; skills: number; rewards: number } }> {
  const res = await fetch(`${API_BASE}/seed`)
  if (!res.ok) throw new Error('Failed to check seed status')
  return res.json()
}

// ════════════════════════════════════════════════════════════
// COMMUNITY API
// ════════════════════════════════════════════════════════════

export async function getCommunities(params?: {
  category?: string; search?: string; my?: boolean; limit?: number; skip?: number
}): Promise<{ groups: any[]; total: number; categories: string[] }> {
  const sp = new URLSearchParams()
  if (params?.category) sp.set('category', params.category)
  if (params?.search) sp.set('search', params.search)
  if (params?.my) sp.set('my', 'true')
  if (params?.limit) sp.set('limit', params.limit.toString())
  if (params?.skip) sp.set('skip', params.skip.toString())
  const res = await authFetch(`${API_BASE}/communities?${sp.toString()}`)
  if (!res.ok) throw new Error('Failed to fetch communities')
  return res.json()
}

export async function getCommunity(id: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${id}`)
  if (!res.ok) throw new Error('Failed to fetch community')
  return res.json()
}

export async function createCommunity(data: {
  name: string; description?: string; banner?: string; category?: string; privacy?: string
}): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities`, {
    method: 'POST', body: JSON.stringify(data),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to create community') }
  return res.json()
}

export async function updateCommunity(id: string, data: any): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${id}`, {
    method: 'PUT', body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to update community')
  return res.json()
}

export async function deleteCommunity(id: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete community')
  return res.json()
}

export async function joinCommunity(id: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${id}/members`, { method: 'POST' })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to join') }
  return res.json()
}

export async function leaveCommunity(id: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${id}/members`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to leave community')
  return res.json()
}

export async function kickMember(groupId: string, userId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/members?userId=${userId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to kick member')
  return res.json()
}

export async function updateMemberRole(groupId: string, targetUserId: string, role?: string, customTitle?: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/members`, {
    method: 'PUT', body: JSON.stringify({ targetUserId, role, customTitle }),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to update role') }
  return res.json()
}

export async function getGroupMembers(groupId: string, role?: string): Promise<any> {
  const url = role ? `${API_BASE}/communities/${groupId}/members?role=${role}` : `${API_BASE}/communities/${groupId}/members`
  const res = await authFetch(url)
  if (!res.ok) throw new Error('Failed to fetch members')
  return res.json()
}

export async function getGroupPosts(groupId: string, skip = 0, limit = 20): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts?skip=${skip}&limit=${limit}`)
  if (!res.ok) throw new Error('Failed to fetch posts')
  return res.json()
}

export async function createGroupPost(groupId: string, content: string, image?: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts`, {
    method: 'POST', body: JSON.stringify({ content, image }),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to create post') }
  return res.json()
}

export async function deleteGroupPost(groupId: string, postId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts?postId=${postId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete post')
  return res.json()
}

export async function pinGroupPost(groupId: string, postId: string, isPinned: boolean): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts`, {
    method: 'PUT', body: JSON.stringify({ postId, isPinned }),
  })
  if (!res.ok) throw new Error('Failed to pin post')
  return res.json()
}

export async function togglePostLike(groupId: string, postId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts/${postId}/likes`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to toggle like')
  return res.json()
}

export async function getPostComments(groupId: string, postId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts/${postId}/comments`)
  if (!res.ok) throw new Error('Failed to fetch comments')
  return res.json()
}

export async function createPostComment(groupId: string, postId: string, content: string, parentId?: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts/${postId}/comments`, {
    method: 'POST', body: JSON.stringify({ content, parentId }),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to comment') }
  return res.json()
}

export async function deletePostComment(groupId: string, postId: string, commentId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts/${postId}/comments?commentId=${commentId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete comment')
  return res.json()
}

export async function getGroupEvents(groupId: string, status?: string): Promise<any> {
  const url = status ? `${API_BASE}/communities/${groupId}/events?status=${status}` : `${API_BASE}/communities/${groupId}/events`
  const res = await authFetch(url)
  if (!res.ok) throw new Error('Failed to fetch events')
  return res.json()
}

export async function createGroupEvent(groupId: string, data: any): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/events`, {
    method: 'POST', body: JSON.stringify(data),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to create event') }
  return res.json()
}

export async function rsvpEvent(groupId: string, eventId: string, status: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/events/${eventId}/rsvp`, {
    method: 'POST', body: JSON.stringify({ status }),
  })
  if (!res.ok) throw new Error('Failed to RSVP')
  return res.json()
}

export async function getEventAttendees(groupId: string, eventId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/events/${eventId}/rsvp`)
  if (!res.ok) throw new Error('Failed to fetch attendees')
  return res.json()
}

export async function getJoinRequests(groupId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/join-requests`)
  if (!res.ok) throw new Error('Failed to fetch join requests')
  return res.json()
}

export async function handleJoinRequest(groupId: string, requestId: string, action: 'approve' | 'reject'): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/join-requests`, {
    method: 'PUT', body: JSON.stringify({ requestId, action }),
  })
  if (!res.ok) throw new Error('Failed to handle request')
  return res.json()
}

// Superadmin API
export async function getSuperadminData(section = 'overview', params?: any): Promise<any> {
  const sp = new URLSearchParams({ section })
  if (params?.search) sp.set('search', params.search)
  if (params?.limit) sp.set('limit', params.limit.toString())
  if (params?.skip) sp.set('skip', params.skip.toString())
  const res = await authFetch(`${API_BASE}/superadmin?${sp.toString()}`)
  if (!res.ok) throw new Error('Superadmin access denied')
  return res.json()
}

export async function superadminAction(action: string, targetId: string, data?: any): Promise<any> {
  const res = await authFetch(`${API_BASE}/superadmin`, {
    method: 'PUT', body: JSON.stringify({ action, targetId, data }),
  })
  if (!res.ok) throw new Error('Superadmin action failed')
  return res.json()
}

// Terms Acceptance API
export async function acceptTerms(): Promise<any> {
  const res = await authFetch(`${API_BASE}/auth/accept-terms`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to accept terms')
  return res.json()
}

// User Reviews API
export async function getUserReviews(userId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/users/${userId}/reviews`)
  if (!res.ok) throw new Error('Failed to fetch reviews')
  return res.json()
}

// Reports API
export async function reportUser(data: { reportedUserId: string; reportType: string; description?: string }): Promise<any> {
  const res = await authFetch(`${API_BASE}/reports`, { method: 'POST', body: JSON.stringify(data) })
  if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to report user') }
  return res.json()
}

// Blocks API
export async function blockUser(blockedId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/blocks`, { method: 'POST', body: JSON.stringify({ blockedId }) })
  if (!res.ok) throw new Error('Failed to block user')
  return res.json()
}

export async function unblockUser(blockedId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/blocks?blockedId=${blockedId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to unblock user')
  return res.json()
}

export async function getBlockedUsers(): Promise<any> {
  const res = await authFetch(`${API_BASE}/blocks`)
  if (!res.ok) throw new Error('Failed to fetch blocked users')
  return res.json()
}

// Community Event Management API
export async function editGroupEvent(groupId: string, eventId: string, data: any): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/events/${eventId}`, { method: 'PUT', body: JSON.stringify(data) })
  if (!res.ok) throw new Error('Failed to edit event')
  return res.json()
}

export async function deleteGroupEvent(groupId: string, eventId: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/events/${eventId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete event')
  return res.json()
}

export async function muteGroupMember(groupId: string, userId: string, durationMinutes: number): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/members/mute`, { method: 'POST', body: JSON.stringify({ userId, durationMinutes }) })
  if (!res.ok) throw new Error('Failed to mute member')
  return res.json()
}

export async function editGroupPost(groupId: string, postId: string, content: string): Promise<any> {
  const res = await authFetch(`${API_BASE}/communities/${groupId}/posts`, { method: 'PATCH', body: JSON.stringify({ postId, content }) })
  if (!res.ok) throw new Error('Failed to edit post')
  return res.json()
}

// Helper to extract skills from user response
export function getTeachSkills(user: any): string[] {
  return user.teachSkills?.map((s: any) => s.skill?.name || s.name) || []
}

export function getLearnSkills(user: any): string[] {
  return user.learnSkills?.map((s: any) => s.skill?.name || s.name) || []
}
