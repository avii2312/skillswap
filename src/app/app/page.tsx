'use client'

import Link from 'next/link'
import {
  Compass, Users, Calendar, MessageCircle, Sparkles,
  ArrowRight, TrendingUp, Flame, Star, Zap
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

export default function HomePage() {
  const { user } = useAuth()

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-[#FF2E97] animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-3 h-3 bg-[#00D4FF] animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-3 h-3 bg-[#B8FF00] animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Welcome Header */}
      <div className="mb-8">
        <span className="inline-block bg-[#B8FF00] px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
          Dashboard v2.5
        </span>
        <h1 className="text-4xl md:text-5xl font-headline font-black tracking-tighter">
          Welcome back, <span className="text-[#FF2E97] italic">{user.name}!</span>
        </h1>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#FF2E97] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-[10px] uppercase tracking-widest text-[#999]">Total Aura</span>
            <Sparkles className="w-5 h-5 text-[#FF2E97]" />
          </div>
          <div className="text-4xl font-headline font-black tracking-tight">{user.auraPoints || 0}</div>
          <div className="flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3 text-[#B8FF00]" />
            <span className="font-label text-[10px] text-[#B8FF00] font-bold uppercase">+13% this week</span>
          </div>
        </div>

        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#00D4FF] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-[10px] uppercase tracking-widest text-[#999]">Sessions</span>
            <Calendar className="w-5 h-5 text-[#00D4FF]" />
          </div>
          <div className="text-4xl font-headline font-black tracking-tight">{user.sessionsCompleted || 0}</div>
          <div className="flex items-center gap-1 mt-1">
            <span className="font-label text-[10px] text-[#999] uppercase">4 pending</span>
          </div>
        </div>

        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#B8FF00] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-[10px] uppercase tracking-widest text-[#999]">Day Streak</span>
            <Flame className="w-5 h-5 text-[#FF6B6B]" />
          </div>
          <div className="text-4xl font-headline font-black tracking-tight">{user.dayStreak || 0}</div>
          <div className="flex items-center gap-1 mt-1">
            <span className="font-label text-[10px] text-[#FF2E97] font-bold uppercase">★ Personal Best!</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Discover Card */}
        <Link
          href="/app/discover"
          className="bg-[#FF2E97] text-white border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#1a1a2e] transition-all group"
        >
          <h3 className="font-headline font-black text-2xl uppercase tracking-tight mb-2">Discover</h3>
          <p className="text-white/80 font-body text-sm mb-4">Find new skills to swap in your city.</p>
          <span className="inline-block bg-white text-[#FF2E97] px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] group-hover:shadow-[2px_2px_0px_#1a1a2e] transition-all">
            Explore Now
          </span>
        </Link>

        {/* Matches Card */}
        <Link
          href="/app/matches"
          className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#1a1a2e] transition-all"
        >
          <h3 className="font-headline font-black text-2xl uppercase tracking-tight mb-2">Matches</h3>
          <p className="text-[#666] font-body text-sm mb-4">3 new skill matches waiting for you!</p>
          <div className="flex -space-x-2">
            {['bg-[#FF2E97]', 'bg-[#00D4FF]', 'bg-[#B8FF00]'].map((bg, i) => (
              <div key={i} className={`w-10 h-10 ${bg} border-[2px] border-[#1a1a2e] flex items-center justify-center text-xs font-black text-white`}>
                {['A', 'K', 'S'][i]}
              </div>
            ))}
          </div>
        </Link>

        {/* Activity Feed */}
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-5 row-span-2">
          {/* Polaroid decoration */}
          <div className="absolute -top-2 -right-2 w-16 h-16 bg-[#FFF8F0] border-[2px] border-[#1a1a2e] rotate-[8deg] opacity-30 pointer-events-none hidden md:block" />

          <h3 className="font-headline font-black text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#FFE600]" />
            Activity
          </h3>
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-2 h-2 bg-[#B8FF00] border-[1px] border-[#1a1a2e] mt-2 flex-shrink-0" />
              <div>
                <p className="font-label text-[10px] text-[#999] uppercase">2 hours ago</p>
                <p className="font-body text-sm">New message from Sarah K. about Guitar lessons</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-2 h-2 bg-[#FF2E97] border-[1px] border-[#1a1a2e] mt-2 flex-shrink-0" />
              <div>
                <p className="font-label text-[10px] text-[#999] uppercase">Yesterday</p>
                <p className="font-body text-sm">Earned "Polyglot" sticker for 5 language sessions!</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-2 h-2 bg-[#00D4FF] border-[1px] border-[#1a1a2e] mt-2 flex-shrink-0" />
              <div>
                <p className="font-label text-[10px] text-[#999] uppercase">2 days ago</p>
                <p className="font-body text-sm">Completed Advanced UI session with Mike T.</p>
              </div>
            </div>
            <div className="bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e] p-3 mt-2">
              <p className="font-body text-xs italic text-[#666]">"Jay is a natural teacher — highly recommended!"</p>
            </div>
          </div>
          <Link href="/app/sessions" className="block mt-4 bg-card border-[3px] border-[#1a1a2e] px-4 py-2 font-label font-bold text-xs uppercase tracking-wider text-center hover:bg-[#FFF0F5] transition-colors">
            View All History
          </Link>
        </div>

        {/* Daily Challenge */}
        <div className="md:col-span-2 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-headline font-black text-lg uppercase tracking-tight mb-2 flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FFE600]" />
                Daily Challenge
              </h3>
              <p className="font-body text-sm text-[#666] mb-4">
                Complete a 15-minute intro call with a new peer to earn a "Quick Learner" sticker.
              </p>
              {/* Progress bar */}
              <div className="mb-2">
                <div className="h-3 bg-[#FFF8F0] border-[2px] border-[#1a1a2e] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#00D4FF] to-[#FF2E97]" style={{ width: '65%' }} />
                </div>
              </div>
              <p className="font-label text-[10px] text-[#999] uppercase">65% Complete • 4 mins remaining</p>
            </div>
            {/* Progress circle */}
            <div className="ml-6 w-20 h-20 flex items-center justify-center">
              <svg viewBox="0 0 80 80" className="w-20 h-20">
                <circle cx="40" cy="40" r="35" fill="none" stroke="#eee" strokeWidth="6" />
                <circle cx="40" cy="40" r="35" fill="none" stroke="#FF2E97" strokeWidth="6" strokeDasharray={`${65 * 2.2} ${100 * 2.2}`} strokeLinecap="butt" transform="rotate(-90 40 40)" />
                <text x="40" y="44" textAnchor="middle" className="font-headline font-black text-lg" fill="#1a1a2e">65%</text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* My Expertise */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-headline font-black uppercase tracking-tight italic">My Expertise</h2>
          <Link href="/app/profile" className="flex items-center gap-1 text-[#FF2E97] font-label font-bold text-xs uppercase tracking-wider">
            Edit <ArrowRight size={14} />
          </Link>
        </div>

        <div className="space-y-4">
          {user.teachSkills && user.teachSkills.length > 0 ? (
            user.teachSkills.map((ts: any, idx: number) => (
              <div key={ts.id} className="flex items-center justify-between">
                <span className="font-headline font-bold uppercase tracking-tight">{ts.skill.name}</span>
                <div className="flex items-center gap-3">
                  <span className="font-label text-xs text-[#999] uppercase">Level {Math.min(idx + 3, 8)}</span>
                  <div className="w-32 h-2 bg-[#FFF8F0] border-[1px] border-[#1a1a2e] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.min((idx + 3) * 12, 90)}%`,
                        background: idx % 2 === 0 ? '#00D4FF' : '#FF2E97'
                      }}
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6">
              <p className="text-[#666] font-body mb-4">You haven't added any skills yet</p>
              <Link href="/app/profile" className="inline-flex items-center gap-2 bg-[#1a1a2e] text-white px-6 py-3 font-label font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Add Your Skills
              </Link>
            </div>
          )}
        </div>

        <button className="w-full mt-4 py-2 border-[2px] border-dashed border-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider text-[#999] hover:bg-[#FFF0F5] hover:text-[#1a1a2e] transition-colors">
          + Add New Skill
        </button>
      </div>

      {/* User card at bottom */}
      <div className="bg-[#00D4FF] border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] p-4 inline-flex items-center gap-3">
        <div className="w-10 h-10 bg-white border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-sm overflow-hidden">
          {user.avatar?.startsWith('http') ? (
            <img src={user.avatar} alt={user.name || ''} className="w-full h-full object-cover" />
          ) : (
            user.name?.charAt(0) || '?'
          )}
        </div>
        <div>
          <p className="font-headline font-bold text-sm uppercase tracking-tight text-white">{user.name}</p>
          <p className="font-label text-[10px] text-white/70 uppercase">Pro Swapper</p>
        </div>
      </div>
    </div>
  )
}
