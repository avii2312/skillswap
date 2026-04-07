'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users, Plus, Search, Globe, Lock, Crown,
  MessageCircle, Calendar, ChevronRight, Sparkles, Filter
} from 'lucide-react'
import { getCommunities, joinCommunity, leaveCommunity } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

const CATEGORY_EMOJIS: Record<string, string> = {
  coding: '💻', design: '🎨', music: '🎵', languages: '🌍',
  photography: '📸', fitness: '💪', cooking: '🍳', art: '🖌️',
  business: '💼', science: '🔬', gaming: '🎮', general: '✨',
}

const CATEGORY_COLORS: Record<string, string> = {
  coding: '#FF2E97', design: '#B8FF00', music: '#00D4FF', languages: '#FFE600',
  photography: '#C8A2FF', fitness: '#FF2E97', cooking: '#FFE600', art: '#B8FF00',
  business: '#00D4FF', science: '#C8A2FF', gaming: '#FF2E97', general: '#00D4FF',
}

export default function CommunityPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [groups, setGroups] = useState<any[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'explore' | 'my'>('explore')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [joiningId, setJoiningId] = useState<string | null>(null)

  const fetchGroups = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getCommunities({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
        my: activeTab === 'my',
      })
      setGroups(data.groups)
      if (data.categories) setCategories(data.categories)
    } catch (err) {
      console.error('Failed to load communities:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedCategory, searchQuery, activeTab])

  useEffect(() => { fetchGroups() }, [fetchGroups])

  const handleJoin = async (groupId: string) => {
    try {
      setJoiningId(groupId)
      await joinCommunity(groupId)
      fetchGroups()
    } catch (err: any) {
      alert(err.message)
    } finally {
      setJoiningId(null)
    }
  }

  const handleLeave = async (groupId: string) => {
    if (!confirm('Leave this group?')) return
    try {
      await leaveCommunity(groupId)
      fetchGroups()
    } catch (err: any) {
      alert(err.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-headline font-black text-3xl uppercase tracking-tighter">
            Community <span className="text-[#FF2E97]">Hub</span>
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1">find ur people, join the vibe ✨</p>
        </div>
        <Link
          href="/app/community/create"
          className="flex items-center gap-2 px-5 py-2.5 bg-[#FF2E97] text-white font-label font-bold text-sm uppercase tracking-wider border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
        >
          <Plus size={16} />
          <span>Create Group</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {(['explore', 'my'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 font-label font-bold text-sm uppercase tracking-wider border-[3px] border-[#1a1a2e] transition-all ${
              activeTab === tab
                ? 'bg-[#1a1a2e] text-white shadow-[2px_2px_0px_#FF2E97]'
                : 'bg-card text-[#1a1a2e] hover:bg-[#FFF0F5]'
            }`}
          >
            {tab === 'explore' ? '🌎 Explore' : '⭐ My Groups'}
          </button>
        ))}
      </div>

      {/* Search + Categories */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]" size={18} />
          <input
            type="text"
            placeholder="search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border-[3px] border-[#1a1a2e] font-body text-sm focus:outline-none focus:shadow-[3px_3px_0px_#FF2E97] transition-shadow"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-label font-bold uppercase border-[2px] border-[#1a1a2e] transition-all ${
              selectedCategory === 'all'
                ? 'bg-[#1a1a2e] text-white'
                : 'bg-card hover:bg-[#FFF0F5]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-label font-bold uppercase border-[2px] border-[#1a1a2e] transition-all ${
                selectedCategory === cat
                  ? 'text-white'
                  : 'bg-card hover:bg-[#FFF0F5]'
              }`}
              style={selectedCategory === cat ? { backgroundColor: CATEGORY_COLORS[cat] || '#1a1a2e' } : undefined}
            >
              {CATEGORY_EMOJIS[cat] || '✨'} {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] p-5 animate-pulse">
              <div className="h-5 bg-[#eee] w-3/4 mb-3" />
              <div className="h-3 bg-[#eee] w-full mb-2" />
              <div className="h-3 bg-[#eee] w-2/3 mb-4" />
              <div className="flex gap-3">
                <div className="h-6 bg-[#eee] w-16" />
                <div className="h-6 bg-[#eee] w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="text-center py-16 bg-card border-[3px] border-dashed border-[#ccc]">
          <div className="text-5xl mb-4">{activeTab === 'my' ? '🫠' : '🔍'}</div>
          <h3 className="font-headline font-black text-xl uppercase mb-2">
            {activeTab === 'my' ? 'no groups yet bestie' : 'nothing found rn'}
          </h3>
          <p className="font-body text-sm text-muted-foreground mb-4">
            {activeTab === 'my' ? 'join some groups or create ur own!' : 'try a different search or category'}
          </p>
          {activeTab === 'my' && (
            <button
              onClick={() => setActiveTab('explore')}
              className="px-4 py-2 bg-[#FF2E97] text-white font-label font-bold text-sm uppercase border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e]"
            >
              Explore Groups
            </button>
          )}
        </div>
      ) : (
        /* Group Cards */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {groups.map((group, i) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: i * 0.05 }}
                className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all overflow-hidden group"
              >
                {/* Banner */}
                <div
                  className="h-20 relative"
                  style={{ backgroundColor: CATEGORY_COLORS[group.category] || '#FF2E97' }}
                >
                  {group.banner && (
                    <img src={group.banner} alt="" className="w-full h-full object-cover" />
                  )}
                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <span
                      className="px-2 py-0.5 text-[10px] font-label font-bold uppercase bg-white/90 border border-[#1a1a2e]"
                    >
                      {CATEGORY_EMOJIS[group.category]} {group.category}
                    </span>
                    {group.privacy === 'private' && (
                      <span className="px-2 py-0.5 text-[10px] font-label font-bold uppercase bg-[#1a1a2e] text-white flex items-center gap-1">
                        <Lock size={8} /> Private
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-4">
                  <Link href={`/app/community/${group.id}`}>
                    <h3 className="font-headline font-black text-lg uppercase tracking-tight leading-tight mb-1 group-hover:text-[#FF2E97] transition-colors">
                      {group.name}
                    </h3>
                  </Link>
                  {group.description && (
                    <p className="font-body text-xs text-muted-foreground line-clamp-2 mb-3">
                      {group.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-xs font-label text-[#666] mb-3">
                    <span className="flex items-center gap-1">
                      <Users size={12} /> {group.memberCount} members
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle size={12} /> {group.postCount} posts
                    </span>
                  </div>

                  {/* Creator */}
                  <div className="flex items-center gap-2 mb-3">
                    <img
                      src={group.creator?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${group.creatorId}`}
                      alt=""
                      className="w-5 h-5 rounded-full border border-[#1a1a2e]"
                    />
                    <span className="text-[10px] font-label text-[#888]">
                      by {group.creator?.name || 'unknown'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {group.myRole ? (
                      <>
                        <Link
                          href={`/app/community/${group.id}`}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-[#1a1a2e] text-white font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e]"
                        >
                          Open <ChevronRight size={12} />
                        </Link>
                        {group.myRole !== 'owner' && (
                          <button
                            onClick={() => handleLeave(group.id)}
                            className="px-3 py-1.5 bg-card font-label font-bold text-xs uppercase border-[2px] border-[#ccc] text-[#999] hover:border-red-400 hover:text-red-500 transition-colors"
                          >
                            Leave
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => handleJoin(group.id)}
                        disabled={joiningId === group.id}
                        className="flex-1 px-3 py-1.5 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e] hover:bg-[#e0267f] transition-colors disabled:opacity-50"
                      >
                        {joiningId === group.id ? 'Joining...' : group.privacy === 'private' ? '🔒 Request to Join' : '✨ Join'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
