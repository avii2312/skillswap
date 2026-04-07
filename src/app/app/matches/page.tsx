'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Heart, MessageCircle, Sparkles, MapPin, Crown, Star } from 'lucide-react'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

type TabFilter = 'all' | 'new' | 'featured'

export default function MatchesPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [matches, setMatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabFilter>('all')

  useEffect(() => {
    if (user) loadMatches()
  }, [user])

  const loadMatches = async () => {
    try {
      const data = await api.getMatches()
      setMatches(data)
    } catch (error) {
      console.error('Error loading matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleChat = async (matchUserId: string) => {
    try {
      await api.createConversation(matchUserId)
      router.push('/app/chat')
    } catch (error) {
      console.error('Error starting chat:', error)
    }
  }

  // Filter matches by tab
  const filteredMatches = matches.filter(match => {
    if (activeTab === 'featured') return (match.auraPoints || 0) >= 200
    if (activeTab === 'new') {
      const matchDate = new Date(match.matchedAt || match.createdAt)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      return matchDate > weekAgo
    }
    return true
  })

  const tabs = [
    { key: 'all' as TabFilter, label: 'All Matches', count: matches.length },
    { key: 'new' as TabFilter, label: 'New', count: matches.filter(m => {
      const d = new Date(m.matchedAt || m.createdAt)
      const w = new Date(); w.setDate(w.getDate() - 7)
      return d > w
    }).length },
    { key: 'featured' as TabFilter, label: 'Featured', count: matches.filter(m => (m.auraPoints || 0) >= 200).length },
  ]

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#C8A2FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Matches
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Your Matches</h1>
        </div>
        {/* Skeleton loaders */}
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#e0e0e0] p-6 animate-pulse flex gap-6">
              <div className="w-32 h-32 bg-gray-100 flex-shrink-0" />
              <div className="flex-1">
                <div className="h-5 bg-gray-100 w-1/3 mb-3" />
                <div className="h-3 bg-gray-100 w-1/2 mb-2" />
                <div className="h-3 bg-gray-100 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block bg-[#C8A2FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
          Matches
        </span>
        <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Your Matches</h1>
        <p className="font-body text-[#666] mt-1">People you&apos;ve connected with!</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 mb-8 border-b-[3px] border-[#1a1a2e] pb-4 overflow-x-auto">
        {tabs.map((tab, idx) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? `bg-[${idx === 0 ? '#00D4FF' : idx === 1 ? '#B8FF00' : '#FFE600'}] text-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] rotate-[-1deg]`
                : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
            }`}
            style={activeTab === tab.key ? {
              backgroundColor: idx === 0 ? '#00D4FF' : idx === 1 ? '#B8FF00' : '#FFE600',
              transform: 'rotate(-1deg)',
              boxShadow: '4px 4px 0px #1a1a2e',
            } : undefined}
          >
            {tab.key === 'featured' && <Crown className="w-3 h-3" />}
            {tab.label}
            {tab.count > 0 && (
              <span className={`px-1.5 py-0.5 text-[10px] font-black border-[1px] border-[#1a1a2e] ${
                activeTab === tab.key ? 'bg-white text-[#1a1a2e]' : 'bg-[#FF2E97] text-white'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
          <div className="relative inline-block mb-6">
            <div className="w-16 h-16 bg-[#C8A2FF] border-[3px] border-[#1a1a2e] flex items-center justify-center rotate-[-5deg]">
              <Users className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -top-2 -right-3 w-8 h-8 bg-[#FF2E97] border-[2px] border-[#1a1a2e] flex items-center justify-center rotate-[8deg]">
              <Heart className="w-4 h-4 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">
            {activeTab === 'all' ? 'No Matches Yet' : activeTab === 'new' ? 'No New Matches' : 'No Featured Matches'}
          </h2>
          <p className="font-body text-[#666] mb-6">
            {activeTab === 'all'
              ? 'Start exploring on Discover to find your first match!'
              : 'Check back later for new connections!'}
          </p>
          {activeTab === 'all' && (
            <button
              onClick={() => router.push('/app/discover')}
              className="px-6 py-3 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              Discover Swappers
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match: any, index: number) => {
            const matchKey = match.matchId ? `${match.matchId}-${match.id}` : `${index}`
            const isFeatured = (match.auraPoints || 0) >= 200
            const shadowColor = isFeatured ? '#FFE600' : index % 3 === 0 ? '#00D4FF' : index % 3 === 1 ? '#FF2E97' : '#B8FF00'

            return (
              <div
                key={matchKey}
                className="bg-card border-[3px] border-[#1a1a2e] p-5 flex flex-col md:flex-row gap-5 hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all"
                style={{
                  boxShadow: `6px 6px 0px ${shadowColor}`,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `8px 8px 0px ${shadowColor}` }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = `6px 6px 0px ${shadowColor}` }}
              >
                {/* Polaroid Avatar */}
                <div className="flex-shrink-0">
                  <div className={`bg-card border-[3px] border-[#1a1a2e] p-2 shadow-[2px_2px_0px_#1a1a2e] ${index % 2 === 0 ? 'rotate-[-2deg]' : 'rotate-[1.5deg]'}`}>
                    <div className="w-24 h-24 md:w-28 md:h-28 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] flex items-center justify-center overflow-hidden relative">
                      {match.avatar?.startsWith('http') ? (
                        <img src={match.avatar} alt={match.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl font-headline font-black text-white">
                          {match.name?.charAt(0) || '?'}
                        </span>
                      )}
                      {/* Featured crown overlay */}
                      {isFeatured && (
                        <div className="absolute top-1 right-1 w-6 h-6 bg-[#FFE600] border-[1px] border-[#1a1a2e] flex items-center justify-center rotate-[12deg]">
                          <Crown className="w-3 h-3 text-[#1a1a2e]" />
                        </div>
                      )}
                    </div>
                    <p className="font-headline font-bold text-[10px] text-center uppercase tracking-tight mt-1">{match.name?.split(' ')[0]}</p>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <h3 className="font-headline font-black text-xl uppercase tracking-tight">{match.name}</h3>
                      {isFeatured && (
                        <span className="badge-featured text-[9px]">
                          <Crown className="w-3 h-3 inline mr-0.5" /> Featured
                        </span>
                      )}
                    </div>

                    {/* Location & Aura */}
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      {match.city && (
                        <span className="font-label text-[10px] text-[#999] uppercase flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {match.city}
                        </span>
                      )}
                      {match.auraPoints !== undefined && (
                        <span className="font-label text-[10px] uppercase flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#FF2E97]" />
                          <span className="text-[#FF2E97] font-bold">{match.auraPoints} aura</span>
                        </span>
                      )}
                    </div>

                    {/* Match percentage */}
                    {match.matchPercentage !== undefined && (
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex items-center gap-1 bg-[#FFF0F5] px-2 py-1 border-[1px] border-[#FF2E97]">
                          <Heart className="w-3 h-3 text-[#FF2E97] fill-[#FF2E97]" />
                          <span className="font-label font-bold text-[10px] text-[#FF2E97]">{match.matchPercentage}% Match</span>
                        </div>
                      </div>
                    )}

                    {/* Skills */}
                    {match.teachSkills && match.teachSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {match.teachSkills.slice(0, 4).map((ts: any) => (
                          <span key={ts.id} className="px-2 py-0.5 bg-[#00D4FF] text-white font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                            {ts.skill?.name || ts.name}
                          </span>
                        ))}
                        {match.teachSkills.length > 4 && (
                          <span className="px-2 py-0.5 bg-gray-200 text-[#1a1a2e] font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                            +{match.teachSkills.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleChat(match.id)}
                      className="flex items-center justify-center gap-2 bg-[#FF2E97] text-white px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Chat Now
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
