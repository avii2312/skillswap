'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Users, MessageCircle, Calendar, Heart, Send,
  Pin, Trash2, Crown, Shield, Star, MoreVertical,
  Clock, MapPin, Video, Globe, Lock, Settings,
  ChevronDown, Plus, UserPlus, UserMinus, Edit3,
  Pencil, X, Check, VolumeX, Volume2
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import {
  getCommunity, getGroupPosts, createGroupPost, deleteGroupPost,
  pinGroupPost, togglePostLike, getPostComments, createPostComment,
  deletePostComment, getGroupMembers, updateMemberRole, kickMember,
  getGroupEvents, createGroupEvent, rsvpEvent, joinCommunity,
  leaveCommunity, getJoinRequests, handleJoinRequest, getEventAttendees,
  editGroupEvent, deleteGroupEvent, editGroupPost, muteGroupMember,
} from '@/lib/api'

const ROLE_BADGES: Record<string, { icon: any; color: string; label: string }> = {
  owner: { icon: Crown, color: '#FFE600', label: 'Owner' },
  admin: { icon: Star, color: '#FF2E97', label: 'Admin' },
  moderator: { icon: Shield, color: '#00D4FF', label: 'Mod' },
  member: { icon: Users, color: '#999', label: 'Member' },
}

type Tab = 'feed' | 'members' | 'events'

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuth()

  const [group, setGroup] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('feed')

  // Feed state
  const [posts, setPosts] = useState<any[]>([])
  const [postsTotal, setPostsTotal] = useState(0)
  const [newPost, setNewPost] = useState('')
  const [posting, setPosting] = useState(false)
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({})
  const [comments, setComments] = useState<Record<string, any[]>>({})
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})

  // Members state
  const [members, setMembers] = useState<any[]>([])
  const [joinRequests, setJoinRequests] = useState<any[]>([])
  const [roleModal, setRoleModal] = useState<{ memberId: string; userId: string; currentRole: string } | null>(null)
  const [customTitleInput, setCustomTitleInput] = useState('')
  const [selectedNewRole, setSelectedNewRole] = useState('')

  // Events state
  const [events, setEvents] = useState<any[]>([])
  const [showEventForm, setShowEventForm] = useState(false)
  const [eventForm, setEventForm] = useState({ title: '', description: '', eventType: 'online', location: '', meetLink: '', startsAt: '', endsAt: '', capacity: '' })

  // Event edit state
  const [editingEventId, setEditingEventId] = useState<string | null>(null)
  const [editEventForm, setEditEventForm] = useState({ title: '', description: '', eventType: '', location: '', meetLink: '', startsAt: '', endsAt: '', capacity: '' })

  // Post edit state
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [editPostContent, setEditPostContent] = useState('')

  // Mute member state
  const [muteModal, setMuteModal] = useState<{ userId: string; userName: string } | null>(null)
  const [muteDuration, setMuteDuration] = useState<number>(60)

  const myRole = group?.group?.myRole

  const fetchGroup = useCallback(async () => {
    try {
      const data = await getCommunity(id)
      setGroup(data)
    } catch {
      router.push('/app/community')
    } finally {
      setLoading(false)
    }
  }, [id, router])

  const fetchPosts = useCallback(async () => {
    try {
      const data = await getGroupPosts(id)
      setPosts(data.posts)
      setPostsTotal(data.total)
    } catch (err) { console.error(err) }
  }, [id])

  const fetchMembers = useCallback(async () => {
    try {
      const data = await getGroupMembers(id)
      setMembers(data.members)
      // Fetch join requests if moderator+
      if (['owner', 'admin', 'moderator'].includes(myRole)) {
        try {
          const reqData = await getJoinRequests(id)
          setJoinRequests(reqData.requests || [])
        } catch {}
      }
    } catch (err) { console.error(err) }
  }, [id, myRole])

  const fetchEvents = useCallback(async () => {
    try {
      const data = await getGroupEvents(id)
      setEvents(data.events)
    } catch (err) { console.error(err) }
  }, [id])

  useEffect(() => { fetchGroup() }, [fetchGroup])

  useEffect(() => {
    if (!group) return
    if (activeTab === 'feed') fetchPosts()
    else if (activeTab === 'members') fetchMembers()
    else if (activeTab === 'events') fetchEvents()
  }, [activeTab, group, fetchPosts, fetchMembers, fetchEvents])

  // Handlers
  const handleCreatePost = async () => {
    if (!newPost.trim()) return
    try {
      setPosting(true)
      const { post } = await createGroupPost(id, newPost)
      setPosts([post, ...posts])
      setNewPost('')
    } catch (err: any) { alert(err.message) }
    finally { setPosting(false) }
  }

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Delete this post?')) return
    try {
      await deleteGroupPost(id, postId)
      setPosts(posts.filter(p => p.id !== postId))
    } catch (err: any) { alert(err.message) }
  }

  const handlePinPost = async (postId: string, isPinned: boolean) => {
    try {
      await pinGroupPost(id, postId, !isPinned)
      setPosts(posts.map(p => p.id === postId ? { ...p, isPinned: !isPinned } : p))
    } catch (err: any) { alert(err.message) }
  }

  const handleLike = async (postId: string) => {
    try {
      const { liked, likeCount } = await togglePostLike(id, postId)
      setPosts(posts.map(p => p.id === postId ? { ...p, isLiked: liked, likeCount } : p))
    } catch (err: any) { alert(err.message) }
  }

  const toggleComments = async (postId: string) => {
    const isOpen = expandedComments[postId]
    setExpandedComments({ ...expandedComments, [postId]: !isOpen })
    if (!isOpen && !comments[postId]) {
      try {
        const data = await getPostComments(id, postId)
        setComments({ ...comments, [postId]: data.comments })
      } catch {}
    }
  }

  const handleComment = async (postId: string) => {
    const content = commentInputs[postId]?.trim()
    if (!content) return
    try {
      const { comment } = await createPostComment(id, postId, content)
      setComments({ ...comments, [postId]: [...(comments[postId] || []), comment] })
      setCommentInputs({ ...commentInputs, [postId]: '' })
      setPosts(posts.map(p => p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p))
    } catch (err: any) { alert(err.message) }
  }

  const handleRoleUpdate = async () => {
    if (!roleModal) return
    try {
      await updateMemberRole(id, roleModal.userId, selectedNewRole || undefined, customTitleInput || undefined)
      setRoleModal(null)
      fetchMembers()
    } catch (err: any) { alert(err.message) }
  }

  const handleKick = async (userId: string) => {
    if (!confirm('Remove this member?')) return
    try {
      await kickMember(id, userId)
      fetchMembers()
    } catch (err: any) { alert(err.message) }
  }

  const handleJoinReq = async (requestId: string, action: 'approve' | 'reject') => {
    try {
      await handleJoinRequest(id, requestId, action)
      setJoinRequests(joinRequests.filter(r => r.id !== requestId))
      if (action === 'approve') fetchMembers()
    } catch (err: any) { alert(err.message) }
  }

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { event } = await createGroupEvent(id, eventForm)
      setEvents([event, ...events])
      setShowEventForm(false)
      setEventForm({ title: '', description: '', eventType: 'online', location: '', meetLink: '', startsAt: '', endsAt: '', capacity: '' })
    } catch (err: any) { alert(err.message) }
  }

  const handleRsvp = async (eventId: string, status: string) => {
    try {
      await rsvpEvent(id, eventId, status)
      fetchEvents()
    } catch (err: any) { alert(err.message) }
  }

  // Event edit/delete handlers
  const startEditEvent = (event: any) => {
    setEditingEventId(event.id)
    setEditEventForm({
      title: event.title || '',
      description: event.description || '',
      eventType: event.eventType || 'online',
      location: event.location || '',
      meetLink: event.meetLink || '',
      startsAt: event.startsAt ? new Date(event.startsAt).toISOString().slice(0, 16) : '',
      endsAt: event.endsAt ? new Date(event.endsAt).toISOString().slice(0, 16) : '',
      capacity: event.capacity?.toString() || '',
    })
  }

  const handleEditEvent = async (eventId: string) => {
    try {
      const updated = await editGroupEvent(id, eventId, editEventForm)
      setEvents(events.map(e => e.id === eventId ? { ...e, ...updated.event } : e))
      setEditingEventId(null)
    } catch (err: any) { alert(err.message) }
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Delete this event? This cannot be undone.')) return
    try {
      await deleteGroupEvent(id, eventId)
      setEvents(events.filter(e => e.id !== eventId))
    } catch (err: any) { alert(err.message) }
  }

  // Post edit handler
  const startEditPost = (post: any) => {
    setEditingPostId(post.id)
    setEditPostContent(post.content)
  }

  const handleEditPost = async (postId: string) => {
    if (!editPostContent.trim()) return
    try {
      await editGroupPost(id, postId, editPostContent)
      setPosts(posts.map(p => p.id === postId ? { ...p, content: editPostContent } : p))
      setEditingPostId(null)
      setEditPostContent('')
    } catch (err: any) { alert(err.message) }
  }

  // Mute member handler
  const handleMuteMember = async () => {
    if (!muteModal) return
    try {
      await muteGroupMember(id, muteModal.userId, muteDuration)
      setMuteModal(null)
      setMuteDuration(60)
      fetchMembers()
    } catch (err: any) { alert(err.message) }
  }

  const handleJoin = async () => {
    try {
      await joinCommunity(id)
      fetchGroup()
    } catch (err: any) { alert(err.message) }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 bg-[#eee] border-[3px] border-[#1a1a2e]" />
        <div className="h-8 bg-[#eee] w-1/2" />
        <div className="h-4 bg-[#eee] w-3/4" />
      </div>
    )
  }

  if (!group) return null

  const g = group.group
  const canPost = myRole && ['owner', 'admin', 'moderator', 'member'].includes(myRole)
  const canModerate = myRole && ['owner', 'admin', 'moderator'].includes(myRole)
  const canManageRoles = myRole && ['owner', 'admin'].includes(myRole)
  const canCreateEvent = myRole && ['owner', 'admin', 'moderator'].includes(myRole)

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link
        href="/app/community"
        className="inline-flex items-center gap-2 font-label font-bold text-sm uppercase tracking-wider text-[#666] hover:text-[#FF2E97] transition-colors"
      >
        <ArrowLeft size={16} /> Communities
      </Link>

      {/* Group Header */}
      <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-[#FF2E97] to-[#C8A2FF] relative">
          {g.banner && <img src={g.banner} alt="" className="w-full h-full object-cover" />}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="px-2 py-1 text-xs font-label font-bold uppercase bg-white/90 border border-[#1a1a2e]">
              {g.category}
            </span>
            <span className="px-2 py-1 text-xs font-label font-bold uppercase bg-white/90 border border-[#1a1a2e] flex items-center gap-1">
              {g.privacy === 'private' ? <><Lock size={10} /> Private</> : <><Globe size={10} /> Public</>}
            </span>
          </div>
        </div>
        <div className="p-5">
          <h1 className="font-headline font-black text-2xl uppercase tracking-tighter mb-1">{g.name}</h1>
          {g.description && <p className="font-body text-sm text-muted-foreground mb-3">{g.description}</p>}
          <div className="flex flex-wrap items-center gap-4 text-xs font-label text-[#666]">
            <span className="flex items-center gap-1"><Users size={14} /> {g.memberCount} members</span>
            <span className="flex items-center gap-1"><MessageCircle size={14} /> {g.postCount} posts</span>
            <span className="flex items-center gap-1"><Calendar size={14} /> {group.eventCount} events</span>
            {myRole && (
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e]"
                style={{ backgroundColor: ROLE_BADGES[myRole]?.color, color: myRole === 'member' ? '#1a1a2e' : '#fff' }}
              >
                {g.myCustomTitle || ROLE_BADGES[myRole]?.label}
              </span>
            )}
          </div>
          {!myRole && (
            <button
              onClick={handleJoin}
              className="mt-4 px-6 py-2 bg-[#FF2E97] text-white font-label font-bold text-sm uppercase border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              {g.privacy === 'private' ? '🔒 Request to Join' : '✨ Join Group'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      {myRole && (
        <div className="flex gap-2 border-b-[3px] border-[#1a1a2e] pb-0">
          {(['feed', 'members', 'events'] as Tab[]).map((tab) => {
            const icons = { feed: MessageCircle, members: Users, events: Calendar }
            const Icon = icons[tab]
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 px-4 py-2.5 font-label font-bold text-sm uppercase tracking-wider border-[3px] border-b-0 -mb-[3px] transition-all ${
                  activeTab === tab
                    ? 'bg-card border-[#1a1a2e] text-[#FF2E97]'
                    : 'bg-transparent border-transparent text-[#999] hover:text-[#1a1a2e]'
                }`}
              >
                <Icon size={14} /> {tab}
              </button>
            )
          })}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'feed' && myRole && (
        <div className="space-y-4">
          {/* Create Post */}
          {canPost && (
            <div className="bg-card border-[3px] border-[#1a1a2e] p-4">
              <textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="share something with the group... 💭"
                rows={3}
                maxLength={5000}
                className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm focus:outline-none focus:border-[#FF2E97] transition-colors resize-none mb-3"
              />
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-label text-[#999]">{newPost.length}/5000</span>
                <button
                  onClick={handleCreatePost}
                  disabled={posting || !newPost.trim()}
                  className="flex items-center gap-2 px-4 py-1.5 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e] disabled:opacity-50"
                >
                  <Send size={12} /> {posting ? 'Posting...' : 'Post'}
                </button>
              </div>
            </div>
          )}

          {/* Posts */}
          {posts.length === 0 ? (
            <div className="text-center py-12 bg-card border-[3px] border-dashed border-[#ccc]">
              <div className="text-4xl mb-3">📝</div>
              <h3 className="font-headline font-black text-lg uppercase">no posts yet</h3>
              <p className="font-body text-sm text-muted-foreground">be the first to post something!</p>
            </div>
          ) : (
            <AnimatePresence>
              {posts.map((post) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-card border-[3px] border-[#1a1a2e] p-4 ${post.isPinned ? 'shadow-[4px_4px_0px_#FFE600]' : 'shadow-[3px_3px_0px_#1a1a2e]'}`}
                >
                  {post.isPinned && (
                    <div className="flex items-center gap-1 text-[10px] font-label font-bold uppercase text-[#FFE600] mb-2">
                      <Pin size={10} /> Pinned
                    </div>
                  )}
                  {/* Author */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={post.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorId}`}
                        alt=""
                        className="w-8 h-8 rounded-full border-[2px] border-[#1a1a2e]"
                      />
                      <div>
                        <span className="font-label font-bold text-sm">{post.author?.name || 'Unknown'}</span>
                        <span className="block text-[10px] font-label text-[#999]">
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    {(post.authorId === user?.id || canModerate) && (
                      <div className="flex gap-1">
                        {canModerate && (
                          <button
                            onClick={() => handlePinPost(post.id, post.isPinned)}
                            className="p-1.5 hover:bg-[#FFF0F5] transition-colors"
                            title={post.isPinned ? 'Unpin' : 'Pin'}
                          >
                            <Pin size={14} className={post.isPinned ? 'text-[#FFE600]' : 'text-[#999]'} />
                          </button>
                        )}
                        {post.authorId === user?.id && (
                          <button
                            onClick={() => startEditPost(post)}
                            className="p-1.5 hover:bg-[#E0F7FF] transition-colors"
                            title="Edit post"
                          >
                            <Pencil size={14} className="text-[#999] hover:text-[#00D4FF]" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={14} className="text-[#999] hover:text-red-500" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  {editingPostId === post.id ? (
                    <div className="mb-3">
                      <textarea
                        value={editPostContent}
                        onChange={(e) => setEditPostContent(e.target.value)}
                        rows={4}
                        maxLength={5000}
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#00D4FF] font-body text-sm focus:outline-none focus:border-[#FF2E97] transition-colors resize-none mb-2"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditPost(post.id)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-[#B8FF00] font-label font-bold text-[10px] uppercase border-[2px] border-[#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] transition-all"
                        >
                          <Check size={10} /> Save
                        </button>
                        <button
                          onClick={() => { setEditingPostId(null); setEditPostContent('') }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-card font-label font-bold text-[10px] uppercase border-[2px] border-[#ccc] text-[#999] hover:border-[#1a1a2e] transition-all"
                        >
                          <X size={10} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="font-body text-sm whitespace-pre-wrap mb-3">{post.content}</p>
                  )}
                  {post.image && <img src={post.image} alt="" className="w-full max-h-80 object-cover border-[2px] border-[#1a1a2e] mb-3" />}

                  {/* Actions */}
                  <div className="flex items-center gap-4 border-t border-[#eee] pt-2">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-1 text-xs font-label font-bold transition-colors ${
                        post.isLiked ? 'text-[#FF2E97]' : 'text-[#999] hover:text-[#FF2E97]'
                      }`}
                    >
                      <Heart size={14} fill={post.isLiked ? '#FF2E97' : 'none'} /> {post.likeCount}
                    </button>
                    <button
                      onClick={() => toggleComments(post.id)}
                      className="flex items-center gap-1 text-xs font-label font-bold text-[#999] hover:text-[#00D4FF] transition-colors"
                    >
                      <MessageCircle size={14} /> {post.commentCount}
                    </button>
                  </div>

                  {/* Comments */}
                  {expandedComments[post.id] && (
                    <div className="mt-3 pt-3 border-t border-[#eee] space-y-2">
                      {(comments[post.id] || []).map((c: any) => (
                        <div key={c.id} className="flex gap-2 items-start">
                          <img
                            src={c.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.authorId}`}
                            alt=""
                            className="w-6 h-6 rounded-full border border-[#ddd]"
                          />
                          <div className="flex-1">
                            <span className="font-label font-bold text-xs">{c.author?.name}</span>
                            <p className="font-body text-xs text-[#555]">{c.content}</p>
                          </div>
                          {(c.authorId === user?.id || canModerate) && (
                            <button
                              onClick={async () => {
                                await deletePostComment(id, post.id, c.id)
                                setComments({ ...comments, [post.id]: comments[post.id].filter((x: any) => x.id !== c.id) })
                              }}
                              className="text-[#ccc] hover:text-red-500"
                            >
                              <Trash2 size={10} />
                            </button>
                          )}
                        </div>
                      ))}
                      <div className="flex gap-2 mt-2">
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && handleComment(post.id)}
                          placeholder="write a comment..."
                          className="flex-1 px-3 py-1.5 bg-background border-[2px] border-[#ddd] font-body text-xs focus:outline-none focus:border-[#FF2E97]"
                        />
                        <button
                          onClick={() => handleComment(post.id)}
                          className="px-3 py-1.5 bg-[#1a1a2e] text-white font-label font-bold text-[10px] uppercase"
                        >
                          <Send size={10} />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      )}

      {activeTab === 'members' && myRole && (
        <div className="space-y-4">
          {/* Join Requests */}
          {joinRequests.length > 0 && canModerate && (
            <div className="bg-[#FFF8E1] border-[3px] border-[#FFE600] p-4">
              <h3 className="font-label font-bold text-sm uppercase mb-3">🔔 Pending Join Requests ({joinRequests.length})</h3>
              <div className="space-y-2">
                {joinRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between bg-white/80 p-2 border border-[#FFE600]">
                    <div className="flex items-center gap-2">
                      <img
                        src={req.user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.userId}`}
                        alt=""
                        className="w-7 h-7 rounded-full border border-[#1a1a2e]"
                      />
                      <span className="font-label font-bold text-sm">{req.user?.name}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleJoinReq(req.id, 'approve')}
                        className="px-3 py-1 bg-[#B8FF00] font-label font-bold text-[10px] uppercase border border-[#1a1a2e]"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleJoinReq(req.id, 'reject')}
                        className="px-3 py-1 bg-white font-label font-bold text-[10px] uppercase border border-[#ccc] text-[#999]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Members List */}
          <div className="bg-card border-[3px] border-[#1a1a2e] divide-y divide-[#eee]">
            {members.map((m) => {
              const badge = ROLE_BADGES[m.role] || ROLE_BADGES.member
              const Icon = badge.icon
              return (
                <div key={m.id} className="flex items-center justify-between p-3 hover:bg-[#FFF0F5]/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <img
                      src={m.user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.userId}`}
                      alt=""
                      className="w-9 h-9 rounded-full border-[2px] border-[#1a1a2e]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-label font-bold text-sm">{m.user?.name || 'Unknown'}</span>
                        <span
                          className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-label font-bold uppercase border"
                          style={{ backgroundColor: badge.color + '30', borderColor: badge.color, color: badge.color === '#999' ? '#666' : badge.color }}
                        >
                          <Icon size={8} /> {m.customTitle || badge.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-label text-[#999]">
                        Joined {new Date(m.joinedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {/* Muted badge */}
                    {m.mutedUntil && new Date(m.mutedUntil) > new Date() && (
                      <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-label font-bold uppercase bg-[#FF2E97]/10 border border-[#FF2E97] text-[#FF2E97]">
                        <VolumeX size={8} /> Muted
                      </span>
                    )}
                    {canModerate && m.userId !== user?.id && m.role !== 'owner' && (
                      <button
                        onClick={() => setMuteModal({ userId: m.userId, userName: m.user?.name || 'Unknown' })}
                        className="p-1.5 hover:bg-[#FFF0F5] transition-colors"
                        title="Mute member"
                      >
                        <VolumeX size={14} className="text-[#999] hover:text-[#FF2E97]" />
                      </button>
                    )}
                    {canManageRoles && m.userId !== user?.id && m.role !== 'owner' && (
                      <>
                        <button
                          onClick={() => {
                            setRoleModal({ memberId: m.id, userId: m.userId, currentRole: m.role })
                            setSelectedNewRole(m.role)
                            setCustomTitleInput(m.customTitle || '')
                          }}
                          className="p-1.5 hover:bg-[#FFF0F5] transition-colors"
                          title="Manage role"
                        >
                          <Settings size={14} className="text-[#999]" />
                        </button>
                        <button
                          onClick={() => handleKick(m.userId)}
                          className="p-1.5 hover:bg-red-50 transition-colors"
                          title="Remove"
                        >
                          <UserMinus size={14} className="text-[#999] hover:text-red-500" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Role Edit Modal */}
          {roleModal && (
            <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setRoleModal(null)}>
              <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-headline font-black text-lg uppercase mb-4">Manage Member</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block font-label font-bold text-xs uppercase mb-1.5">Role</label>
                    <select
                      value={selectedNewRole}
                      onChange={(e) => setSelectedNewRole(e.target.value)}
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#1a1a2e] font-body text-sm"
                    >
                      {myRole === 'owner' && <option value="admin">Admin ⭐</option>}
                      <option value="moderator">Moderator 🛡️</option>
                      <option value="member">Member</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-label font-bold text-xs uppercase mb-1.5">Custom Title</label>
                    <input
                      type="text"
                      value={customTitleInput}
                      onChange={(e) => setCustomTitleInput(e.target.value)}
                      placeholder="e.g., Lead Designer, Event King"
                      maxLength={50}
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#1a1a2e] font-body text-sm"
                    />
                    <span className="text-[9px] text-[#999]">Leave empty for default role label</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleRoleUpdate}
                      className="flex-1 px-4 py-2 bg-[#FF2E97] text-white font-label font-bold text-sm uppercase border-[2px] border-[#1a1a2e]"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setRoleModal(null)}
                      className="px-4 py-2 bg-card font-label font-bold text-sm uppercase border-[2px] border-[#ccc]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mute Member Modal */}
          {muteModal && (
            <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setMuteModal(null)}>
              <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#FF2E97] p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2 mb-4">
                  <VolumeX size={20} className="text-[#FF2E97]" />
                  <h3 className="font-headline font-black text-lg uppercase">Mute Member</h3>
                </div>
                <p className="font-body text-sm text-muted-foreground mb-4">
                  Mute <strong>{muteModal.userName}</strong> for:
                </p>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {[
                    { label: '15 min', value: 15 },
                    { label: '1 hour', value: 60 },
                    { label: '24 hours', value: 1440 },
                    { label: '7 days', value: 10080 },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setMuteDuration(opt.value)}
                      className={`px-3 py-2 font-label font-bold text-xs uppercase border-[2px] transition-all ${
                        muteDuration === opt.value
                          ? 'bg-[#FF2E97] text-white border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e]'
                          : 'bg-card border-[#ccc] text-[#666] hover:border-[#FF2E97]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleMuteMember}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#FF2E97] text-white font-label font-bold text-sm uppercase border-[2px] border-[#1a1a2e] hover:shadow-[3px_3px_0px_#1a1a2e] transition-all"
                  >
                    <VolumeX size={14} /> Mute
                  </button>
                  <button
                    onClick={() => setMuteModal(null)}
                    className="px-4 py-2 bg-card font-label font-bold text-sm uppercase border-[2px] border-[#ccc]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'events' && myRole && (
        <div className="space-y-4">
          {/* Create Event */}
          {canCreateEvent && (
            <div>
              {!showEventForm ? (
                <button
                  onClick={() => setShowEventForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-[#B8FF00] font-label font-bold text-sm uppercase border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                >
                  <Plus size={14} /> Create Event
                </button>
              ) : (
                <form onSubmit={handleCreateEvent} className="bg-card border-[3px] border-[#1a1a2e] p-4 space-y-3">
                  <h3 className="font-label font-bold text-sm uppercase">📅 New Event</h3>
                  <input
                    type="text"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="Event title"
                    required
                    className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm focus:outline-none focus:border-[#FF2E97]"
                  />
                  <textarea
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                    placeholder="What's this event about?"
                    rows={2}
                    className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm resize-none focus:outline-none focus:border-[#FF2E97]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-label uppercase mb-1">Type</label>
                      <select
                        value={eventForm.eventType}
                        onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })}
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      >
                        <option value="online">🖥️ Online</option>
                        <option value="in_person">📍 In Person</option>
                        <option value="hybrid">🌐 Hybrid</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-label uppercase mb-1">Capacity</label>
                      <input
                        type="number"
                        value={eventForm.capacity}
                        onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })}
                        placeholder="Unlimited"
                        min={1}
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-label uppercase mb-1">Starts *</label>
                      <input
                        type="datetime-local"
                        value={eventForm.startsAt}
                        onChange={(e) => setEventForm({ ...eventForm, startsAt: e.target.value })}
                        required
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-label uppercase mb-1">Ends</label>
                      <input
                        type="datetime-local"
                        value={eventForm.endsAt}
                        onChange={(e) => setEventForm({ ...eventForm, endsAt: e.target.value })}
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      />
                    </div>
                  </div>
                  {eventForm.eventType !== 'online' && (
                    <input
                      type="text"
                      value={eventForm.location}
                      onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                      placeholder="📍 Location"
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                    />
                  )}
                  {eventForm.eventType !== 'in_person' && (
                    <input
                      type="text"
                      value={eventForm.meetLink}
                      onChange={(e) => setEventForm({ ...eventForm, meetLink: e.target.value })}
                      placeholder="🔗 Meeting link"
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                    />
                  )}
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 bg-[#FF2E97] text-white font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e]">
                      Create Event
                    </button>
                    <button type="button" onClick={() => setShowEventForm(false)} className="px-4 py-2 bg-card font-label font-bold text-xs uppercase border-[2px] border-[#ccc]">
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Events List */}
          {events.length === 0 ? (
            <div className="text-center py-12 bg-card border-[3px] border-dashed border-[#ccc]">
              <div className="text-4xl mb-3">📅</div>
              <h3 className="font-headline font-black text-lg uppercase">no events yet</h3>
              <p className="font-body text-sm text-muted-foreground">plan something fun for the group!</p>
            </div>
          ) : (
            events.map((event) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border-[3px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] overflow-hidden"
              >
                {/* Event ticket style header */}
                <div className="bg-gradient-to-r from-[#FF2E97] to-[#C8A2FF] px-4 py-2 flex items-center justify-between">
                  <span className="text-white font-label font-bold text-xs uppercase flex items-center gap-1">
                    {event.eventType === 'online' ? <Video size={12} /> : <MapPin size={12} />}
                    {event.eventType.replace('_', ' ')}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-white/80 font-label text-[10px] uppercase">{event.status}</span>
                    {canModerate && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => startEditEvent(event)}
                          className="p-1 hover:bg-white/20 rounded transition-colors"
                          title="Edit event"
                        >
                          <Pencil size={12} className="text-white" />
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="p-1 hover:bg-white/20 rounded transition-colors"
                          title="Delete event"
                        >
                          <Trash2 size={12} className="text-white" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline Edit Form */}
                {editingEventId === event.id ? (
                  <div className="p-4 space-y-3 bg-[#FFF8F0]">
                    <h4 className="font-label font-bold text-xs uppercase text-[#FF2E97]">Editing Event</h4>
                    <input
                      type="text"
                      value={editEventForm.title}
                      onChange={(e) => setEditEventForm({ ...editEventForm, title: e.target.value })}
                      placeholder="Event title"
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#00D4FF] font-body text-sm focus:outline-none focus:border-[#FF2E97]"
                    />
                    <textarea
                      value={editEventForm.description}
                      onChange={(e) => setEditEventForm({ ...editEventForm, description: e.target.value })}
                      placeholder="Description"
                      rows={2}
                      className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm resize-none focus:outline-none focus:border-[#FF2E97]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-label uppercase mb-1">Type</label>
                        <select
                          value={editEventForm.eventType}
                          onChange={(e) => setEditEventForm({ ...editEventForm, eventType: e.target.value })}
                          className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                        >
                          <option value="online">Online</option>
                          <option value="in_person">In Person</option>
                          <option value="hybrid">Hybrid</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-label uppercase mb-1">Capacity</label>
                        <input
                          type="number"
                          value={editEventForm.capacity}
                          onChange={(e) => setEditEventForm({ ...editEventForm, capacity: e.target.value })}
                          placeholder="Unlimited"
                          min={1}
                          className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-label uppercase mb-1">Starts</label>
                        <input
                          type="datetime-local"
                          value={editEventForm.startsAt}
                          onChange={(e) => setEditEventForm({ ...editEventForm, startsAt: e.target.value })}
                          className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-label uppercase mb-1">Ends</label>
                        <input
                          type="datetime-local"
                          value={editEventForm.endsAt}
                          onChange={(e) => setEditEventForm({ ...editEventForm, endsAt: e.target.value })}
                          className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                        />
                      </div>
                    </div>
                    {editEventForm.eventType !== 'online' && (
                      <input
                        type="text"
                        value={editEventForm.location}
                        onChange={(e) => setEditEventForm({ ...editEventForm, location: e.target.value })}
                        placeholder="Location"
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      />
                    )}
                    {editEventForm.eventType !== 'in_person' && (
                      <input
                        type="text"
                        value={editEventForm.meetLink}
                        onChange={(e) => setEditEventForm({ ...editEventForm, meetLink: e.target.value })}
                        placeholder="Meeting link"
                        className="w-full px-3 py-2 bg-background border-[2px] border-[#ddd] font-body text-sm"
                      />
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditEvent(event.id)}
                        className="flex items-center gap-1 px-4 py-2 bg-[#B8FF00] font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[1px] hover:translate-y-[1px] transition-all"
                      >
                        <Check size={12} /> Save Changes
                      </button>
                      <button
                        onClick={() => setEditingEventId(null)}
                        className="flex items-center gap-1 px-4 py-2 bg-card font-label font-bold text-xs uppercase border-[2px] border-[#ccc] text-[#999]"
                      >
                        <X size={12} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4">
                    <h3 className="font-headline font-black text-lg uppercase mb-1">{event.title}</h3>
                    {event.description && <p className="font-body text-sm text-muted-foreground mb-3">{event.description}</p>}
                    <div className="flex flex-wrap gap-3 text-xs font-label text-[#666] mb-3">
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {new Date(event.startsAt).toLocaleString()}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1"><MapPin size={12} /> {event.location}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Users size={12} /> {event.attendeeCount}{event.capacity ? `/${event.capacity}` : ''} going
                      </span>
                    </div>
                    {event.meetLink && (
                      <a
                        href={event.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-label font-bold text-[#00D4FF] hover:underline mb-3"
                      >
                        <Video size={12} /> Join Meeting
                      </a>
                    )}
                    <div className="flex gap-2">
                      {['going', 'interested'].map((s) => (
                        <button
                          key={s}
                          onClick={() => handleRsvp(event.id, s)}
                          className={`px-3 py-1.5 font-label font-bold text-xs uppercase border-[2px] border-[#1a1a2e] transition-all ${
                            event.myRsvp === s
                              ? s === 'going' ? 'bg-[#B8FF00]' : 'bg-[#FFE600]'
                              : 'bg-card hover:bg-[#FFF0F5]'
                          }`}
                        >
                          {s === 'going' ? '✅ Going' : '👀 Interested'}
                        </button>
                      ))}
                      {event.myRsvp && event.myRsvp !== 'not_going' && (
                        <button
                          onClick={() => handleRsvp(event.id, 'not_going')}
                          className="px-3 py-1.5 font-label font-bold text-xs uppercase border-[2px] border-[#ccc] text-[#999] hover:border-red-400"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Non-member view */}
      {!myRole && (
        <div className="text-center py-12 bg-card border-[3px] border-dashed border-[#FF2E97]">
          <div className="text-5xl mb-4">👋</div>
          <h3 className="font-headline font-black text-xl uppercase mb-2">join to see the vibes</h3>
          <p className="font-body text-sm text-muted-foreground">
            become a member to see posts, events, and chat with the squad
          </p>
        </div>
      )}
    </div>
  )
}
