'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { acceptTerms } from '@/lib/api'
import { FileText, Shield, CheckCircle, Loader2 } from 'lucide-react'

export default function TermsPage() {
  const router = useRouter()
  const { user, updateUser } = useAuth()
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAccept = async () => {
    if (!agreed) return
    setLoading(true)
    setError('')
    try {
      const result = await acceptTerms()
      if (user) {
        updateUser({ ...user, acceptedTermsAt: result.acceptedTermsAt })
      }
      router.push('/app')
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center p-4">
      {/* Grid Paper Background */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: 'linear-gradient(#ff6eaa0a 1px, transparent 1px), linear-gradient(90deg, #ff6eaa0a 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }}
      />

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-block bg-[#1a1a2e] text-white px-5 py-2 font-black text-3xl uppercase tracking-tighter mb-3">
            Seekho
          </div>
          <p className="text-[#1a1a2e] font-bold text-lg">before we get started...</p>
        </div>

        {/* Terms Card */}
        <div className="border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] bg-white rounded-2xl overflow-hidden mb-4">
          {/* Section Header - Terms */}
          <div className="bg-[#FF2E97] px-6 py-3 flex items-center gap-3 border-b-[3px] border-[#1a1a2e]">
            <FileText size={20} className="text-white" />
            <h2 className="text-white font-black text-lg uppercase tracking-wide">Terms of Service</h2>
          </div>
          <div className="p-6 max-h-60 overflow-y-auto text-sm text-[#333] leading-relaxed space-y-4">
            <p className="font-bold text-[#1a1a2e]">Last updated: March 2026</p>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">1. Account Responsibility</h3>
              <p>You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. You must be at least 16 years old to use Seekho. You agree to provide accurate and complete information when creating your account and to keep it updated.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">2. Acceptable Use</h3>
              <p>You agree to use Seekho only for lawful purposes. You will not harass, abuse, or harm other users. You will not post offensive, misleading, or inappropriate content. You will not use the platform for commercial solicitation, spam, or any activity unrelated to peer-to-peer skill sharing.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">3. Skill Sharing Guidelines</h3>
              <p>Seekho is a peer-to-peer skill exchange platform. All skill sessions are conducted at your own discretion. Seekho does not verify the qualifications or expertise of any user. You acknowledge that interactions are between peers and Seekho is not responsible for the quality of any instruction or session.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">4. Intellectual Property</h3>
              <p>Content you create and share on Seekho remains your intellectual property. By posting content, you grant Seekho a non-exclusive, worldwide license to display and distribute that content within the platform. You must not share copyrighted material belonging to others without permission.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">5. Limitation of Liability</h3>
              <p>Seekho is provided &quot;as is&quot; without warranties of any kind. We are not liable for any damages arising from your use of the platform, including but not limited to direct, indirect, incidental, or consequential damages. Your use of the platform is at your sole risk.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">6. Termination</h3>
              <p>We reserve the right to suspend or terminate your account at any time for violations of these terms, suspicious activity, or any reason at our discretion. You may delete your account at any time by contacting support. Upon termination, your data will be handled in accordance with our Privacy Policy.</p>
            </div>
          </div>
        </div>

        {/* Privacy Policy Card */}
        <div className="border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] bg-white rounded-2xl overflow-hidden mb-6">
          {/* Section Header - Privacy */}
          <div className="bg-[#00D4FF] px-6 py-3 flex items-center gap-3 border-b-[3px] border-[#1a1a2e]">
            <Shield size={20} className="text-white" />
            <h2 className="text-white font-black text-lg uppercase tracking-wide">Privacy Policy</h2>
          </div>
          <div className="p-6 max-h-60 overflow-y-auto text-sm text-[#333] leading-relaxed space-y-4">
            <p className="font-bold text-[#1a1a2e]">Last updated: March 2026</p>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">1. Data We Collect</h3>
              <p>We collect information you provide directly: name, email address, profile details, skills, and bio. We also collect usage data such as session history, messages, interactions, and location data (if you enable location-based discovery). Device information and log data may be collected automatically.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">2. How We Use Your Data</h3>
              <p>Your data is used to provide and improve the Seekho platform: matching you with skill partners, enabling communication, tracking aura points and session history, sending notifications, and personalizing your experience. We may use anonymized data for analytics and platform improvements.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">3. Data Sharing</h3>
              <p>We do not sell your personal data to third parties. Your profile information is visible to other Seekho users as part of the skill matching experience. We may share data with service providers who assist in operating the platform (hosting, analytics) under strict confidentiality agreements.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">4. Cookies & Storage</h3>
              <p>Seekho uses cookies and local storage to maintain your session, remember preferences, and provide a seamless experience. Authentication tokens are stored securely. You can manage cookie preferences through your browser settings.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">5. Your Rights</h3>
              <p>You have the right to access, correct, or delete your personal data at any time. You can export your data or request account deletion by contacting support. You may opt out of non-essential communications. We will respond to data requests within 30 days.</p>
            </div>

            <div>
              <h3 className="font-black text-[#1a1a2e] uppercase text-xs tracking-wider mb-1">6. Contact</h3>
              <p>For any privacy concerns or data requests, please contact us at privacy@seekho.app. We take your privacy seriously and will address any inquiries promptly.</p>
            </div>
          </div>
        </div>

        {/* Agreement Section */}
        <div className="border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] bg-white rounded-2xl p-6">
          <label className="flex items-start gap-3 cursor-pointer group mb-4">
            <div className="relative mt-0.5">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="sr-only"
              />
              <div className={`w-6 h-6 border-[3px] border-[#1a1a2e] rounded transition-all ${
                agreed ? 'bg-[#B8FF00]' : 'bg-white group-hover:bg-[#FFF0F5]'
              }`}>
                {agreed && <CheckCircle size={16} className="text-[#1a1a2e] absolute top-0 left-0" />}
              </div>
            </div>
            <span className="text-[#1a1a2e] font-bold text-sm leading-snug">
              I have read and agree to the <span className="text-[#FF2E97]">Terms of Service</span> and <span className="text-[#00D4FF]">Privacy Policy</span>
            </span>
          </label>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border-2 border-red-300 rounded-lg text-red-600 text-sm font-bold">
              {error}
            </div>
          )}

          <button
            onClick={handleAccept}
            disabled={!agreed || loading}
            className={`w-full py-3 px-6 font-black text-sm uppercase tracking-wider rounded-xl border-[3px] border-[#1a1a2e] transition-all ${
              agreed && !loading
                ? 'bg-[#FF2E97] text-white shadow-[4px_4px_0px_#1a1a2e] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#1a1a2e] active:translate-y-[4px] active:shadow-none'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                accepting...
              </span>
            ) : (
              'Accept & Continue'
            )}
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-[#999] mt-4 font-bold uppercase tracking-wider">
          you can review these policies anytime in settings
        </p>
      </div>
    </div>
  )
}
