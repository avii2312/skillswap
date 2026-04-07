import { db } from '@/lib/db'

// FCM Server Key should be stored in environment variables
const FCM_SERVER_KEY = process.env.FCM_SERVER_KEY || ''

interface PushNotificationPayload {
  title: string
  body: string
  data?: Record<string, string>
  icon?: string
  badge?: string
}

interface UserDevice {
  userId: string
  fcmToken: string
  platform: 'ios' | 'android' | 'web'
}

/**
 * Send push notification via FCM HTTP v1 API
 */
export async function sendPushNotification(
  fcmToken: string,
  payload: PushNotificationPayload
): Promise<boolean> {
  if (!FCM_SERVER_KEY) {
    console.warn('FCM_SERVER_KEY not configured')
    return false
  }

  try {
    const message = {
      token: fcmToken,
      notification: {
        title: payload.title,
        body: payload.body,
        icon: payload.icon || '/assets/logo.svg',
        badge: payload.badge || '/assets/logo.svg',
      },
      data: payload.data || {},
      webpush: {
        fcm_options: {
          link: payload.data?.link || '/notifications',
        },
      },
    }

    const response = await fetch(
      'https://fcm.googleapis.com/v1/projects/skillswap-app/messages:send',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${FCM_SERVER_KEY}`,
        },
        body: JSON.stringify({ message }),
      }
    )

    if (!response.ok) {
      const errorData = await response.json()
      console.error('FCM send failed:', errorData)
      return false
    }

    return true
  } catch (error) {
    console.error('Error sending push notification:', error)
    return false
  }
}

/**
 * Send notification to multiple devices
 */
export async function sendNotificationToMultipleDevices(
  devices: UserDevice[],
  payload: PushNotificationPayload
): Promise<{ success: number; failed: number }> {
  let success = 0
  let failed = 0

  for (const device of devices) {
    const result = await sendPushNotification(device.fcmToken, payload)
    if (result) {
      success++
    } else {
      failed++
    }
  }

  return { success, failed }
}

/**
 * Get user's registered devices for push notifications
 */
export async function getUserDevices(userId: string): Promise<UserDevice[]> {
  try {
    const devices = await db.userDevice.findMany({
      where: { userId },
    })

    return devices.map((device) => ({
      userId: device.userId,
      fcmToken: device.fcmToken,
      platform: device.platform as 'ios' | 'android' | 'web',
    }))
  } catch (error) {
    console.error('Error fetching user devices:', error)
    return []
  }
}

/**
 * Send push notification to a user across all their devices
 */
export async function notifyUser(
  userId: string,
  payload: PushNotificationPayload
): Promise<{ success: number; failed: number }> {
  const devices = await getUserDevices(userId)

  if (devices.length === 0) {
    return { success: 0, failed: 0 }
  }

  return sendNotificationToMultipleDevices(devices, payload)
}

// Notification types
export type NotificationType =
  | 'NEW_MATCH'
  | 'NEW_MESSAGE'
  | 'SESSION_REMINDER'
  | 'SESSION_STATUS_UPDATE'
  | 'AURA_EARNED'

interface CreateNotificationParams {
  userId: string
  type: NotificationType
  title: string
  body: string
  data?: Record<string, string>
  link?: string
}

/**
 * Create an in-app notification record
 */
export async function createInAppNotification(
  params: CreateNotificationParams
) {
  try {
    const notification = await db.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        data: JSON.stringify(params.data || {}),
        link: params.link,
      },
    })

    // Also try to send push notification
    await notifyUser(params.userId, {
      title: params.title,
      body: params.body,
      data: params.data,
    })

    return notification
  } catch (error) {
    console.error('Error creating notification:', error)
    throw error
  }
}

// Convenience functions for common notifications

export async function notifyNewMatch(
  userId: string,
  matchId: string,
  matchUserName: string
) {
  const title = 'New Match!'
  const body = `You matched with ${matchUserName}. Start chatting now!`

  await createInAppNotification({
    userId,
    type: 'NEW_MATCH',
    title,
    body,
    data: { matchId },
    link: `/matches/${matchId}`,
  })
}

export async function notifyNewMessage(
  userId: string,
  conversationId: string,
  senderName: string,
  messagePreview: string
) {
  const title = `New message from ${senderName}`
  const body = messagePreview || 'You have a new message'

  await createInAppNotification({
    userId,
    type: 'NEW_MESSAGE',
    title,
    body,
    data: { conversationId },
    link: `/chat/${conversationId}`,
  })
}

export async function notifySessionReminder(
  userId: string,
  sessionId: string,
  sessionDate: Date,
  otherUserName: string
) {
  const title = 'Session Reminder'
  const body = `Your session with ${otherUserName} is coming up on ${sessionDate.toLocaleDateString()}`
  const hoursUntil = Math.round(
    (sessionDate.getTime() - Date.now()) / (1000 * 60 * 60)
  )

  await createInAppNotification({
    userId,
    type: 'SESSION_REMINDER',
    title,
    body,
    data: { sessionId, hoursUntil: hoursUntil.toString() },
    link: `/sessions/${sessionId}`,
  })
}

export async function notifySessionStatusUpdate(
  userId: string,
  sessionId: string,
  status: string,
  otherUserName: string
) {
  const statusMessages: Record<string, string> = {
    CONFIRMED: `${otherUserName} confirmed your session`,
    COMPLETED: `Your session with ${otherUserName} is complete`,
    CANCELLED: `Your session with ${otherUserName} was cancelled`,
  }

  const title = 'Session Update'
  const body = statusMessages[status] || `Session status updated to ${status}`

  await createInAppNotification({
    userId,
    type: 'SESSION_STATUS_UPDATE',
    title,
    body,
    data: { sessionId, status },
    link: `/sessions/${sessionId}`,
  })
}

export async function notifyAuraEarned(
  userId: string,
  auraAmount: number,
  reason: string
) {
  const title = 'Aura Earned!'
  const body = `You earned ${auraAmount} aura points for ${reason}`

  await createInAppNotification({
    userId,
    type: 'AURA_EARNED',
    title,
    body,
    data: { auraAmount: auraAmount.toString(), reason },
    link: '/profile',
  })
}
