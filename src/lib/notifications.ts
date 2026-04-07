import { db } from '@/lib/db'

export async function createNotification(userId: string, type: string, title: string, body: string, link?: string) {
  return db.notification.create({
    data: { userId, type, title, body, link }
  })
}

export async function notifyMatch(userId: string, matchedUserName: string) {
  return createNotification(userId, 'match', 'New Match!', `You matched with ${matchedUserName}! Start a conversation.`, '/app/matches')
}

export async function notifySessionRequest(userId: string, fromName: string) {
  return createNotification(userId, 'session', 'New Session Request', `${fromName} wants to have a skill swap session with you.`, '/app/sessions')
}

export async function notifySessionAccepted(userId: string, byName: string) {
  return createNotification(userId, 'session', 'Session Accepted!', `${byName} accepted your session request.`, '/app/sessions')
}

export async function notifySessionCompleted(userId: string, sessionSkill: string) {
  return createNotification(userId, 'session', 'Session Completed', `Your ${sessionSkill} session is complete. Leave a review!`, '/app/sessions')
}

export async function notifyReviewReceived(userId: string, reviewerName: string, rating: number) {
  return createNotification(userId, 'review', 'New Review', `${reviewerName} gave you ${rating} stars!`, '/app/profile')
}

export async function notifyReport(adminUserId: string, reporterName: string) {
  return createNotification(adminUserId, 'admin', 'New Report', `${reporterName} submitted a report. Please review.`, '/app/admin')
}
