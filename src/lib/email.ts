// Email notification stubs using nodemailer (or console.log for now)
// In production, replace with actual SMTP config

interface EmailOptions {
  to: string
  subject: string
  html: string
}

const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@seekho.app'

// For now, just log emails to console
async function sendEmail(options: EmailOptions): Promise<boolean> {
  console.log(`[EMAIL STUB] From: ${EMAIL_FROM}, To: ${options.to}, Subject: ${options.subject}`)
  console.log(`[EMAIL STUB] Body: ${options.html.substring(0, 200)}...`)
  return true
}

// Template helpers
export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
  const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`
  return sendEmail({
    to: email,
    subject: 'Reset your Seekho password',
    html: `<h1>Reset Your Password</h1><p>Click <a href="${resetLink}">here</a> to reset your password. This link expires in 1 hour.</p>`
  })
}

export async function sendSessionReminderEmail(email: string, sessionDate: Date, partnerName: string): Promise<boolean> {
  return sendEmail({
    to: email,
    subject: `Reminder: Session with ${partnerName} coming up!`,
    html: `<h1>Session Reminder</h1><p>Your session with ${partnerName} is on ${sessionDate.toLocaleDateString()}. Don't forget!</p>`
  })
}

export async function sendMatchNotificationEmail(email: string, matchName: string): Promise<boolean> {
  return sendEmail({
    to: email,
    subject: `You matched with ${matchName} on Seekho!`,
    html: `<h1>New Match!</h1><p>You and ${matchName} matched! Start chatting now.</p>`
  })
}

export async function sendWelcomeEmail(email: string, name: string): Promise<boolean> {
  return sendEmail({
    to: email,
    subject: 'Welcome to Seekho!',
    html: `<h1>Welcome, ${name}!</h1><p>You're now part of the Seekho community. Start discovering skills to swap!</p>`
  })
}
