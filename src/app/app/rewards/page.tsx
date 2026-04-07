'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Gift, Sparkles, Star, Trophy, Crown, Zap, Lock, Check } from 'lucide-react'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { BADGE_STICKERS, getSticker, isStickerAvatar as isSticker } from '@/lib/stickers'

export default function RewardsPage() {
  const { user, updateUser } = useAuth()
  const [rewards, setRewards] = useState<api.Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState<'success' | 'error'>('success')
  const [claimedIds, setClaimedIds] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'stickers' | 'physical'>('stickers')

  useEffect(() => {
    loadRewards()
  }, [])

  const loadRewards = async () => {
    try {
      const [data, claimed] = await Promise.all([
        api.getRewards(),
        api.getMyClaimedRewards()
      ])
      setRewards(data)
      setClaimedIds(new Set(claimed))
    } catch (error) {
      console.error('Error loading rewards:', error)
    } finally {
      setLoading(false)
    }
  }

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message)
    setToastType(type)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleClaim = async (rewardId: string) => {
    if (!user) return
    setClaimingId(rewardId)
    try {
      await api.claimReward(rewardId)
      setClaimedIds(prev => new Set(prev).add(rewardId))
      const freshUser = await api.getCurrentUser()
      updateUser(freshUser)
      showNotification('reward claimed!! ur aura is immaculate rn', 'success')
    } catch (error: any) {
      const msg = error.message || 'Failed to claim reward'
      if (msg.includes('already claimed')) {
        showNotification('u already got this one bestie', 'error')
        setClaimedIds(prev => new Set(prev).add(rewardId))
      } else if (msg.includes('INSUFFICIENT_AURA') || msg.includes('Not enough')) {
        showNotification('not enough aura yet! keep swapping', 'error')
      } else {
        showNotification('something went wrong, try again', 'error')
      }
    } finally {
      setClaimingId(null)
    }
  }

  // Split rewards into stickers and physical
  const stickerRewards = rewards.filter(r => r.icon.startsWith('sticker:'))
  const physicalRewards = rewards.filter(r => !r.icon.startsWith('sticker:'))

  const colorCycle = ['#FF2E97', '#00D4FF', '#B8FF00', '#FFE600', '#C8A2FF', '#FF6B6B']

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#FFE600] text-[#1a1a2e] px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Rewards
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Reward Shop</h1>
        </div>
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#FFE600] p-6 mb-8 animate-pulse">
          <div className="h-8 bg-gray-100 w-1/3 mb-2" />
          <div className="h-4 bg-gray-100 w-1/2" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#e0e0e0] p-6 animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gray-100 border-[2px] border-gray-200" />
                <div className="flex-1">
                  <div className="h-5 bg-gray-100 w-2/3 mb-2" />
                  <div className="h-3 bg-gray-100 w-full" />
                </div>
              </div>
              <div className="h-10 bg-gray-100 w-full" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const aura = user?.auraPoints || 0

  return (
    <div className="max-w-4xl mx-auto">
      {/* Toast */}
      {showToast && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          className={`fixed top-6 right-6 z-50 bg-card border-[3px] border-[#1a1a2e] px-6 py-4 flex items-center gap-3 ${
            toastType === 'success'
              ? 'shadow-[6px_6px_0px_#B8FF00]'
              : 'shadow-[6px_6px_0px_#FF2E97]'
          }`}
        >
          <span className={`w-6 h-6 border-[2px] border-[#1a1a2e] flex items-center justify-center font-black text-xs ${
            toastType === 'success' ? 'bg-[#B8FF00]' : 'bg-[#FF2E97] text-white'
          }`}>
            {toastType === 'success' ? '✓' : '!'}
          </span>
          <span className="font-label font-bold text-sm uppercase tracking-wider">{toastMessage}</span>
        </motion.div>
      )}

      {/* Header */}
      <div className="mb-8">
        <span className="inline-block bg-[#FFE600] text-[#1a1a2e] px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
          Rewards
        </span>
        <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Reward Shop</h1>
        <p className="font-body text-[#666] mt-1">spend ur aura on something nice bestie</p>
      </div>

      {/* Aura Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 mb-8 relative overflow-hidden"
      >
        <div className="absolute top-3 right-6 w-20 h-5 bg-[#FFE600]/40 rotate-[6deg]" />
        <div className="absolute bottom-3 left-8 w-16 h-4 bg-[#B8FF00]/40 rotate-[-4deg]" />
        <div className="flex items-center justify-between relative z-10">
          <div>
            <p className="font-label font-bold text-[10px] uppercase tracking-widest text-white/80 mb-1">Your Aura Balance</p>
            <div className="flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-[#FFE600]" />
              <span className="text-5xl font-headline font-black text-white tracking-tight">{aura}</span>
            </div>
            <p className="font-body text-sm text-white/70 mt-1">keep swapping to earn more aura</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm border-[2px] border-white/30 p-4 text-center">
            <Trophy className="w-8 h-8 mx-auto mb-1 text-[#FFE600]" />
            <p className="font-label font-bold text-[10px] text-white uppercase tracking-widest">
              {aura >= 500 ? 'Legend' : aura >= 200 ? 'Pro' : aura >= 100 ? 'Rising' : 'Newcomer'}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Tab Switcher */}
      <div className="flex gap-3 mb-8">
        <button
          onClick={() => setActiveTab('stickers')}
          className={`flex items-center gap-2 px-6 py-3 font-label font-bold text-xs uppercase tracking-wider border-[3px] border-[#1a1a2e] transition-all ${
            activeTab === 'stickers'
              ? 'bg-[#FF2E97] text-white shadow-[4px_4px_0px_#1a1a2e]'
              : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
          }`}
        >
          <Star className="w-4 h-4" />
          Digital Stickers
          {stickerRewards.length > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-[#FFE600] text-[#1a1a2e] text-[10px] border-[1px] border-[#1a1a2e]">
              {stickerRewards.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('physical')}
          className={`flex items-center gap-2 px-6 py-3 font-label font-bold text-xs uppercase tracking-wider border-[3px] border-[#1a1a2e] transition-all ${
            activeTab === 'physical'
              ? 'bg-[#00D4FF] text-white shadow-[4px_4px_0px_#1a1a2e]'
              : 'bg-white text-[#1a1a2e] hover:bg-[#E6FAFF]'
          }`}
        >
          <Gift className="w-4 h-4" />
          Physical Rewards
          {physicalRewards.length > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-[#FFE600] text-[#1a1a2e] text-[10px] border-[1px] border-[#1a1a2e]">
              {physicalRewards.length}
            </span>
          )}
        </button>
      </div>

      {/* Sticker Rewards Tab */}
      {activeTab === 'stickers' && (
        <>
          {stickerRewards.length === 0 ? (
            <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
              <div className="w-16 h-16 bg-[#FF2E97] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[-5deg]">
                <Star className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">No Stickers Yet</h2>
              <p className="font-body text-[#666]">sticker rewards are coming soon bestie</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              {stickerRewards.map((reward, index) => {
                const stickerKey = reward.icon.replace('sticker:', '')
                const sticker = getSticker(stickerKey)
                const canAfford = aura >= reward.cost
                const isClaimed = claimedIds.has(reward.id)
                const isClaiming = claimingId === reward.id
                const rotation = index % 3 === 0 ? -2 : index % 3 === 1 ? 1 : -1

                return (
                  <motion.div
                    key={reward.id}
                    initial={{ opacity: 0, y: 30, rotate: rotation }}
                    animate={{ opacity: 1, y: 0, rotate: rotation }}
                    transition={{ delay: index * 0.08, type: 'spring', stiffness: 300, damping: 20 }}
                    whileHover={{ y: -6, rotate: 0, scale: 1.02 }}
                    className={`bg-card border-[3px] border-[#1a1a2e] shadow-[5px_5px_0px_#1a1a2e] p-5 relative overflow-hidden text-center transition-shadow hover:shadow-[7px_7px_0px_#1a1a2e] ${
                      !canAfford && !isClaimed ? 'opacity-60' : ''
                    }`}
                  >
                    {/* Claimed ribbon */}
                    {isClaimed && (
                      <div className="absolute top-2 right-2 bg-[#B8FF00] border-[2px] border-[#1a1a2e] px-2 py-0.5 rotate-[6deg] z-10">
                        <span className="font-label font-bold text-[9px] uppercase tracking-widest text-[#1a1a2e]">Owned</span>
                      </div>
                    )}

                    {/* Sticker SVG */}
                    <div className="mx-auto mb-3 w-[72px] h-[72px]">
                      {sticker ? (
                        <div dangerouslySetInnerHTML={{ __html: sticker.svg }} className="w-full h-full" />
                      ) : (
                        <div className="w-full h-full bg-gray-100 border-[2px] border-gray-200 flex items-center justify-center text-2xl">
                          {reward.icon}
                        </div>
                      )}
                    </div>

                    <h3 className="font-headline font-black text-sm uppercase tracking-tight text-[#1a1a2e] leading-tight mb-1">
                      {reward.name}
                    </h3>
                    <p className="font-body text-xs text-[#666] mb-4">{reward.description}</p>

                    {/* Cost + Claim */}
                    <div className="border-t-[2px] border-dashed border-[#1a1a2e] pt-3">
                      <div className="flex items-center justify-center gap-1 mb-3">
                        <Sparkles className="w-3.5 h-3.5" style={{ color: sticker?.color || '#FF2E97' }} />
                        <span className="font-headline font-black text-lg tracking-tight" style={{ color: sticker?.color || '#FF2E97' }}>
                          {reward.cost}
                        </span>
                        <span className="font-label font-bold text-[9px] uppercase tracking-widest text-[#999]">Aura</span>
                      </div>

                      {isClaimed ? (
                        <div className="flex items-center justify-center gap-1 px-4 py-2 bg-[#B8FF00] text-[#1a1a2e] font-label font-bold text-[10px] uppercase tracking-wider border-[2px] border-[#1a1a2e]">
                          <Check className="w-3.5 h-3.5" />
                          Claimed
                        </div>
                      ) : (
                        <button
                          onClick={() => handleClaim(reward.id)}
                          disabled={!canAfford || isClaiming}
                          className={`w-full flex items-center justify-center gap-1 px-4 py-2 font-label font-bold text-[10px] uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                            canAfford
                              ? 'bg-[#1a1a2e] text-white shadow-[3px_3px_0px] hover:shadow-[1px_1px_0px] hover:translate-x-[2px] hover:translate-y-[2px]'
                              : 'bg-gray-100 text-[#999] cursor-not-allowed'
                          }`}
                          style={canAfford ? { boxShadow: `3px 3px 0px ${sticker?.color || '#FF2E97'}` } : undefined}
                        >
                          {isClaiming ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full" />
                              Claiming...
                            </>
                          ) : !canAfford ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              Need {reward.cost - aura} More
                            </>
                          ) : (
                            <>
                              <Gift className="w-3.5 h-3.5" />
                              Claim Sticker
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Physical Rewards Tab */}
      {activeTab === 'physical' && (
        <>
          {physicalRewards.length === 0 ? (
            <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
              <div className="w-16 h-16 bg-[#FFE600] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[-5deg]">
                <Gift className="w-8 h-8 text-[#1a1a2e]" />
              </div>
              <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">No Rewards Yet</h2>
              <p className="font-body text-[#666]">rewards are coming soon bestie, stay tuned</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {physicalRewards.map((reward, index) => {
                const color = colorCycle[index % colorCycle.length]
                const canAfford = aura >= reward.cost
                const isClaimed = claimedIds.has(reward.id)
                const isClaiming = claimingId === reward.id

                return (
                  <motion.div
                    key={reward.id}
                    initial={{ opacity: 0, y: 30, rotate: index % 2 === 0 ? -1 : 1 }}
                    animate={{ opacity: 1, y: 0, rotate: index % 2 === 0 ? -1 : 1 }}
                    transition={{ delay: index * 0.1, type: 'spring', stiffness: 300, damping: 20 }}
                    whileHover={{ y: -4, rotate: 0 }}
                    className={`bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 relative overflow-hidden transition-shadow hover:shadow-[8px_8px_0px_#1a1a2e] ${
                      !canAfford && !isClaimed ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="absolute top-0 left-0 right-0 h-2" style={{ backgroundColor: color }} />
                    <div className="flex items-start gap-4 mt-2">
                      <div
                        className="w-14 h-14 border-[3px] border-[#1a1a2e] flex items-center justify-center text-2xl flex-shrink-0 shadow-[2px_2px_0px_#1a1a2e]"
                        style={{ backgroundColor: `${color}30` }}
                      >
                        {reward.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-headline font-black text-lg uppercase tracking-tight text-[#1a1a2e] leading-tight">
                          {reward.name}
                        </h3>
                        <p className="font-body text-sm text-[#666] mt-1">{reward.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-5 pt-4 border-t-[2px] border-dashed border-[#1a1a2e]">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4" style={{ color }} />
                        <span className="font-headline font-black text-xl tracking-tight" style={{ color }}>
                          {reward.cost}
                        </span>
                        <span className="font-label font-bold text-[10px] uppercase tracking-widest text-[#999]">Aura</span>
                      </div>

                      {isClaimed ? (
                        <div className="flex items-center gap-2 px-5 py-2 bg-[#B8FF00] text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e]">
                          <Check className="w-4 h-4" />
                          Claimed
                        </div>
                      ) : (
                        <button
                          onClick={() => handleClaim(reward.id)}
                          disabled={!canAfford || isClaiming}
                          className={`flex items-center gap-2 px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
                            canAfford
                              ? 'bg-[#1a1a2e] text-white shadow-[3px_3px_0px] hover:shadow-[1px_1px_0px] hover:translate-x-[2px] hover:translate-y-[2px]'
                              : 'bg-gray-100 text-[#999] cursor-not-allowed'
                          }`}
                          style={canAfford ? { boxShadow: `3px 3px 0px ${color}` } : undefined}
                        >
                          {isClaiming ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
                              Claiming...
                            </>
                          ) : !canAfford ? (
                            <>
                              <Lock className="w-4 h-4" />
                              Need {reward.cost - aura} More
                            </>
                          ) : (
                            <>
                              <Gift className="w-4 h-4" />
                              Claim
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Tips section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 bg-[#FFF0F5] border-[3px] border-[#FF2E97] border-dashed p-6"
      >
        <h3 className="font-headline font-black text-lg uppercase tracking-tight text-[#FF2E97] mb-3 flex items-center gap-2">
          <Star className="w-5 h-5" />
          How to Earn Aura
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { emoji: '🤝', text: 'Complete skill swap sessions', aura: '+50' },
            { emoji: '🔥', text: 'Maintain ur daily streak', aura: '+10/day' },
            { emoji: '⭐', text: 'Get 5-star reviews from others', aura: '+25' },
          ].map((tip, i) => (
            <div key={i} className="flex items-center gap-3 bg-white border-[2px] border-[#1a1a2e] p-3">
              <span className="text-2xl">{tip.emoji}</span>
              <div>
                <p className="font-body text-sm text-[#1a1a2e]">{tip.text}</p>
                <span className="font-label font-bold text-[10px] text-[#FF2E97] uppercase">{tip.aura} aura</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
