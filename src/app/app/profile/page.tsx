'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Sparkles, Star, Award, Flame, MapPin,
  Edit3, Save, X, Calendar, Heart, Plus, Upload, Crown, Zap,
  MessageSquare, ShieldBan, UserX, AlertTriangle, Image as ImageIcon
} from 'lucide-react'
import { format } from 'date-fns'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { AVATAR_STICKERS, BADGE_STICKERS, getSticker, isStickerAvatar, getStickerKey } from '@/lib/stickers'
import AvatarDisplay from '@/components/AvatarDisplay'

interface ReviewData {
  id: string
  rating: number
  comment?: string | null
  reviewText?: string | null
  createdAt: string
  reviewer: {
    id: string
    name: string | null
    avatar: string | null
  }
}

// Star Rating Display Component
function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(star => (
        <Star
          key={star}
          className={`${sizeClass} transition-colors ${
            star <= rating
              ? 'fill-[#FFE600] text-[#1a1a2e] stroke-[2.5]'
              : 'fill-transparent text-[#ccc] stroke-[2]'
          }`}
        />
      ))}
    </div>
  )
}

export default function ProfilePage() {
  const { user, updateUser: updateAuthUser } = useAuth()
  const [skills, setSkills] = useState<api.Skill[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({
    name: '',
    bio: '',
    city: '',
    country: '',
    avatar: ''
  })
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [showAddSkillModal, setShowAddSkillModal] = useState(false)
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillCategory, setNewSkillCategory] = useState('Other')

  // Skill selection for editing
  const [selectedTeachSkills, setSelectedTeachSkills] = useState<string[]>([])
  const [selectedLearnSkills, setSelectedLearnSkills] = useState<string[]>([])

  // Reviews state
  const [reviews, setReviews] = useState<ReviewData[]>([])
  const [averageRating, setAverageRating] = useState(0)
  const [totalReviews, setTotalReviews] = useState(0)
  const [reviewsLoading, setReviewsLoading] = useState(false)

  // Profile tab state
  const [profileTab, setProfileTab] = useState<'overview' | 'reviews' | 'blocked'>('overview')

  // Blocked users state
  const [blockedUsers, setBlockedUsers] = useState<any[]>([])
  const [blockedLoading, setBlockedLoading] = useState(false)

  // Avatar picker state
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [avatarPickerTab, setAvatarPickerTab] = useState<'stickers' | 'badges' | 'upload'>('stickers')
  const [claimedBadgeKeys, setClaimedBadgeKeys] = useState<string[]>([])

  useEffect(() => {
    if (user) {
      setEditData({
        name: user.name || '',
        bio: user.bio || '',
        city: user.city || '',
        country: user.country || '',
        avatar: user.avatar || ''
      })
      setSelectedTeachSkills(api.getTeachSkills(user))
      setSelectedLearnSkills(api.getLearnSkills(user))
      fetchReviews(user.id)
      fetchClaimedBadges()
    }
    loadSkills()
  }, [user])

  const fetchClaimedBadges = async () => {
    try {
      const [claimedIds, allRewards] = await Promise.all([
        api.getMyClaimedRewards(),
        api.getRewards()
      ])
      const claimedSet = new Set(claimedIds)
      const badgeKeys = allRewards
        .filter(r => r.icon.startsWith('sticker:') && claimedSet.has(r.id))
        .map(r => r.icon.replace('sticker:', ''))
      setClaimedBadgeKeys(badgeKeys)
    } catch (err) {
      console.error('Error fetching claimed badges:', err)
    }
  }

  const fetchReviews = async (userId: string) => {
    setReviewsLoading(true)
    try {
      const data = await api.getUserReviews(userId)
      setReviews(data.reviews || [])
      setAverageRating(data.statistics?.averageRating || 0)
      setTotalReviews(data.statistics?.totalReviews || 0)
    } catch (err) {
      console.error('Error fetching reviews:', err)
    } finally {
      setReviewsLoading(false)
    }
  }

  const fetchBlockedUsers = useCallback(async () => {
    setBlockedLoading(true)
    try {
      const res = await fetch('/api/users/blocked', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
      })
      if (res.ok) {
        const data = await res.json()
        setBlockedUsers(data.blockedUsers || [])
      }
    } catch (err) {
      console.error('Error fetching blocked users:', err)
    } finally {
      setBlockedLoading(false)
    }
  }, [])

  const handleUnblock = async (blockedUserId: string) => {
    try {
      const res = await fetch('/api/users/blocked', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ blockedUserId })
      })
      if (res.ok) {
        setBlockedUsers(prev => prev.filter(u => u.id !== blockedUserId))
        showNotification('User unblocked successfully!')
      }
    } catch (err) {
      console.error('Error unblocking user:', err)
      showNotification('Failed to unblock user')
    }
  }

  useEffect(() => {
    if (profileTab === 'blocked') {
      fetchBlockedUsers()
    }
  }, [profileTab, fetchBlockedUsers])

  const loadSkills = async () => {
    try {
      const skillsData = await api.getSkills()
      setSkills(skillsData)
    } catch (error) {
      console.error('Error loading skills:', error)
    } finally {
      setLoading(false)
    }
  }

  const showNotification = (message: string) => {
    setToastMessage(message)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const selectStickerAvatar = (key: string) => {
    const value = `sticker:${key}`
    setEditData(prev => ({ ...prev, avatar: value }))
    setAvatarPreview(null)
    setAvatarFile(null)
    setShowAvatarPicker(false)
  }

  const handleSave = async () => {
    try {
      if (user) {
        const updatedProfile = await api.updateUser(user.id, {
          ...editData,
          avatar: avatarPreview || editData.avatar
        })

        const teachSkillsData = selectedTeachSkills.map(name => {
          const skill = skills.find(s => s.name === name)
          return { name, category: skill?.category || 'Other', level: 'Beginner' as const }
        })

        const learnSkillsData = selectedLearnSkills.map(name => {
          const skill = skills.find(s => s.name === name)
          return { name, category: skill?.category || 'Other', level: 'Beginner' as const }
        })

        await api.updateUserSkills({
          teachSkills: teachSkillsData,
          learnSkills: learnSkillsData
        })

        const freshUser = await api.getCurrentUser()
        updateAuthUser(freshUser)

        showNotification("Profile updated successfully!")
        setIsEditing(false)
        setAvatarFile(null)
        setAvatarPreview(null)
      }
    } catch (error) {
      console.error('Error saving profile:', error)
      showNotification("Failed to update profile")
    }
  }

  const toggleSkill = (skillId: string, type: 'teach' | 'learn') => {
    if (type === 'teach') {
      setSelectedTeachSkills(prev =>
        prev.includes(skillId) ? prev.filter(s => s !== skillId) : [...prev, skillId]
      )
    } else {
      setSelectedLearnSkills(prev =>
        prev.includes(skillId) ? prev.filter(s => s !== skillId) : [...prev, skillId]
      )
    }
  }

  const handleCancelEdit = () => {
    if (user) {
      setEditData({
        name: user.name || '',
        bio: user.bio || '',
        city: user.city || '',
        country: user.country || '',
        avatar: user.avatar || ''
      })
      setSelectedTeachSkills(api.getTeachSkills(user))
      setSelectedLearnSkills(api.getLearnSkills(user))
    }
    setIsEditing(false)
    setAvatarFile(null)
    setAvatarPreview(null)
  }

  const addNewSkill = async () => {
    if (!newSkillName.trim()) {
      showNotification('Please enter a skill name')
      return
    }

    try {
      await api.createSkill({
        name: newSkillName.trim(),
        category: newSkillCategory
      })

      const skillsData = await api.getSkills()
      setSkills(skillsData)

      if (selectedTeachSkills.length > 0 || selectedLearnSkills.length > 0) {
        if (selectedTeachSkills.length > 0) {
          setSelectedTeachSkills(prev => [...prev, newSkillName.trim()])
        } else {
          setSelectedLearnSkills(prev => [...prev, newSkillName.trim()])
        }
      }

      setShowAddSkillModal(false)
      setNewSkillName('')
      showNotification(`Skill "${newSkillName.trim()}" added successfully!`)
    } catch (error: any) {
      if (error.message?.includes('already exists') || error.message?.includes('Unique constraint')) {
        const existingSkill = skills.find(s => s.name.toLowerCase() === newSkillName.trim().toLowerCase())
        if (existingSkill) {
          if (selectedTeachSkills.length > 0) {
            setSelectedTeachSkills(prev => [...prev, existingSkill.name])
          } else {
            setSelectedLearnSkills(prev => [...prev, existingSkill.name])
          }
        }
        setShowAddSkillModal(false)
        setNewSkillName('')
      } else {
        showNotification('Failed to create skill')
      }
    }
  }

  const skillCategories = [...new Set(skills.map(s => s.category))]
  const isFeatured = (user?.auraPoints || 0) >= 200

  // Aura tier
  const getAuraTier = (aura: number) => {
    if (aura >= 500) return { label: 'Legend', color: '#FFE600', icon: Crown }
    if (aura >= 200) return { label: 'Pro Swapper', color: '#FF2E97', icon: Star }
    if (aura >= 100) return { label: 'Rising Star', color: '#00D4FF', icon: Zap }
    return { label: 'Newcomer', color: '#B8FF00', icon: Sparkles }
  }

  const auraTier = getAuraTier(user?.auraPoints || 0)
  const AuraTierIcon = auraTier.icon

  if (loading || !user) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#C8A2FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Profile
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Your Profile</h1>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-[#FF2E97] animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-3 h-3 bg-[#00D4FF] animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-3 h-3 bg-[#B8FF00] animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-6 right-6 z-50 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#B8FF00] px-6 py-4 flex items-center gap-3">
          <span className="w-6 h-6 bg-[#B8FF00] border-[2px] border-[#1a1a2e] flex items-center justify-center font-black text-xs">✓</span>
          <span className="font-label font-bold text-sm uppercase tracking-wider">{toastMessage}</span>
        </div>
      )}

      {/* Add Skill Modal */}
      {showAddSkillModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[8px_8px_0px_#1a1a2e] p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline font-black text-xl uppercase tracking-tight">Add New Skill</h3>
              <button
                onClick={() => setShowAddSkillModal(false)}
                className="p-2 hover:bg-[#FFF0F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-2">
                  Skill Name
                </label>
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g., Python Programming"
                  className="w-full p-4 border-[3px] border-[#1a1a2e] font-body focus:outline-none focus:shadow-[4px_4px_0px_#FF2E97] transition-shadow"
                />
              </div>

              <div>
                <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-2">
                  Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {['Programming', 'Language', 'Music', 'Art', 'Business', 'Other'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setNewSkillCategory(cat)}
                      className={`px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                        newSkillCategory === cat
                          ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
                          : 'bg-white text-[#1a1a2e]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddSkillModal(false)}
                className="flex-1 py-3 bg-white border-[2px] border-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider text-[#1a1a2e]"
              >
                Cancel
              </button>
              <button
                onClick={addNewSkill}
                className="flex-1 py-3 bg-[#B8FF00] border-[2px] border-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider text-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                Add Skill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Avatar Picker Modal */}
      {showAvatarPicker && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[8px_8px_0px_#1a1a2e] p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline font-black text-xl uppercase tracking-tight">Choose Avatar</h3>
              <button
                onClick={() => setShowAvatarPicker(false)}
                className="p-2 hover:bg-[#FFF0F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
              {([
                { key: 'stickers' as const, label: 'Stickers', color: '#FF2E97' },
                { key: 'badges' as const, label: 'Earned Badges', color: '#FFE600' },
                { key: 'upload' as const, label: 'Upload', color: '#00D4FF' },
              ]).map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setAvatarPickerTab(tab.key)}
                  className={`flex-1 py-2 font-label font-bold text-[10px] uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                    avatarPickerTab === tab.key
                      ? 'text-white shadow-[2px_2px_0px_#1a1a2e]'
                      : 'bg-white text-[#1a1a2e]'
                  }`}
                  style={avatarPickerTab === tab.key ? { backgroundColor: tab.color } : undefined}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Preset Stickers */}
            {avatarPickerTab === 'stickers' && (
              <div className="grid grid-cols-3 gap-4">
                {AVATAR_STICKERS.map(sticker => {
                  const isSelected = editData.avatar === `sticker:${sticker.key}`
                  return (
                    <button
                      key={sticker.key}
                      onClick={() => selectStickerAvatar(sticker.key)}
                      className={`border-[3px] p-3 text-center transition-all hover:scale-105 ${
                        isSelected
                          ? 'border-[#FF2E97] bg-[#FFF0F5] shadow-[4px_4px_0px_#FF2E97]'
                          : 'border-[#1a1a2e] bg-white hover:shadow-[3px_3px_0px_#1a1a2e]'
                      }`}
                    >
                      <div className="w-16 h-16 mx-auto mb-2" dangerouslySetInnerHTML={{ __html: sticker.svg }} />
                      <div className="font-label font-bold text-[10px] uppercase tracking-wider">{sticker.label}</div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Earned Badge Stickers */}
            {avatarPickerTab === 'badges' && (
              <>
                {claimedBadgeKeys.length === 0 ? (
                  <div className="text-center py-8 bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e]">
                    <Star className="w-8 h-8 text-[#FFE600] mx-auto mb-2" />
                    <p className="font-body text-sm text-[#666]">no badge stickers yet</p>
                    <p className="font-label text-[10px] text-[#999] uppercase mt-1">claim badges in the reward shop to use as avatar</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4">
                    {claimedBadgeKeys.map(key => {
                      const sticker = getSticker(key)
                      if (!sticker) return null
                      const isSelected = editData.avatar === `sticker:${key}`
                      return (
                        <button
                          key={key}
                          onClick={() => selectStickerAvatar(key)}
                          className={`border-[3px] p-3 text-center transition-all hover:scale-105 ${
                            isSelected
                              ? 'border-[#FF2E97] bg-[#FFF0F5] shadow-[4px_4px_0px_#FF2E97]'
                              : 'border-[#1a1a2e] bg-white hover:shadow-[3px_3px_0px_#1a1a2e]'
                          }`}
                        >
                          <div className="w-16 h-16 mx-auto mb-2" dangerouslySetInnerHTML={{ __html: sticker.svg }} />
                          <div className="font-label font-bold text-[10px] uppercase tracking-wider">{sticker.label}</div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {/* Upload Custom Image */}
            {avatarPickerTab === 'upload' && (
              <div className="text-center py-6">
                <label className="inline-flex flex-col items-center cursor-pointer">
                  <div className="w-24 h-24 border-[3px] border-dashed border-[#1a1a2e] flex items-center justify-center mb-3 bg-[#FFF8F0] hover:bg-[#FFF0F5] transition-colors">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-8 h-8 text-[#999]" />
                    )}
                  </div>
                  <span className="font-label font-bold text-xs uppercase tracking-wider text-[#666]">
                    {avatarPreview ? 'Change Image' : 'Upload Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      handleAvatarChange(e)
                      setShowAvatarPicker(false)
                    }}
                    className="hidden"
                  />
                </label>
                <p className="font-label text-[10px] text-[#999] uppercase mt-3">max 2mb, jpg/png/gif</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profile Cover + Header */}
      <div className="bg-gradient-to-r from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-8 mb-8 relative overflow-hidden">
        {/* Washi tape decoration */}
        <div className="absolute top-4 right-8 w-24 h-6 bg-[#B8FF00]/40 rotate-[8deg]" />
        <div className="absolute bottom-4 left-12 w-20 h-5 bg-[#FFE600]/40 rotate-[-5deg]" />

        {/* Featured banner */}
        {isFeatured && (
          <div className="absolute top-0 right-0 bg-[#FFE600] border-l-[3px] border-b-[3px] border-[#1a1a2e] px-4 py-1 flex items-center gap-1">
            <Crown className="w-4 h-4 text-[#1a1a2e]" />
            <span className="font-label font-bold text-[10px] uppercase tracking-widest text-[#1a1a2e]">Featured</span>
          </div>
        )}

        <div className="flex items-center gap-6">
          {/* Polaroid Avatar */}
          <div className="relative">
            <div className="bg-card border-[3px] border-[#1a1a2e] p-2 shadow-[4px_4px_0px_#1a1a2e] rotate-[-3deg]">
              <div className="w-20 h-20 bg-white flex items-center justify-center overflow-hidden">
                {avatarPreview ? (
                  <img src={avatarPreview} alt={user.name || ''} className="w-full h-full object-cover" />
                ) : isStickerAvatar(editData.avatar || user.avatar) ? (
                  <AvatarDisplay avatar={editData.avatar || user.avatar} name={user.name} size={80} />
                ) : (user.avatar?.startsWith('http') || user.avatar?.startsWith('data:')) ? (
                  <img src={user.avatar} alt={user.name || ''} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-headline font-black text-[#1a1a2e]">{user.name?.charAt(0) || '?'}</span>
                )}
              </div>
            </div>
            {isEditing && (
              <button
                onClick={() => setShowAvatarPicker(true)}
                className="absolute -bottom-1 -right-1 w-8 h-8 bg-[#B8FF00] border-[2px] border-[#1a1a2e] flex items-center justify-center cursor-pointer shadow-[2px_2px_0px_#1a1a2e]"
              >
                <ImageIcon className="w-4 h-4 text-[#1a1a2e]" />
              </button>
            )}
          </div>

          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                {isEditing ? (
                  <input
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="text-3xl font-headline font-black text-white bg-transparent border-b-[2px] border-white/50 focus:outline-none focus:border-white pb-1 uppercase tracking-tighter"
                  />
                ) : (
                  <h1 className="text-3xl font-headline font-black text-white uppercase tracking-tighter">{user.name}</h1>
                )}
                <div className="flex items-center gap-3 mt-1">
                  {user.city && (
                    <span className="font-label text-xs text-white/90 uppercase flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {user.city}
                    </span>
                  )}
                  <span className="flex items-center gap-1 px-2 py-0.5 border-[1px] border-white/50" style={{ backgroundColor: `${auraTier.color}40` }}>
                    <AuraTierIcon className="w-3 h-3 text-white" />
                    <span className="font-label font-bold text-[10px] text-white uppercase">{auraTier.label}</span>
                  </span>
                </div>
              </div>
              {isEditing ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-2 bg-[#B8FF00] text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e]"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-3 mt-6">
          {[
            { icon: Sparkles, value: user.auraPoints || 0, label: 'Aura', color: '#FF2E97' },
            { icon: Calendar, value: user.sessionsCompleted || 0, label: 'Sessions', color: '#00D4FF' },
            { icon: Flame, value: user.dayStreak || 0, label: 'Streak', color: '#FFE600' },
            { icon: Heart, value: user.teachSkills?.length || 0, label: 'Skills', color: '#B8FF00' },
          ].map((stat, idx) => {
            const StatIcon = stat.icon
            return (
              <div key={idx} className="bg-white/20 backdrop-blur-sm border-[2px] border-white/30 p-3 text-center">
                <StatIcon className="w-5 h-5 mx-auto mb-1 text-white" />
                <div className="text-2xl font-headline font-black text-white tracking-tight">{stat.value}</div>
                <div className="font-label text-[10px] text-white/80 uppercase tracking-widest">{stat.label}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Profile Tabs */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {([
          { key: 'overview' as const, label: 'Overview', icon: Zap, color: '#FFE600' },
          { key: 'reviews' as const, label: `Reviews${totalReviews > 0 ? ` (${totalReviews})` : ''}`, icon: Star, color: '#FF2E97' },
          { key: 'blocked' as const, label: 'Blocked Users', icon: ShieldBan, color: '#999' },
        ]).map(tab => {
          const TabIcon = tab.icon
          return (
            <button
              key={tab.key}
              onClick={() => setProfileTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-2.5 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                profileTab === tab.key
                  ? 'text-white shadow-[3px_3px_0px_#1a1a2e]'
                  : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
              }`}
              style={profileTab === tab.key ? { backgroundColor: tab.color } : undefined}
            >
              <TabIcon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content: Overview */}
      {profileTab === 'overview' && (
        <>

      {/* Bio */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 mb-8">
        <h2 className="font-headline font-black text-xl uppercase tracking-tight mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#FFE600]" />
          About
        </h2>
        {isEditing ? (
          <div className="space-y-4">
            <textarea
              value={editData.bio}
              onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
              placeholder="Tell us about yourself..."
              className="w-full p-4 border-[3px] border-[#1a1a2e] font-body focus:outline-none focus:shadow-[4px_4px_0px_#FF2E97] transition-shadow"
              rows={4}
            />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-2">City</label>
                <input
                  type="text"
                  value={editData.city}
                  onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                  placeholder="Your city"
                  className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body focus:outline-none focus:shadow-[4px_4px_0px_#FF2E97] transition-shadow"
                />
              </div>
              <div>
                <label className="block font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-2">Country</label>
                <input
                  type="text"
                  value={editData.country}
                  onChange={(e) => setEditData({ ...editData, country: e.target.value })}
                  placeholder="Your country"
                  className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body focus:outline-none focus:shadow-[4px_4px_0px_#FF2E97] transition-shadow"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e] p-4">
            <p className="font-body text-[#666] italic">
              {user.bio || 'No bio added yet. Click Edit to add one!'}
            </p>
          </div>
        )}
      </div>

      {/* Skills */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-headline font-black text-xl uppercase tracking-tight">Skills</h2>
          {isEditing && (
            <button
              onClick={() => setShowAddSkillModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#FFF8F0] text-[#FF2E97] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#FF2E97]"
            >
              <Plus className="w-4 h-4" />
              Add New
            </button>
          )}
        </div>

        {/* Edit Mode Skills Selection */}
        {isEditing ? (
          <div className="space-y-6">
            <div>
              <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3 flex items-center gap-2">
                <span className="w-3 h-3 bg-[#00D4FF] border-[1px] border-[#1a1a2e]"></span>
                Skills I Can Teach
              </p>
              {skillCategories.map(category => {
                const categorySkills = skills.filter(s => s.category === category)
                if (categorySkills.length === 0) return null

                return (
                  <div key={category} className="mb-4">
                    <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-wider mb-2">{category}</p>
                    <div className="flex flex-wrap gap-2">
                      {categorySkills.map(skill => (
                        <button
                          key={skill.id}
                          onClick={() => toggleSkill(skill.name, 'teach')}
                          className={`px-3 py-1 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                            selectedTeachSkills.includes(skill.name)
                              ? 'bg-[#00D4FF] text-white shadow-[2px_2px_0px_#1a1a2e]'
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

            <div className="border-t-[2px] border-dashed border-[#1a1a2e] pt-6">
              <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3 flex items-center gap-2">
                <span className="w-3 h-3 bg-[#FF2E97] border-[1px] border-[#1a1a2e]"></span>
                Skills I Want to Learn
              </p>
              {skillCategories.map(category => {
                const categorySkills = skills.filter(s => s.category === category)
                if (categorySkills.length === 0) return null

                return (
                  <div key={category} className="mb-4">
                    <p className="font-label font-bold text-[10px] text-[#999] uppercase tracking-wider mb-2">{category}</p>
                    <div className="flex flex-wrap gap-2">
                      {categorySkills.map(skill => (
                        <button
                          key={skill.id}
                          onClick={() => toggleSkill(skill.name, 'learn')}
                          className={`px-3 py-1 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                            selectedLearnSkills.includes(skill.name)
                              ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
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
          </div>
        ) : (
          <div className="space-y-6">
            {user.teachSkills && user.teachSkills.length > 0 && (
              <div>
                <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3 flex items-center gap-2">
                  <span className="w-3 h-3 bg-[#00D4FF] border-[1px] border-[#1a1a2e]"></span>
                  Skills I Can Teach
                </p>
                <div className="flex flex-wrap gap-2">
                  {user.teachSkills.map((ts: any) => (
                    <span
                      key={ts.id}
                      className="px-3 py-1 bg-[#00D4FF] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]"
                    >
                      {ts.skill.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user.learnSkills && user.learnSkills.length > 0 && (
              <div>
                <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3 flex items-center gap-2">
                  <span className="w-3 h-3 bg-[#FF2E97] border-[1px] border-[#1a1a2e]"></span>
                  Skills I Want to Learn
                </p>
                <div className="flex flex-wrap gap-2">
                  {user.learnSkills.map((ls: any) => (
                    <span
                      key={ls.id}
                      className="px-3 py-1 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]"
                    >
                      {ls.skill.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(!user.teachSkills || user.teachSkills.length === 0) &&
             (!user.learnSkills || user.learnSkills.length === 0) && (
              <div className="text-center py-6">
                <p className="font-body text-[#666] mb-4">No skills added yet</p>
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-3 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                >
                  Add Your Skills
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Badge Sticker Collection */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6">
        <h2 className="font-headline font-black text-xl uppercase tracking-tight mb-6 flex items-center gap-2">
          <Star className="w-5 h-5 text-[#FFE600]" />
          Sticker Collection
        </h2>

        {/* Built-in achievements */}
        <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Achievements</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 mb-6">
          {[
            { icon: Star, label: 'Newcomer', desc: 'Joined Seekho', unlocked: true, color: '#FF2E97', rotation: '-2deg' },
            { icon: Award, label: 'First Session', desc: 'Complete a session', unlocked: (user.sessionsCompleted || 0) >= 1, color: '#B8FF00', rotation: '1deg' },
            { icon: Flame, label: 'On Fire', desc: '7 day streak', unlocked: (user.dayStreak || 0) >= 7, color: '#FFE600', rotation: '-1deg' },
          ].map((achievement, idx) => {
            const AchIcon = achievement.icon
            return (
              <div
                key={idx}
                className={`border-[3px] border-[#1a1a2e] p-4 text-center transition-all ${
                  achievement.unlocked
                    ? 'bg-[#FFF8F0] shadow-[3px_3px_0px_#1a1a2e]'
                    : 'bg-gray-50 opacity-40'
                }`}
                style={{ transform: `rotate(${achievement.rotation})` }}
              >
                <div
                  className="w-12 h-12 mx-auto mb-2 border-[2px] border-[#1a1a2e] flex items-center justify-center"
                  style={{ backgroundColor: achievement.unlocked ? achievement.color : '#e0e0e0' }}
                >
                  <AchIcon className="w-6 h-6 text-[#1a1a2e]" />
                </div>
                <div className="font-headline font-bold text-sm uppercase tracking-tight">{achievement.label}</div>
                <div className="font-label text-[10px] text-[#999] uppercase">{achievement.desc}</div>
              </div>
            )
          })}
        </div>

        {/* Claimed badge stickers */}
        <p className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999] mb-3">Earned Badges</p>
        {claimedBadgeKeys.length === 0 ? (
          <div className="text-center py-6 bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e]">
            <p className="font-body text-sm text-[#666]">no badge stickers yet — claim some in the reward shop!</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
            {claimedBadgeKeys.map((key, idx) => {
              const sticker = getSticker(key)
              if (!sticker) return null
              const rotations = ['-2deg', '1deg', '-1deg', '2deg']
              return (
                <div
                  key={key}
                  className="border-[3px] border-[#1a1a2e] p-3 text-center bg-[#FFF8F0] shadow-[3px_3px_0px_#1a1a2e] transition-all hover:shadow-[5px_5px_0px_#1a1a2e] hover:translate-x-[-1px] hover:translate-y-[-1px]"
                  style={{ transform: `rotate(${rotations[idx % rotations.length]})` }}
                >
                  <div className="w-14 h-14 mx-auto mb-2" dangerouslySetInnerHTML={{ __html: sticker.svg }} />
                  <div className="font-headline font-bold text-xs uppercase tracking-tight">{sticker.label}</div>
                </div>
              )
            })}
          </div>
        )}
      </div>

        </>
      )}

      {/* Tab Content: Reviews */}
      {profileTab === 'reviews' && (
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#FF2E97] p-6 relative">
          {/* Washi tape decoration */}
          <div className="absolute -top-3 left-8 w-24 h-6 opacity-70 rotate-[-3deg]" style={{
            background: 'repeating-linear-gradient(45deg, #FFE600, #FFE600 4px, #FFF0A0 4px, #FFF0A0 8px)'
          }} />

          <h2 className="font-headline font-black text-xl uppercase tracking-tight mb-6 flex items-center gap-2">
            <Star className="w-5 h-5 text-[#FFE600]" />
            Reviews
          </h2>

          {/* Average Rating Summary */}
          {totalReviews > 0 && (
            <div className="flex items-center gap-4 mb-6 p-4 bg-[#FFF8F0] border-[2px] border-dashed border-[#FFE600]">
              <div className="text-center">
                <div className="text-4xl font-headline font-black tracking-tight text-[#1a1a2e]">
                  {averageRating.toFixed(1)}
                </div>
                <StarRating rating={Math.round(averageRating)} size="md" />
              </div>
              <div className="border-l-[2px] border-dashed border-[#FFE600] pl-4">
                <span className="px-3 py-1 bg-[#FF2E97] text-white font-label font-bold text-[10px] uppercase border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] rotate-[-2deg] inline-block">
                  {totalReviews} {totalReviews === 1 ? 'Review' : 'Reviews'}
                </span>
                <p className="font-body text-sm text-[#666] mt-2">
                  {averageRating >= 4.5 ? 'absolute slay bestie!!' :
                   averageRating >= 3.5 ? 'doing great rn!' :
                   averageRating >= 2.5 ? 'not bad, keep going!' :
                   'room to grow bestie'}
                </p>
              </div>
            </div>
          )}

          {/* Reviews Loading */}
          {reviewsLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-[#FF2E97] animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-3 h-3 bg-[#FFE600] animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-3 h-3 bg-[#B8FF00] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!reviewsLoading && totalReviews === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-[#FFE600] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[-5deg]">
                <MessageSquare className="w-8 h-8 text-[#1a1a2e]" />
              </div>
              <h3 className="text-xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">
                No Reviews Yet
              </h3>
              <p className="font-body text-[#666]">
                Complete sessions to get reviewed! ur first review is coming bestie
              </p>
            </div>
          )}

          {/* Review Cards */}
          {!reviewsLoading && reviews.length > 0 && (
            <div className="space-y-4">
              {reviews.map((review, idx) => {
                const rotations = ['-1deg', '0.5deg', '-0.5deg', '1deg', '0deg']
                const rotation = rotations[idx % rotations.length]
                return (
                  <div
                    key={review.id}
                    className="bg-[#FFF8F0] border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#C8A2FF] p-5 transition-all hover:shadow-[6px_6px_0px_#C8A2FF] hover:translate-x-[-1px] hover:translate-y-[-1px]"
                    style={{ transform: `rotate(${rotation})` }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {/* Reviewer avatar */}
                        <div className="w-10 h-10 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] border-[2px] border-[#1a1a2e] flex items-center justify-center text-white font-headline font-bold text-sm overflow-hidden">
                          {review.reviewer.avatar?.startsWith('http') ? (
                            <img src={review.reviewer.avatar} alt={review.reviewer.name || ''} className="w-full h-full object-cover" />
                          ) : (
                            review.reviewer.name?.charAt(0) || '?'
                          )}
                        </div>
                        <div>
                          <span className="font-headline font-bold text-sm uppercase tracking-tight block">
                            {review.reviewer.name || 'Anonymous'}
                          </span>
                          <span className="font-label text-[10px] text-[#999] uppercase tracking-widest">
                            {review.createdAt ? format(new Date(review.createdAt), 'MMM d, yyyy') : ''}
                          </span>
                        </div>
                      </div>
                      {/* Rating sticker */}
                      <div className="px-3 py-1 bg-[#FFE600] font-label font-bold text-[10px] uppercase border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] rotate-[3deg]">
                        {review.rating}/5
                      </div>
                    </div>
                    <div className="mb-2">
                      <StarRating rating={review.rating} size="sm" />
                    </div>
                    {(review.comment || review.reviewText) && (
                      <div className="bg-white border-[2px] border-dashed border-[#C8A2FF] p-3 mt-2">
                        <p className="font-body text-sm text-[#666] italic">
                          &ldquo;{review.comment || review.reviewText}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Blocked Users */}
      {profileTab === 'blocked' && (
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6">
          <h2 className="font-headline font-black text-xl uppercase tracking-tight mb-6 flex items-center gap-2">
            <ShieldBan className="w-5 h-5 text-[#999]" />
            Blocked Users
          </h2>

          {/* Loading */}
          {blockedLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-[#FF2E97] animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-3 h-3 bg-[#00D4FF] animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-3 h-3 bg-[#B8FF00] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!blockedLoading && blockedUsers.length === 0 && (
            <div className="text-center py-12 bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e]">
              <div className="w-16 h-16 bg-[#B8FF00] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[3deg]">
                <UserX className="w-8 h-8 text-[#1a1a2e]" />
              </div>
              <h3 className="text-xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">
                No Blocked Users
              </h3>
              <p className="font-body text-[#666]">
                u haven&apos;t blocked anyone. good vibes only!
              </p>
            </div>
          )}

          {/* Blocked Users List */}
          {!blockedLoading && blockedUsers.length > 0 && (
            <div className="space-y-3">
              {blockedUsers.map(blockedUser => (
                <div
                  key={blockedUser.id}
                  className="flex items-center justify-between p-4 bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-[#999] to-[#ccc] border-[2px] border-[#1a1a2e] flex items-center justify-center text-white font-headline font-bold text-sm overflow-hidden opacity-60">
                      {blockedUser.avatar?.startsWith('http') ? (
                        <img src={blockedUser.avatar} alt={blockedUser.name || ''} className="w-full h-full object-cover grayscale" />
                      ) : (
                        blockedUser.name?.charAt(0) || '?'
                      )}
                    </div>
                    <div>
                      <span className="font-headline font-bold text-sm uppercase tracking-tight block text-[#666]">
                        {blockedUser.name || 'Unknown User'}
                      </span>
                      <span className="font-label text-[10px] text-[#999] uppercase tracking-widest flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Blocked
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleUnblock(blockedUser.id)}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] hover:bg-[#B8FF00] hover:shadow-[2px_2px_0px_#1a1a2e] transition-all"
                  >
                    <UserX className="w-4 h-4" />
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
