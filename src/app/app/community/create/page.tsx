'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowLeft, Globe, Lock, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { createCommunity } from '@/lib/api'

const CATEGORIES = [
  { value: 'coding', emoji: '💻', label: 'Coding' },
  { value: 'design', emoji: '🎨', label: 'Design' },
  { value: 'music', emoji: '🎵', label: 'Music' },
  { value: 'languages', emoji: '🌍', label: 'Languages' },
  { value: 'photography', emoji: '📸', label: 'Photography' },
  { value: 'fitness', emoji: '💪', label: 'Fitness' },
  { value: 'cooking', emoji: '🍳', label: 'Cooking' },
  { value: 'art', emoji: '🖌️', label: 'Art' },
  { value: 'business', emoji: '💼', label: 'Business' },
  { value: 'science', emoji: '🔬', label: 'Science' },
  { value: 'gaming', emoji: '🎮', label: 'Gaming' },
  { value: 'general', emoji: '✨', label: 'General' },
]

export default function CreateCommunityPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('general')
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || name.trim().length < 3) {
      setError('Name must be at least 3 characters')
      return
    }
    try {
      setCreating(true)
      setError('')
      const { group } = await createCommunity({
        name: name.trim(),
        description: description.trim() || undefined,
        category,
        privacy,
      })
      router.push(`/app/community/${group.id}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <Link
        href="/app/community"
        className="inline-flex items-center gap-2 font-label font-bold text-sm uppercase tracking-wider text-[#666] hover:text-[#FF2E97] transition-colors"
      >
        <ArrowLeft size={16} /> Back to Community
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] p-6"
      >
        <h1 className="font-headline font-black text-2xl uppercase tracking-tighter mb-1">
          Create a <span className="text-[#FF2E97]">Group</span>
        </h1>
        <p className="font-body text-sm text-muted-foreground mb-6">start ur own community bestie 🫶</p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border-[2px] border-red-400 font-body text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block font-label font-bold text-xs uppercase tracking-wider mb-1.5">
              Group Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., React Wizards 🧙‍♂️"
              maxLength={100}
              className="w-full px-4 py-2.5 bg-background border-[3px] border-[#1a1a2e] font-body text-sm focus:outline-none focus:shadow-[3px_3px_0px_#FF2E97] transition-shadow"
            />
            <span className="text-[10px] font-label text-[#999] mt-1 block">{name.length}/100</span>
          </div>

          {/* Description */}
          <div>
            <label className="block font-label font-bold text-xs uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this group about? What vibes should people expect?"
              rows={3}
              maxLength={500}
              className="w-full px-4 py-2.5 bg-background border-[3px] border-[#1a1a2e] font-body text-sm focus:outline-none focus:shadow-[3px_3px_0px_#FF2E97] transition-shadow resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block font-label font-bold text-xs uppercase tracking-wider mb-2">
              Category
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`px-3 py-2 text-xs font-label font-bold uppercase border-[2px] border-[#1a1a2e] transition-all text-center ${
                    category === cat.value
                      ? 'bg-[#FF2E97] text-white shadow-[2px_2px_0px_#1a1a2e]'
                      : 'bg-card hover:bg-[#FFF0F5]'
                  }`}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Privacy */}
          <div>
            <label className="block font-label font-bold text-xs uppercase tracking-wider mb-2">
              Privacy
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPrivacy('public')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-[3px] border-[#1a1a2e] font-label font-bold text-sm uppercase transition-all ${
                  privacy === 'public'
                    ? 'bg-[#B8FF00] shadow-[3px_3px_0px_#1a1a2e]'
                    : 'bg-card hover:bg-[#FFF0F5]'
                }`}
              >
                <Globe size={16} /> Public
              </button>
              <button
                type="button"
                onClick={() => setPrivacy('private')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-[3px] border-[#1a1a2e] font-label font-bold text-sm uppercase transition-all ${
                  privacy === 'private'
                    ? 'bg-[#FFE600] shadow-[3px_3px_0px_#1a1a2e]'
                    : 'bg-card hover:bg-[#FFF0F5]'
                }`}
              >
                <Lock size={16} /> Private
              </button>
            </div>
            <p className="text-[10px] font-body text-[#999] mt-1.5">
              {privacy === 'public' ? 'Anyone can join instantly' : 'Members need approval to join'}
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-[#FF2E97] text-white font-headline font-black text-lg uppercase tracking-tight border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:shadow-[2px_2px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50"
          >
            <Sparkles size={20} />
            {creating ? 'Creating...' : 'Create Group'}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
