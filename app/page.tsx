'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase, type Resource, TAG_COLORS } from '@/lib/supabase'

const TAGS = ['design', 'product', 'tech', 'career', 'general'] as const

function relativeTime(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function hostname(url: string) {
  try { return new URL(url).hostname.replace('www.', '') }
  catch { return url }
}

function ResourceCard({ resource }: { resource: Resource }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  void tick

  const faviconUrl = `https://www.google.com/s2/favicons?domain=${hostname(resource.url)}&sz=32`

  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-4 rounded-2xl border border-zinc-800/60 bg-zinc-900/60 p-4 hover:border-zinc-700 hover:bg-zinc-900 transition-all duration-150 hover:-translate-y-px"
    >
      {/* Favicon */}
      <div className="mt-0.5 shrink-0 size-8 rounded-lg bg-zinc-800 flex items-center justify-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={faviconUrl} alt="" width={16} height={16} className="size-4" />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium text-zinc-100 leading-snug line-clamp-1 group-hover:text-white transition-colors">
            {resource.title}
          </p>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS[resource.tag] ?? TAG_COLORS.general}`}>
            {resource.tag}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
          <span className="text-zinc-400">{hostname(resource.url)}</span>
          <span>·</span>
          <span>{resource.submitted_by}</span>
          <span>·</span>
          <span>{relativeTime(resource.created_at)}</span>
        </div>
      </div>
    </a>
  )
}

export default function Home() {
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [form, setForm] = useState({
    title: '',
    url: '',
    tag: 'general',
    submitted_by: '',
  })

  const fetchResources = useCallback(async () => {
    const { data, error } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error && data) setResources(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchResources() }, [fetchResources])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const url = form.url.trim()
    if (!/^https?:\/\/.+/.test(url)) {
      setError('URL must start with http:// or https://')
      return
    }
    setSubmitting(true)
    const { data, error: insertError } = await supabase
      .from('resources')
      .insert([{ ...form, url }])
      .select()
      .single()

    if (insertError) {
      setError('Failed to submit. Please try again.')
      setSubmitting(false)
      return
    }

    setResources(prev => [data, ...prev])
    setForm({ title: '', url: '', tag: 'general', submitted_by: '' })
    setSubmitting(false)
    setSubmitted(true)
    setFormOpen(false)
    setTimeout(() => setSubmitted(false), 3000)
  }

  const filtered = activeTag ? resources.filter(r => r.tag === activeTag) : resources

  return (
    <div className="min-h-screen" style={{ backgroundImage: 'radial-gradient(circle, #27272a 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
      <main className="mx-auto max-w-2xl px-4 py-14">

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                Resource Drop
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                {loading ? 'Loading…' : `${resources.length} resource${resources.length !== 1 ? 's' : ''} shared`}
              </p>
            </div>
            <button
              onClick={() => setFormOpen(o => !o)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 ${
                formOpen
                  ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  : 'bg-white text-zinc-900 hover:bg-zinc-100 shadow-lg shadow-white/10'
              }`}
            >
              <span className="text-base leading-none">{formOpen ? '✕' : '+'}</span>
              {formOpen ? 'Cancel' : 'Drop a link'}
            </button>
          </div>
        </div>

        {/* Success toast */}
        {submitted && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            <span>✓</span> Dropped! Others can see it now.
          </div>
        )}

        {/* Collapsible form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="mb-8 rounded-2xl border border-zinc-700/60 bg-zinc-900 p-5 space-y-4 shadow-xl shadow-black/40"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'title', label: 'Title', placeholder: 'e.g. The Lean Startup' },
                { key: 'url',   label: 'URL',   placeholder: 'https://...' },
              ].map(({ key, label, placeholder }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-500">{label}</label>
                  <input
                    required
                    type="text"
                    placeholder={placeholder}
                    value={form[key as 'title' | 'url']}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full rounded-xl border border-zinc-700/80 bg-zinc-800/80 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 transition-colors"
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-500">Tag</label>
                <select
                  value={form.tag}
                  onChange={e => setForm(f => ({ ...f, tag: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-700/80 bg-zinc-800/80 px-3 py-2.5 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 transition-colors"
                >
                  {TAGS.map(tag => <option key={tag} value={tag}>{tag}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-500">Your name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Gopal"
                  value={form.submitted_by}
                  onChange={e => setForm(f => ({ ...f, submitted_by: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-700/80 bg-zinc-800/80 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 transition-colors"
                />
              </div>
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Dropping…' : 'Drop it →'}
            </button>
          </form>
        )}

        {/* Tag filters */}
        {!loading && resources.length > 0 && (
          <div className="flex items-center gap-2 mb-5 flex-wrap">
            <button
              onClick={() => setActiveTag(null)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeTag === null
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              All
            </button>
            {TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  activeTag === tag
                    ? TAG_COLORS[tag]
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Feed */}
        <div className="space-y-2.5">
          {loading ? (
            <div className="space-y-2.5">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-[72px] rounded-2xl bg-zinc-900/60 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-zinc-600 text-center py-12">
              {activeTag ? `No ${activeTag} resources yet.` : 'No resources yet. Be the first to drop one.'}
            </p>
          ) : (
            filtered.map(r => <ResourceCard key={r.id} resource={r} />)
          )}
        </div>
      </main>
    </div>
  )
}
