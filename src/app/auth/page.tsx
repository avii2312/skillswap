'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Mail, Lock, User, Eye, EyeOff, RefreshCcw, Star, ChevronRight, Heart, BookOpen } from 'lucide-react'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

export default function AuthPage() {
  const router = useRouter()
  const { login: authLogin, user: currentUser } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)

  // Skill selection state
  const [skills, setSkills] = useState<api.Skill[]>([])
  const [selectedTeachSkills, setSelectedTeachSkills] = useState<string[]>([])
  const [selectedLearnSkills, setSelectedLearnSkills] = useState<string[]>([])
  const [currentStep, setCurrentStep] = useState(1)

  // Redirect if already logged in
  useEffect(() => {
    if (currentUser) router.push('/app')
  }, [currentUser, router])

  useEffect(() => {
    loadSkills()
  }, [])

  const loadSkills = async () => {
    try {
      const skillsData = await api.getSkills()
      setSkills(skillsData)
    } catch (error) {
      console.error('Error loading skills:', error)
      setSkills([
        { id: '1', name: 'Python', category: 'Programming' },
        { id: '2', name: 'JavaScript', category: 'Programming' },
        { id: '3', name: 'React', category: 'Programming' },
        { id: '4', name: 'Spanish', category: 'Language' },
        { id: '5', name: 'French', category: 'Language' },
        { id: '6', name: 'Guitar', category: 'Music' },
        { id: '7', name: 'Piano', category: 'Music' },
        { id: '8', name: 'UI Design', category: 'Design' },
        { id: '9', name: 'Digital Marketing', category: 'Business' },
        { id: '10', name: 'Photography', category: 'Art' }
      ])
    }
  }

  const showNotification = (message: string) => {
    setToastMessage(message)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const toggleTeachSkill = (skillName: string) => {
    setSelectedTeachSkills(prev =>
      prev.includes(skillName)
        ? prev.filter(s => s !== skillName)
        : [...prev, skillName]
    )
  }

  const toggleLearnSkill = (skillName: string) => {
    setSelectedLearnSkills(prev =>
      prev.includes(skillName)
        ? prev.filter(s => s !== skillName)
        : [...prev, skillName]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (isLogin) {
      try {
        const data = await api.login(formData.email, formData.password)
        authLogin(data.accessToken, data.user)
        showNotification("Welcome back! Logging you in...")
        router.push('/app')
      } catch (error: any) {
        showNotification(error.message || "Login failed")
      }
    } else {
      if (formData.password !== formData.confirmPassword) {
        showNotification("Passwords don't match!")
        setLoading(false)
        return
      }
      if (currentStep === 1) {
        if (!formData.name.trim()) {
          showNotification("Name is required")
          setLoading(false)
          return
        }
        if (!formData.email.trim()) {
          showNotification("Email is required")
          setLoading(false)
          return
        }
        setCurrentStep(2)
        setLoading(false)
        return
      }
      try {
        const data = await api.register({
          email: formData.email,
          password: formData.password,
          name: formData.name,
        })
        authLogin(data.accessToken, data.user)
        showNotification("Account created! Welcome to Seekho!")
        router.push('/app')
      } catch (error: any) {
        showNotification(error.message || "Registration failed")
      }
    }
    setLoading(false)
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.forgotPassword(resetEmail)
      setResetSent(true)
      showNotification('Reset link sent! Check ur email bestie')
    } catch (error: any) {
      showNotification(error.message || 'Failed to send reset link')
    }
    setLoading(false)
  }

  const toggleAuthMode = () => {
    setIsLogin(!isLogin)
    setFormData({ name: '', email: '', password: '', confirmPassword: '' })
    setSelectedTeachSkills([])
    setSelectedLearnSkills([])
    setCurrentStep(1)
  }

  const handleCompleteRegistration = async () => {
    setLoading(true)
    try {
      const data = await api.register({
        email: formData.email,
        password: formData.password,
        name: formData.name,
      })
      authLogin(data.accessToken, data.user)

      try {
        await api.updateUserSkills({
          teachSkills: selectedTeachSkills.map(name => {
            const skill = skills.find(s => s.name === name)
            return { name, category: skill?.category, level: 'Intermediate' }
          }),
          learnSkills: selectedLearnSkills.map(name => {
            const skill = skills.find(s => s.name === name)
            return { name, category: skill?.category, level: 'Beginner' }
          })
        })
      } catch (skillError) {
        console.error('Error saving skills:', skillError)
      }

      showNotification("Account created! Welcome to Seekho!")
      router.push('/app')
    } catch (error: any) {
      showNotification(error.message || "Registration failed")
    }
    setLoading(false)
  }

  const skillCategories = [...new Set(skills.map(s => s.category))]

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex font-body">
      {/* Grid Paper Background */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: 'linear-gradient(#ff6eaa12 1px, transparent 1px), linear-gradient(90deg, #ff6eaa12 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }}
      />

      {/* Toast */}
      {showToast && (
        <div className="fixed top-6 right-6 z-50 bg-white border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] px-6 py-4 flex items-center gap-3 animate-fade-in-up">
          <span className="text-[#B8FF00] text-xl">✓</span>
          <span className="font-bold font-headline">{toastMessage}</span>
        </div>
      )}

      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#FFF8F0] p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative shapes */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#FF2E97] rounded-full -translate-y-1/3 translate-x-1/3 opacity-80" />
        <div className="absolute bottom-20 left-0 w-48 h-48 bg-[#B8FF00] rounded-full -translate-x-1/4 opacity-60" />
        <div className="absolute top-1/3 left-1/4 w-32 h-32 bg-[#00D4FF] opacity-20 blur-2xl" style={{ borderRadius: '43% 57% 70% 30% / 30% 45% 55% 70%' }} />

        <div className="relative z-10">
          <div className="mb-12">
            <span className="font-headline font-black text-4xl uppercase tracking-tighter bg-[#1a1a2e] text-white px-4 py-2 inline-block">Seekho</span>
          </div>

          {/* How It Works card */}
          <div className="bg-white border-[3px] border-[#1a1a2e] shadow-[8px_8px_0px_#FF2E97] p-8 max-w-md relative">
            {/* Washi tape */}
            <div className="absolute -top-3 left-8 w-24 h-6 opacity-70 rotate-[-5deg]" style={{
              background: 'repeating-linear-gradient(45deg, #FF2E97, #FF2E97 4px, #FF6BB5 4px, #FF6BB5 8px)'
            }} />
            <h3 className="font-headline font-black text-xl uppercase tracking-tight mb-5 text-[#1a1a2e]">How Seekho Works</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-[#B8FF00] border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-sm flex-shrink-0">1</div>
                <div>
                  <p className="font-headline font-bold text-sm uppercase text-[#FF2E97]">Create Your Profile</p>
                  <p className="font-body text-xs text-[#666]">List skills you can teach &amp; what you want to learn</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-[#00D4FF] border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-sm text-white flex-shrink-0">2</div>
                <div>
                  <p className="font-headline font-bold text-sm uppercase text-[#FF2E97]">Get Matched</p>
                  <p className="font-body text-xs text-[#666]">Our AI finds the perfect skill-swap partners near you</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-[#C8A2FF] border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-sm text-white flex-shrink-0">3</div>
                <div>
                  <p className="font-headline font-bold text-sm uppercase text-[#FF2E97]">Swap &amp; Learn</p>
                  <p className="font-body text-xs text-[#666]">Book live sessions, teach each other, earn Aura points</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-[#FFE600] border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-sm flex-shrink-0">4</div>
                <div>
                  <p className="font-headline font-bold text-sm uppercase text-[#FF2E97]">Level Up</p>
                  <p className="font-body text-xs text-[#666]">Earn rewards, unlock badges, grow your reputation</p>
                </div>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t-[2px] border-dashed border-[#1a1a2e]/20">
              <p className="font-label text-[10px] uppercase tracking-widest text-[#999]">No money needed — just your skills &amp; curiosity</p>
            </div>
          </div>

          <div className="mt-8">
            <span className="bg-[#B8FF00] px-4 py-2 font-label font-bold text-xs uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] rotate-[-2deg] inline-block">
              Skill Swap Revolution
            </span>
          </div>
        </div>

        <div className="relative z-10">
          <button
            onClick={() => router.push('/')}
            className="text-[#1a1a2e] font-headline font-bold flex items-center gap-2 hover:gap-3 transition-all uppercase tracking-wider text-sm"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            Back to Home
          </button>
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <span className="font-headline font-black text-3xl uppercase tracking-tighter bg-[#1a1a2e] text-white px-3 py-1">Seekho</span>
          </div>

          {/* Decorative sticker */}
          <div className="absolute top-8 right-8 opacity-30 rotate-12 hidden lg:block">
            <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
              <rect x="5" y="5" width="50" height="50" rx="4" stroke="#1a1a2e" strokeWidth="3" />
              <path d="M30 15L33 25H43L35 31L38 41L30 35L22 41L25 31L17 25H27L30 15Z" fill="#C8A2FF" />
            </svg>
          </div>

          <div className="bg-white border-[3px] border-[#1a1a2e] shadow-[8px_8px_0px_#1a1a2e] p-8">
            {/* Header */}
            {isLogin ? (
              <>
                <p className="font-label text-xs uppercase tracking-widest text-[#999] mb-1">—— Member Access</p>
                <h2 className="text-3xl font-headline font-black tracking-tight mb-1">
                  Welcome Back.
                </h2>
                <p className="text-[#666] font-body text-sm mb-8">
                  Pick up where you left your last swap.
                </p>
              </>
            ) : (
              <>
                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className={`w-8 h-8 flex items-center justify-center font-headline font-bold text-sm border-[2px] ${
                    currentStep >= 1 ? 'bg-[#FF2E97] text-white border-[#FF2E97]' : 'bg-white text-[#666] border-[#1a1a2e]'
                  }`}>
                    1
                  </div>
                  <div className="w-12 h-[3px] bg-[#1a1a2e]" />
                  <div className={`w-8 h-8 flex items-center justify-center font-headline font-bold text-sm border-[2px] ${
                    currentStep >= 2 ? 'bg-[#00D4FF] text-white border-[#00D4FF]' : 'bg-white text-[#666] border-[#1a1a2e]'
                  }`}>
                    2
                  </div>
                </div>

                <h2 className="text-3xl font-headline font-black tracking-tight mb-1 text-center">
                  {currentStep === 1 ? 'Create Account' : 'Select Your Skills'}
                </h2>
                <p className="text-[#666] font-body text-sm mb-8 text-center">
                  {currentStep === 1
                    ? 'Start swapping skills today'
                    : 'Tell us what you can teach and want to learn'}
                </p>
              </>
            )}

            {/* Social Login (Login only) */}
            {isLogin && (
              <div className="space-y-3 mb-6">
                <button className="w-full py-3 bg-white border-[3px] border-[#1a1a2e] font-headline font-bold text-sm uppercase tracking-wider hover:bg-[#FFF8F0] transition-colors flex items-center justify-center gap-3">
                  <span className="font-black">Google</span> Continue with Google
                </button>
                <button className="w-full py-3 bg-[#1a1a2e] text-white border-[3px] border-[#1a1a2e] font-headline font-bold text-sm uppercase tracking-wider hover:bg-[#333] transition-colors flex items-center justify-center gap-3">
                  Continue with GitHub
                </button>
              </div>
            )}

            {isLogin && (
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 h-px bg-[#1a1a2e]/20" />
                <span className="font-label text-xs uppercase tracking-wider text-[#999]">Or login with email</span>
                <div className="flex-1 h-px bg-[#1a1a2e]/20" />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <>
                  {!isLogin && (
                    <div>
                      <label className="absolute -mt-3 ml-3 bg-[#B8FF00] px-2 py-0.5 font-label text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e] z-10 relative inline-block">
                        Full Name
                      </label>
                      <div className="relative -mt-2">
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          placeholder="Enter your name"
                          required={!isLogin}
                          className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="absolute -mt-3 ml-3 bg-[#00D4FF] text-white px-2 py-0.5 font-label text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e] z-10 relative inline-block">
                      Your Email
                    </label>
                    <div className="relative -mt-2">
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="hello@example.com"
                        required
                        className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="absolute -mt-3 ml-3 bg-[#C8A2FF] text-white px-2 py-0.5 font-label text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e] z-10 relative inline-block">
                      {isLogin ? 'Security' : 'Password'}
                    </label>
                    <div className="relative -mt-2">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="••••••••"
                        required
                        className="w-full px-4 pr-12 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#666] hover:text-[#1a1a2e]"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {!isLogin && (
                    <div>
                      <label className="absolute -mt-3 ml-3 bg-[#FFE600] px-2 py-0.5 font-label text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e] z-10 relative inline-block">
                        Confirm Password
                      </label>
                      <div className="relative -mt-2">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="••••••••"
                          required={!isLogin}
                          className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {isLogin && !forgotMode && (
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="w-4 h-4 accent-[#FF2E97]" />
                        <span className="font-label text-xs uppercase">Keep me signed in</span>
                      </label>
                      <button type="button" onClick={() => setForgotMode(true)} className="font-label text-xs text-[#FF2E97] font-bold uppercase hover:underline">
                        Forgot?
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Step 2: Skills Selection */}
              {currentStep === 2 && !isLogin && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline font-bold text-base mb-3 flex items-center gap-2 text-[#FF2E97] uppercase tracking-tight">
                      <BookOpen className="w-5 h-5" />
                      I Can Teach
                    </h3>
                    <div className="space-y-2">
                      {skillCategories.map(category => (
                        <div key={category}>
                          <p className="font-label text-[10px] text-[#999] uppercase tracking-wider mb-2">{category}</p>
                          <div className="flex flex-wrap gap-2">
                            {skills.filter(s => s.category === category).map(skill => (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleTeachSkill(skill.name)}
                                className={`px-3 py-1.5 text-sm font-label font-bold uppercase border-[2px] border-[#1a1a2e] transition-all ${
                                  selectedTeachSkills.includes(skill.name)
                                    ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
                                    : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
                                }`}
                              >
                                {skill.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-headline font-bold text-base mb-3 flex items-center gap-2 text-[#00D4FF] uppercase tracking-tight">
                      <Heart className="w-5 h-5" />
                      I Want to Learn
                    </h3>
                    <div className="space-y-2">
                      {skillCategories.map(category => (
                        <div key={category}>
                          <p className="font-label text-[10px] text-[#999] uppercase tracking-wider mb-2">{category}</p>
                          <div className="flex flex-wrap gap-2">
                            {skills.filter(s => s.category === category).map(skill => (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleLearnSkill(skill.name)}
                                className={`px-3 py-1.5 text-sm font-label font-bold uppercase border-[2px] border-[#1a1a2e] transition-all ${
                                  selectedLearnSkills.includes(skill.name)
                                    ? 'bg-[#00D4FF] text-white shadow-[2px_2px_0px_#1a1a2e]'
                                    : 'bg-white text-[#1a1a2e] hover:bg-[#E0F7FF]'
                                }`}
                              >
                                {skill.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#FFF8F0] p-4 border-[2px] border-[#1a1a2e]">
                    <p className="font-label text-xs font-bold uppercase mb-1">Selected:</p>
                    <p className="text-xs text-[#666] font-body">
                      Teaching: {selectedTeachSkills.length > 0 ? selectedTeachSkills.join(', ') : 'None'}
                    </p>
                    <p className="text-xs text-[#666] font-body">
                      Learning: {selectedLearnSkills.length > 0 ? selectedLearnSkills.join(', ') : 'None'}
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FF2E97] text-white py-4 font-headline font-black text-base uppercase tracking-wider border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#1a1a2e] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#1a1a2e] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <RefreshCcw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {isLogin
                      ? 'Enter the Studio'
                      : currentStep === 1
                      ? 'Continue to Skills'
                      : 'Complete Registration'}
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              {currentStep === 2 && (
                <button
                  type="button"
                  onClick={handleCompleteRegistration}
                  disabled={loading}
                  className="w-full bg-white text-[#1a1a2e] py-3 font-headline font-bold uppercase tracking-wider border-[3px] border-[#1a1a2e] hover:bg-[#FFF0F5] transition-all"
                >
                  Skip for Now
                </button>
              )}
            </form>

            {/* Forgot Password Form */}
            {forgotMode && (
              <div className="mt-6 bg-[#FFF0F5] border-[3px] border-[#FF2E97] border-dashed p-5">
                {resetSent ? (
                  <div className="text-center">
                    <span className="text-3xl mb-2 block">📬</span>
                    <h3 className="font-headline font-black text-lg uppercase tracking-tight text-[#FF2E97] mb-2">Check Ur Email!</h3>
                    <p className="font-body text-sm text-[#666] mb-4">we sent a reset link if that email exists in our system</p>
                    <button
                      onClick={() => { setForgotMode(false); setResetSent(false); setResetEmail('') }}
                      className="font-label font-bold text-xs uppercase tracking-wider text-[#1a1a2e] hover:underline"
                    >
                      Back to Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword}>
                    <h3 className="font-headline font-black text-lg uppercase tracking-tight text-[#FF2E97] mb-2">Forgot ur password?</h3>
                    <p className="font-body text-sm text-[#666] mb-4">no worries, enter ur email and we&apos;ll send a reset link</p>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="hello@example.com"
                      required
                      className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white mb-3"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-[#FF2E97] text-white py-3 font-headline font-black text-sm uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50"
                      >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setForgotMode(false); setResetEmail('') }}
                        className="px-4 py-3 bg-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] hover:bg-[#FFF8F0] transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="mt-6 text-center">
              <p className="text-[#666] font-body text-sm">
                {isLogin ? "New to Seekho?" : 'Already have an account?'}
                <button
                  onClick={toggleAuthMode}
                  className="ml-1 font-headline font-bold text-[#1a1a2e] hover:underline underline-offset-4 decoration-[#FF2E97] decoration-[3px]"
                >
                  {isLogin ? 'Create your sticker profile' : 'Sign In'}
                </button>
              </p>
            </div>
          </div>

          {/* Mobile Back to Home */}
          <div className="lg:hidden mt-6 text-center">
            <button
              onClick={() => router.push('/')}
              className="text-[#666] font-label font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <ChevronRight className="w-4 h-4 rotate-180" />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
