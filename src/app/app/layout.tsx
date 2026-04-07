'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Sparkles, Compass, Users, MessageCircle, Calendar,
  LogOut, Bell, Menu, X, Home, Moon, Sun, Globe, Shield
} from 'lucide-react'
import { useState, useCallback } from 'react'
import { useAuth } from '@/lib/auth-context'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, loading, logout } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth')
    }
  }, [loading, user, router])

  // Redirect to terms acceptance if terms not accepted
  useEffect(() => {
    if (!loading && user && !user.acceptedTermsAt && pathname !== '/app/terms') {
      router.push('/app/terms')
    }
  }, [loading, user, pathname, router])

  const handleLogout = async () => {
    await logout()
    router.push('/auth')
  }

  const navItems = [
    { href: '/app', icon: Home, label: 'Home' },
    { href: '/app/discover', icon: Compass, label: 'Discover' },
    { href: '/app/community', icon: Globe, label: 'Community' },
    { href: '/app/matches', icon: Users, label: 'Matches' },
    { href: '/app/sessions', icon: Calendar, label: 'Sessions' },
    { href: '/app/chat', icon: MessageCircle, label: 'Chat' },
    { href: '/app/profile', icon: Sparkles, label: 'Profile' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block bg-[#1a1a2e] text-white px-4 py-2 font-headline font-black text-2xl uppercase tracking-tighter mb-4">Seekho</div>
          <div className="flex items-center justify-center gap-1 mt-4">
            <div className="w-3 h-3 bg-[#FF2E97] animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-3 h-3 bg-[#00D4FF] animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-3 h-3 bg-[#B8FF00] animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background font-body">
      {/* Grid Paper Background */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: 'linear-gradient(#ff6eaa0a 1px, transparent 1px), linear-gradient(90deg, #ff6eaa0a 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }}
      />

      {/* Top Navigation */}
      <nav className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b-[3px] border-[#1a1a2e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <Link href="/app" className="flex items-center gap-2">
              <span className="font-headline font-black text-xl uppercase tracking-tighter">Seekho</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 font-label font-bold text-xs uppercase tracking-wider transition-all ${
                      isActive
                        ? 'bg-[#FF2E97] text-white border-b-[3px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e]'
                        : 'text-[#1a1a2e] hover:bg-[#FFF0F5]'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>

            {/* User Menu */}
            <div className="hidden md:flex items-center gap-3">
              {user?.isSuperadmin && (
                <Link
                  href="/app/admin"
                  className={`p-2 hover:bg-[#FFF0F5] transition-colors ${pathname === '/app/admin' ? 'bg-[#FF2E97]/10' : ''}`}
                  title="Superadmin"
                >
                  <Shield size={18} className="text-[#FF2E97]" />
                </Link>
              )}
              <Link href="/app/notifications" className="p-2 relative hover:bg-[#FFF0F5] transition-colors">
                <Bell size={18} className="text-[#1a1a2e]" />
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#FF2E97] border-[2px] border-white"></span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 bg-[#1a1a2e] text-white font-label font-bold text-xs uppercase tracking-wider hover:bg-[#333] transition-all"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 bg-[#1a1a2e]"
            >
              {isMenuOpen ? (
                <X size={20} className="text-white" />
              ) : (
                <Menu size={20} className="text-white" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden bg-card border-t-[3px] border-[#1a1a2e] p-4">
            <div className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 font-label font-bold text-sm uppercase tracking-wider transition-all ${
                      isActive
                        ? 'bg-[#FF2E97] text-white'
                        : 'text-[#1a1a2e] hover:bg-[#FFF0F5]'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-3 font-label font-bold text-sm uppercase tracking-wider bg-[#1a1a2e] text-white"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {children}
      </main>

      {/* Footer bar */}
      <footer className="border-t-[3px] border-[#1a1a2e] bg-card py-3 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <a 
            href="https://visanet.in/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <span className="font-label text-sm font-bold uppercase text-[#1a1a2e]">Developed by</span>
            <img 
              src="/seekhofooter.png" 
              alt="Visanet" 
              className="h-8 w-auto"
            />
          </a>
          <div className="flex items-center gap-4">
            <span className="font-label text-xs text-[#999] uppercase tracking-wider">Privacy</span>
            <span className="font-label text-xs text-[#999] uppercase tracking-wider">Terms</span>
            <span className="font-label text-xs uppercase tracking-wider">
              Skills Swapped Today: <span className="text-[#FF2E97] font-bold">1,240</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
