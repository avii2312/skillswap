'use client'

import { useEffect, useState, useCallback } from 'react'
import { Heart, X, Sparkles, MapPin, Star, Globe, Crosshair, Search, SlidersHorizontal, ChevronDown, Loader2, Flame, Crown, Zap } from 'lucide-react'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

interface DiscoverUser extends api.User {
  distance?: number
  matchScore?: number
  hasLocation?: boolean
  isFeatured?: boolean
}

type LocationMode = 'nearby' | 'global' | 'city'
type SkillType = 'teach' | 'learn' | 'both'
type SortBy = 'distance' | 'matchScore' | 'recent' | 'aura'
type ViewMode = 'grid' | 'swipe'

export default function DiscoverPage() {
  const { user: currentUser } = useAuth()

  // State for users and pagination
  const [users, setUsers] = useState<DiscoverUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [total, setTotal] = useState(0)

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [swipeIndex, setSwipeIndex] = useState(0)

  // State for filters
  const [locationMode, setLocationMode] = useState<LocationMode>('nearby')
  const [radius, setRadius] = useState(50)
  const [citySearch, setCitySearch] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])
  const [skillType, setSkillType] = useState<SkillType>('both')
  const [sortBy, setSortBy] = useState<SortBy>('matchScore')
  const [showFilters, setShowFilters] = useState(false)
  const [showSkillsDropdown, setShowSkillsDropdown] = useState(false)

  // Toast state
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  // Available skills (loaded from API)
  const [allSkills, setAllSkills] = useState<api.Skill[]>([])
  const [skillCategories, setSkillCategories] = useState<string[]>([])

  // Load skills on mount
  useEffect(() => {
    loadSkills()
  }, [])

  const loadSkills = async () => {
    try {
      const skills = await api.getSkills()
      setAllSkills(skills)
      setSkillCategories([...new Set(skills.map(s => s.category))])
    } catch (error) {
      console.error('Error loading skills:', error)
    }
  }

  // Load users when filters change
  const loadUsers = useCallback(async (resetUsers = true) => {
    if (resetUsers) {
      setLoading(true)
      setPage(1)
    } else {
      setLoadingMore(true)
    }

    try {
      const currentPage = resetUsers ? 1 : page + 1

      const result = await api.discoverUsers({
        latitude: locationMode === 'nearby' ? (currentUser?.latitude || 0) : undefined,
        longitude: locationMode === 'nearby' ? (currentUser?.longitude || 0) : undefined,
        radius: locationMode === 'nearby' ? radius : undefined,
        page: currentPage,
        limit: 20,
        locationMode,
        city: locationMode === 'city' ? citySearch : undefined,
        skills: selectedSkills.length > 0 ? selectedSkills : undefined,
        skillType,
        sortBy,
      })

      const newUsers = result.users || []

      if (resetUsers) {
        setUsers(newUsers)
        setSwipeIndex(0)
      } else {
        setUsers(prev => [...prev, ...newUsers])
      }

      setHasMore(result.pagination.hasMore)
      setTotal(result.pagination.total)
      setPage(currentPage)
    } catch (error) {
      console.error('Error loading users:', error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [locationMode, radius, citySearch, selectedSkills, skillType, sortBy, currentUser, page])

  // Reload when filters change
  useEffect(() => {
    if (currentUser) {
      loadUsers(true)
    }
  }, [locationMode, radius, citySearch, selectedSkills, skillType, sortBy, currentUser])

  const handleLike = async (user: DiscoverUser) => {
    try {
      const result = await api.likeUser(user.id)
      if (result.isMutual) {
        setToastMessage(`It's a match with ${user.name}!`)
      } else {
        setToastMessage(`You liked ${user.name}`)
      }
      setShowToast(true)
      setTimeout(() => setShowToast(false), 3000)

      // Remove liked user from list
      setUsers(prev => prev.filter(u => u.id !== user.id))
      setTotal(prev => prev - 1)
    } catch (error) {
      console.error('Like error:', error)
    }
  }

  const handlePass = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId))
    setTotal(prev => prev - 1)
  }

  const handleSwipeLike = async () => {
    if (users[swipeIndex]) {
      await handleLike(users[swipeIndex])
    }
  }

  const handleSwipePass = () => {
    if (users[swipeIndex]) {
      handlePass(users[swipeIndex].id)
    }
  }

  const toggleSkill = (skillName: string) => {
    setSelectedSkills(prev =>
      prev.includes(skillName)
        ? prev.filter(s => s !== skillName)
        : [...prev, skillName]
    )
  }

  const clearFilters = () => {
    setLocationMode('nearby')
    setRadius(50)
    setCitySearch('')
    setSelectedSkills([])
    setSkillType('both')
    setSortBy('matchScore')
  }

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      loadUsers(false)
    }
  }

  // Featured / spotlight users (high aura)
  const spotlightUsers = users.filter(u => u.isFeatured).slice(0, 3)
  const currentSwipeUser = users[swipeIndex]

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#FF2E97] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Discover
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Find Your Swap</h1>
        </div>
        {/* Skeleton loaders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#e0e0e0] p-6 animate-pulse">
              <div className="h-40 bg-gray-100 mb-4" />
              <div className="h-4 bg-gray-100 w-2/3 mb-2" />
              <div className="h-3 bg-gray-100 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-6 right-6 z-50 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#B8FF00] px-6 py-4 flex items-center gap-3">
          <span className="w-6 h-6 bg-[#B8FF00] border-[2px] border-[#1a1a2e] flex items-center justify-center font-black text-xs">✓</span>
          <span className="font-label font-bold text-sm uppercase tracking-wider">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <span className="inline-block bg-[#FF2E97] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Discover
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Find Your Swap</h1>
          <p className="font-body text-[#666] mt-1">Explore skill swappers near you &amp; beyond</p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex border-[3px] border-[#1a1a2e]">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 font-label font-bold text-xs uppercase tracking-wider transition-all ${
              viewMode === 'grid'
                ? 'bg-[#1a1a2e] text-white'
                : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode('swipe')}
            className={`px-4 py-2 font-label font-bold text-xs uppercase tracking-wider transition-all border-l-[3px] border-[#1a1a2e] ${
              viewMode === 'swipe'
                ? 'bg-[#1a1a2e] text-white'
                : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
            }`}
          >
            Swipe
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 mb-8">
        {/* Location Mode Tabs */}
        <div className="flex gap-2 mb-6">
          {([
            { mode: 'nearby' as LocationMode, icon: Crosshair, label: 'Near Me' },
            { mode: 'global' as LocationMode, icon: Globe, label: 'Global' },
            { mode: 'city' as LocationMode, icon: MapPin, label: 'City' },
          ]).map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              onClick={() => setLocationMode(mode)}
              className={`flex items-center gap-2 px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                locationMode === mode
                  ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
                  : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Near Me - Radius Selector */}
        {locationMode === 'nearby' && (
          <div className="mb-6">
            <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Search Radius</label>
            <div className="flex gap-2">
              {[25, 50, 100, 200].map(r => (
                <button
                  key={r}
                  onClick={() => setRadius(r)}
                  className={`px-4 py-2 font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e] transition-all ${
                    radius === r
                      ? 'bg-[#B8FF00] text-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e]'
                      : 'bg-white text-[#1a1a2e]'
                  }`}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>
        )}

        {/* City Search */}
        {locationMode === 'city' && (
          <div className="mb-6">
            <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Search Location</label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#999]" />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Enter city, region, or country..."
                className="w-full pl-12 pr-4 py-3 border-[3px] border-[#1a1a2e] font-body focus:outline-none focus:shadow-[4px_4px_0px_#FF2E97] transition-shadow"
              />
            </div>
          </div>
        )}

        {/* More Filters Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 font-label font-bold text-xs uppercase tracking-wider text-[#FF2E97] mb-4"
        >
          <SlidersHorizontal className="w-4 h-4" />
          {showFilters ? 'Hide' : 'Show'} Filters
          <ChevronDown className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>

        {/* Additional Filters */}
        {showFilters && (
          <div className="border-t-[2px] border-dashed border-[#1a1a2e] pt-6 space-y-6">
            {/* Skill Filters */}
            <div>
              <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Filter by Skills</label>

              {/* Skill Type */}
              <div className="flex gap-2 mb-3">
                {(['teach', 'learn', 'both'] as SkillType[]).map(type => (
                  <button
                    key={type}
                    onClick={() => setSkillType(type)}
                    className={`px-3 py-1 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                      skillType === type
                        ? 'bg-[#1a1a2e] text-white'
                        : 'bg-white text-[#1a1a2e]'
                    }`}
                  >
                    {type === 'teach' ? 'Can Teach' : type === 'learn' ? 'Wants to Learn' : 'Both'}
                  </button>
                ))}
              </div>

              {/* Skills Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowSkillsDropdown(!showSkillsDropdown)}
                  className="w-full flex items-center justify-between px-4 py-3 border-[3px] border-[#1a1a2e] bg-white text-left font-body"
                >
                  <span>
                    {selectedSkills.length > 0
                      ? `${selectedSkills.length} skill${selectedSkills.length > 1 ? 's' : ''} selected`
                      : 'Select skills...'}
                  </span>
                  <ChevronDown className={`w-5 h-5 transition-transform ${showSkillsDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showSkillsDropdown && (
                  <div className="absolute z-10 w-full mt-2 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] max-h-60 overflow-y-auto">
                    {skillCategories.map(category => {
                      const categorySkills = allSkills.filter(s => s.category === category)
                      if (categorySkills.length === 0) return null

                      return (
                        <div key={category} className="p-3 border-b-[2px] border-gray-100 last:border-b-0">
                          <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-widest mb-2">{category}</p>
                          <div className="flex flex-wrap gap-2">
                            {categorySkills.map(skill => (
                              <button
                                key={skill.id}
                                onClick={() => toggleSkill(skill.name)}
                                className={`px-3 py-1 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                                  selectedSkills.includes(skill.name)
                                    ? 'bg-[#FF2E97] text-white'
                                    : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
                                }`}
                              >
                                {skill.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {selectedSkills.length > 0 && (
                <button
                  onClick={() => setSelectedSkills([])}
                  className="mt-2 font-label text-xs text-[#FF2E97] font-bold uppercase tracking-wider hover:underline"
                >
                  Clear selected skills
                </button>
              )}
            </div>

            {/* Sort By */}
            <div>
              <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Sort By</label>
              <div className="flex gap-2 flex-wrap">
                {([
                  { key: 'matchScore' as SortBy, label: 'Match %' },
                  { key: 'aura' as SortBy, label: 'Aura' },
                  { key: 'distance' as SortBy, label: 'Distance' },
                  { key: 'recent' as SortBy, label: 'Recent' },
                ]).map(sort => (
                  <button
                    key={sort.key}
                    onClick={() => setSortBy(sort.key)}
                    className={`px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                      sortBy === sort.key
                        ? 'bg-[#1a1a2e] text-white'
                        : 'bg-white text-[#1a1a2e]'
                    }`}
                  >
                    {sort.key === 'aura' && <Crown className="w-3 h-3 inline mr-1" />}
                    {sort.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear All Filters */}
            <button
              onClick={clearFilters}
              className="font-label font-bold text-xs text-[#FF2E97] uppercase tracking-wider hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        )}

        {/* Results Count */}
        <div className="mt-4 pt-4 border-t-[2px] border-gray-100 flex items-center justify-between">
          <span className="font-label text-xs text-[#999] uppercase tracking-wider">
            Showing {users.length} of {total} swappers
          </span>
        </div>
      </div>

      {/* Spotlight Section - Featured Users */}
      {spotlightUsers.length > 0 && viewMode === 'grid' && (
        <div className="mb-8">
          <h2 className="font-headline font-black text-xl uppercase tracking-tight mb-4 flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#FFE600]" />
            Spotlight
            <span className="font-label text-[10px] bg-[#FFE600] px-2 py-0.5 border-[2px] border-[#1a1a2e] uppercase tracking-widest font-bold rotate-[-1deg] inline-block">Featured</span>
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {spotlightUsers.map(user => (
              <div
                key={`spotlight-${user.id}`}
                className="flex-shrink-0 w-64 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#FFE600] p-4 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#FFE600] transition-all"
              >
                {/* Featured Badge */}
                <div className="badge-featured mb-3">
                  <Crown className="w-3 h-3 inline mr-1" />
                  Featured Swapper
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-14 h-14 bg-gradient-to-br from-[#FFE600] to-[#FF2E97] border-[2px] border-[#1a1a2e] flex items-center justify-center font-headline font-black text-lg text-white overflow-hidden">
                    {user.avatar?.startsWith('http') ? (
                      <img src={user.avatar} alt={user.name || ''} className="w-full h-full object-cover" />
                    ) : (
                      user.name?.charAt(0) || '?'
                    )}
                  </div>
                  <div>
                    <h3 className="font-headline font-black text-sm uppercase tracking-tight">{user.name}</h3>
                    {user.city && (
                      <p className="font-label text-[10px] text-[#999] uppercase flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {user.city}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center gap-1 bg-[#FFF0F5] px-2 py-1 border-[1px] border-[#FF2E97]">
                    <Sparkles className="w-3 h-3 text-[#FF2E97]" />
                    <span className="font-label font-bold text-[10px] text-[#FF2E97] uppercase">{user.auraPoints} aura</span>
                  </div>
                  {user.matchScore && (
                    <div className="flex items-center gap-1 bg-[#F0FFF0] px-2 py-1 border-[1px] border-[#00D4FF]">
                      <Heart className="w-3 h-3 text-[#00D4FF] fill-[#00D4FF]" />
                      <span className="font-label font-bold text-[10px] text-[#00D4FF] uppercase">{user.matchScore}%</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleLike(user)}
                  className="w-full py-2 bg-[#1a1a2e] text-white font-label font-bold text-xs uppercase tracking-wider hover:bg-[#333] transition-colors flex items-center justify-center gap-1"
                >
                  <Heart className="w-3 h-3" /> Connect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content Area */}
      {users.length === 0 ? (
        <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
          <Sparkles className="w-16 h-16 mx-auto text-[#FF2E97] mb-4" />
          <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">No Swappers Found</h2>
          <p className="font-body text-[#666] mb-4">Try adjusting your filters to find more people!</p>
          <button
            onClick={clearFilters}
            className="px-6 py-3 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'swipe' ? (
        /* =================== SWIPE VIEW =================== */
        <div className="flex justify-center">
          {currentSwipeUser ? (
            <div className="w-full max-w-md">
              {/* Swipe Card */}
              <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[8px_8px_0px_#1a1a2e] overflow-hidden">
                {/* Featured banner */}
                {currentSwipeUser.isFeatured && (
                  <div className="bg-gradient-to-r from-[#FFE600] to-[#B8FF00] px-4 py-1 flex items-center justify-center gap-2">
                    <Crown className="w-4 h-4 text-[#1a1a2e]" />
                    <span className="font-label font-bold text-[10px] uppercase tracking-widest text-[#1a1a2e]">Featured Swapper</span>
                  </div>
                )}

                {/* Avatar - Polaroid style */}
                <div className="p-4 pb-0">
                  <div className="bg-card border-[3px] border-[#1a1a2e] p-3 shadow-[4px_4px_0px_#FF2E97] rotate-[-1deg]">
                    <div className="h-64 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] flex items-center justify-center relative">
                      <div className="w-32 h-32 bg-card border-[3px] border-[#1a1a2e] flex items-center justify-center text-5xl font-headline font-black text-[#1a1a2e] overflow-hidden">
                        {currentSwipeUser.avatar?.startsWith('http') ? (
                          <img src={currentSwipeUser.avatar} alt={currentSwipeUser.name || ''} className="w-full h-full object-cover" />
                        ) : (
                          currentSwipeUser.name?.charAt(0) || '?'
                        )}
                      </div>
                      {/* Washi tape decoration */}
                      <div className="absolute -top-2 left-8 w-20 h-6 bg-[#B8FF00]/60 rotate-[-5deg] border-[1px] border-[#1a1a2e]/20" />
                    </div>
                    {/* Caption under Polaroid */}
                    <p className="font-headline font-black text-center text-sm uppercase tracking-tight mt-2 pb-1">
                      {currentSwipeUser.name}
                    </p>
                  </div>
                </div>

                {/* User Info */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-headline font-black text-2xl uppercase tracking-tight">{currentSwipeUser.name}</h2>
                    {currentSwipeUser.matchScore && (
                      <div className="bg-[#FF2E97] text-white px-3 py-1 border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e]">
                        <span className="font-label font-bold text-xs">{currentSwipeUser.matchScore}% Match</span>
                      </div>
                    )}
                  </div>

                  {/* Location & Aura */}
                  <div className="flex items-center gap-3 mb-4">
                    {currentSwipeUser.city && (
                      <span className="font-label text-xs text-[#999] uppercase flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {currentSwipeUser.city}
                        {currentSwipeUser.distance !== undefined && currentSwipeUser.hasLocation && ` • ${currentSwipeUser.distance} km`}
                      </span>
                    )}
                    <span className="font-label text-xs uppercase flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#FF2E97]" />
                      <span className="text-[#FF2E97] font-bold">{currentSwipeUser.auraPoints || 0} aura</span>
                    </span>
                  </div>

                  {/* The Vibe (bio) */}
                  {currentSwipeUser.bio && (
                    <div className="mb-4">
                      <h3 className="font-headline font-black text-sm uppercase tracking-tight mb-1 flex items-center gap-1">
                        <Zap className="w-4 h-4 text-[#FFE600]" /> The Vibe
                      </h3>
                      <p className="font-body text-sm text-[#666]">{currentSwipeUser.bio}</p>
                    </div>
                  )}

                  {/* Skills */}
                  <div className="space-y-3 mb-6">
                    {currentSwipeUser.teachSkills && currentSwipeUser.teachSkills.length > 0 && (
                      <div>
                        <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-widest mb-2">Can Teach</p>
                        <div className="flex flex-wrap gap-2">
                          {currentSwipeUser.teachSkills.map((ts: any) => (
                            <span key={ts.id} className="px-3 py-1 bg-[#00D4FF] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]">
                              {ts.skill.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {currentSwipeUser.learnSkills && currentSwipeUser.learnSkills.length > 0 && (
                      <div>
                        <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-widest mb-2">Wants to Learn</p>
                        <div className="flex flex-wrap gap-2">
                          {currentSwipeUser.learnSkills.map((ls: any) => (
                            <span key={ls.id} className="px-3 py-1 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]">
                              {ls.skill.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleSwipePass}
                      className="flex-1 py-3 bg-card border-[3px] border-[#1a1a2e] font-label font-bold text-sm uppercase tracking-wider text-[#1a1a2e] hover:bg-[#FFF0F5] transition-all flex items-center justify-center gap-2 shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px]"
                    >
                      <X className="w-5 h-5" />
                      Skip
                    </button>
                    <button
                      onClick={handleSwipeLike}
                      className="flex-1 py-3 bg-[#FF2E97] border-[3px] border-[#1a1a2e] font-label font-bold text-sm uppercase tracking-wider text-white hover:bg-[#ff3fa8] transition-all flex items-center justify-center gap-2 shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px]"
                    >
                      <Heart className="w-5 h-5" />
                      Like
                    </button>
                  </div>
                </div>
              </div>

              {/* Swipe counter */}
              <div className="mt-4 flex items-center justify-center gap-4">
                <span className="font-label text-xs text-[#999] uppercase tracking-wider">
                  {swipeIndex + 1} of {users.length} swappers
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="font-headline font-black text-xl uppercase tracking-tight text-[#1a1a2e] mb-2">No more swappers!</p>
              <button
                onClick={() => loadUsers(true)}
                className="px-6 py-3 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e]"
              >
                Refresh
              </button>
            </div>
          )}
        </div>
      ) : (
        /* =================== GRID VIEW =================== */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map(user => (
              <div
                key={user.id}
                className={`bg-card border-[3px] border-[#1a1a2e] overflow-hidden hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all ${
                  user.isFeatured
                    ? 'shadow-[6px_6px_0px_#FFE600] hover:shadow-[8px_8px_0px_#FFE600]'
                    : 'shadow-[6px_6px_0px_#1a1a2e] hover:shadow-[8px_8px_0px_#1a1a2e]'
                }`}
              >
                {/* Featured Banner */}
                {user.isFeatured && (
                  <div className="bg-gradient-to-r from-[#FFE600] to-[#B8FF00] px-3 py-1 flex items-center justify-center gap-1">
                    <Crown className="w-3 h-3 text-[#1a1a2e]" />
                    <span className="font-label font-bold text-[10px] uppercase tracking-widest text-[#1a1a2e]">Featured</span>
                  </div>
                )}

                {/* Avatar */}
                <div className="h-40 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] flex items-center justify-center relative">
                  <div className="w-20 h-20 bg-card border-[3px] border-[#1a1a2e] flex items-center justify-center text-3xl font-headline font-black text-[#1a1a2e] overflow-hidden">
                    {user.avatar?.startsWith('http') ? (
                      <img src={user.avatar} alt={user.name || ''} className="w-full h-full object-cover" />
                    ) : (
                      user.name?.charAt(0) || '?'
                    )}
                  </div>
                  {/* Washi tape */}
                  <div className="absolute top-2 right-2 w-12 h-4 bg-[#B8FF00]/50 rotate-[10deg]" />
                </div>

                {/* Content */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-headline font-black text-lg uppercase tracking-tight">{user.name}</h3>
                    {user.matchScore && (
                      <div className="flex items-center gap-1 bg-[#FFF0F5] px-2 py-1 border-[1px] border-[#FF2E97]">
                        <Heart className="w-3 h-3 text-[#FF2E97] fill-[#FF2E97]" />
                        <span className="font-label font-bold text-[10px] text-[#FF2E97]">{user.matchScore}%</span>
                      </div>
                    )}
                  </div>

                  {/* Location & Aura */}
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {(user.city || user.distance !== undefined) && (
                      <span className="font-label text-[10px] text-[#999] uppercase flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {user.city}
                        {user.distance !== undefined && user.hasLocation && ` (${user.distance} km)`}
                      </span>
                    )}
                    <span className="font-label text-[10px] uppercase flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#FF2E97]" />
                      <span className="text-[#FF2E97] font-bold">{user.auraPoints || 0}</span>
                    </span>
                  </div>

                  {/* Bio */}
                  {user.bio && (
                    <p className="font-body text-sm text-[#666] mb-3 line-clamp-2">{user.bio}</p>
                  )}

                  {/* Skills */}
                  <div className="space-y-2 mb-4">
                    {user.teachSkills && user.teachSkills.length > 0 && (
                      <div>
                        <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-widest mb-1">Can Teach</p>
                        <div className="flex flex-wrap gap-1">
                          {user.teachSkills.slice(0, 3).map((ts: any) => (
                            <span key={ts.id} className="px-2 py-0.5 bg-[#00D4FF] text-white font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                              {ts.skill.name}
                            </span>
                          ))}
                          {user.teachSkills.length > 3 && (
                            <span className="px-2 py-0.5 bg-gray-200 text-[#1a1a2e] font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                              +{user.teachSkills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {user.learnSkills && user.learnSkills.length > 0 && (
                      <div>
                        <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-widest mb-1">Wants to Learn</p>
                        <div className="flex flex-wrap gap-1">
                          {user.learnSkills.slice(0, 3).map((ls: any) => (
                            <span key={ls.id} className="px-2 py-0.5 bg-[#FF2E97] text-white font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                              {ls.skill.name}
                            </span>
                          ))}
                          {user.learnSkills.length > 3 && (
                            <span className="px-2 py-0.5 bg-gray-200 text-[#1a1a2e] font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                              +{user.learnSkills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePass(user.id)}
                      className="flex-1 py-2 bg-white border-[2px] border-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider text-[#1a1a2e] hover:bg-[#FFF0F5] transition-all"
                    >
                      Skip
                    </button>
                    <button
                      onClick={() => handleLike(user)}
                      className="flex-1 py-2 bg-[#1a1a2e] text-white font-label font-bold text-xs uppercase tracking-wider hover:bg-[#333] transition-all flex items-center justify-center gap-1"
                    >
                      <Heart className="w-3 h-3" />
                      Like
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="flex items-center gap-2 px-8 py-3 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'Load More Swappers'
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
