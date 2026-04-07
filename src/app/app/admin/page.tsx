'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Shield, Users, MessageCircle, Calendar, Award,
  Search, Trash2, RefreshCcw, Crown, Ban,
  ChevronRight, BarChart3, Globe
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { getSuperadminData, superadminAction } from '@/lib/api'

type Section = 'overview' | 'users' | 'groups'

export default function SuperAdminPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [section, setSection] = useState<Section>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<any>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const result = await getSuperadminData(section, { search: searchQuery || undefined })
      setData(result)
    } catch (err: any) {
      setError(err.message)
      if (err.message.includes('denied')) router.push('/app')
    } finally {
      setLoading(false)
    }
  }, [section, searchQuery, router])

  useEffect(() => { fetchData() }, [fetchData])

  const handleAction = async (action: string, targetId: string, actionData?: any) => {
    const confirmMsg = {
      ban_user: 'Invalidate all sessions for this user?',
      set_superadmin: actionData?.isSuperadmin ? 'Grant superadmin access?' : 'Revoke superadmin access?',
      delete_group: 'Deactivate this group?',
      restore_group: 'Restore this group?',
    }[action]

    if (confirmMsg && !confirm(confirmMsg)) return

    try {
      await superadminAction(action, targetId, actionData)
      fetchData()
    } catch (err: any) {
      alert(err.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#1a1a2e] text-white p-6 border-[3px] border-[#FF2E97] shadow-[4px_4px_0px_#FF2E97]">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="text-[#FF2E97]" size={28} />
          <h1 className="font-headline font-black text-3xl uppercase tracking-tighter">
            Super<span className="text-[#FF2E97]">Admin</span>
          </h1>
        </div>
        <p className="font-body text-sm text-white/60">Full control over the entire platform</p>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2">
        {([
          { key: 'overview' as Section, label: '📊 Overview', icon: BarChart3 },
          { key: 'users' as Section, label: '👥 Users', icon: Users },
          { key: 'groups' as Section, label: '🌍 Groups', icon: Globe },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setSection(tab.key); setSearchQuery('') }}
            className={`px-4 py-2 font-label font-bold text-sm uppercase tracking-wider border-[3px] border-[#1a1a2e] transition-all ${
              section === tab.key
                ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
                : 'bg-card hover:bg-[#FFF0F5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-[3px] border-red-400 font-body text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-card border-[3px] border-[#1a1a2e] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Overview */}
          {section === 'overview' && data?.stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: data.stats.totalUsers, color: '#FF2E97', icon: Users },
                  { label: 'Total Groups', value: data.stats.totalGroups, color: '#B8FF00', icon: Globe },
                  { label: 'Total Sessions', value: data.stats.totalSessions, color: '#00D4FF', icon: Calendar },
                  { label: 'Total Posts', value: data.stats.totalPosts, color: '#FFE600', icon: MessageCircle },
                ].map((stat) => {
                  const Icon = stat.icon
                  return (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-card border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] p-4 text-center"
                    >
                      <Icon size={24} className="mx-auto mb-2" style={{ color: stat.color }} />
                      <div className="font-headline font-black text-2xl">{stat.value}</div>
                      <div className="font-label text-[10px] uppercase text-[#999]">{stat.label}</div>
                    </motion.div>
                  )
                })}
              </div>

              <div className="bg-card border-[3px] border-[#1a1a2e] p-4">
                <h3 className="font-label font-bold text-sm uppercase mb-3">Recent Signups</h3>
                <div className="divide-y divide-[#eee]">
                  {data.recentUsers?.map((u: any) => (
                    <div key={u.id} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`}
                          alt=""
                          className="w-8 h-8 rounded-full border border-[#1a1a2e]"
                        />
                        <div>
                          <span className="font-label font-bold text-sm">{u.name || 'No name'}</span>
                          <span className="block text-[10px] font-label text-[#999]">{u.email}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {u.isSuperadmin && (
                          <span className="px-2 py-0.5 bg-[#FF2E97] text-white text-[9px] font-label font-bold uppercase">
                            SUPER
                          </span>
                        )}
                        <span className="text-[10px] font-label text-[#999]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Users Management */}
          {section === 'users' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="search users by name or email..."
                  className="w-full pl-10 pr-4 py-2.5 bg-card border-[3px] border-[#1a1a2e] font-body text-sm focus:outline-none focus:shadow-[3px_3px_0px_#FF2E97]"
                />
              </div>

              <div className="bg-card border-[3px] border-[#1a1a2e] divide-y divide-[#eee]">
                {data?.users?.map((u: any) => (
                  <div key={u.id} className="flex items-center justify-between p-3 hover:bg-[#FFF0F5]/50">
                    <div className="flex items-center gap-3">
                      <img
                        src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`}
                        alt=""
                        className="w-9 h-9 rounded-full border-[2px] border-[#1a1a2e]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-label font-bold text-sm">{u.name || 'No name'}</span>
                          {u.isSuperadmin && (
                            <span className="px-1.5 py-0.5 bg-[#FF2E97] text-white text-[8px] font-label font-bold uppercase">
                              SUPER
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-label text-[#999]">{u.email}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-label text-[#00D4FF] font-bold">
                        <Award size={12} className="inline mr-1" />{u.auraPoints || 0}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleAction('set_superadmin', u.id, { isSuperadmin: !u.isSuperadmin })}
                          className={`p-1.5 border transition-colors ${
                            u.isSuperadmin
                              ? 'bg-[#FF2E97] border-[#FF2E97] text-white'
                              : 'bg-card border-[#ddd] text-[#999] hover:border-[#FF2E97]'
                          }`}
                          title={u.isSuperadmin ? 'Revoke superadmin' : 'Grant superadmin'}
                        >
                          <Crown size={12} />
                        </button>
                        <button
                          onClick={() => handleAction('ban_user', u.id)}
                          className="p-1.5 bg-card border border-[#ddd] text-[#999] hover:border-red-400 hover:text-red-500 transition-colors"
                          title="Invalidate sessions"
                        >
                          <Ban size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {data?.users?.length === 0 && (
                  <div className="text-center py-8 font-body text-sm text-[#999]">No users found</div>
                )}
              </div>
              {data?.total > 0 && (
                <div className="text-center font-label text-xs text-[#999]">
                  Showing {data.users?.length} of {data.total} users
                </div>
              )}
            </div>
          )}

          {/* Groups Management */}
          {section === 'groups' && (
            <div className="space-y-4">
              <div className="bg-card border-[3px] border-[#1a1a2e] divide-y divide-[#eee]">
                {data?.groups?.map((g: any) => (
                  <div key={g.id} className={`flex items-center justify-between p-3 ${!g.isActive ? 'opacity-50' : ''}`}>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 flex items-center justify-center text-lg border-[2px] border-[#1a1a2e]"
                        style={{ backgroundColor: g.isActive ? '#FFF0F5' : '#eee' }}
                      >
                        {g.category === 'coding' ? '💻' : g.category === 'design' ? '🎨' : '✨'}
                      </div>
                      <div>
                        <span className="font-label font-bold text-sm">{g.name}</span>
                        <span className="block text-[10px] font-label text-[#999]">
                          {g.memberCount} members · {g.postCount} posts · by {g.creator?.name || 'unknown'}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {g.isActive ? (
                        <button
                          onClick={() => handleAction('delete_group', g.id)}
                          className="px-3 py-1 bg-card font-label font-bold text-[10px] uppercase border border-red-300 text-red-500 hover:bg-red-50"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleAction('restore_group', g.id)}
                          className="px-3 py-1 bg-card font-label font-bold text-[10px] uppercase border border-[#B8FF00] text-[#666] hover:bg-[#B8FF00]/20"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {data?.groups?.length === 0 && (
                  <div className="text-center py-8 font-body text-sm text-[#999]">No groups found</div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
