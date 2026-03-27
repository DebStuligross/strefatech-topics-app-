import { useState } from 'react'
import { supabase, ARTICLE_TYPE_LABELS, type ArticleType, type IdeaStatus, type Idea } from '../supabase'
import { useIdeas, useArticles } from '../hooks/useData'
import Badge from './Badge'

const STATUS_STYLES: Record<IdeaStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  considering: 'bg-amber-100 text-amber-800',
  shelved: 'bg-gray-100 text-gray-500',
  promoted: 'bg-green-100 text-green-700',
}

interface Props {
  onPromote: () => void
}

export default function IdeasBacklog({ onPromote }: Props) {
  const { ideas, loading, refresh } = useIdeas()
  const { articles } = useArticles()

  const [statusFilter, setStatusFilter] = useState<IdeaStatus | ''>('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Idea | null>(null)

  const nextNumber = (articles.reduce((max, a) => Math.max(max, a.number), 0)) + 1

  const filtered = ideas.filter(i => !statusFilter || i.status === statusFilter)

  async function promote(idea: Idea) {
    if (!confirm(`Promote "${idea.title}" to article #${nextNumber}?`)) return
    const { error } = await supabase.from('articles').insert({
      number: nextNumber,
      title: idea.title,
      article_type: idea.article_type ?? 'deep_dive',
      status: 'future',
      notes: idea.notes,
    })
    if (error) { alert(error.message); return }
    await supabase.from('ideas').update({ status: 'promoted' }).eq('id', idea.id)
    refresh()
    onPromote()
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          {(['', 'new', 'considering', 'shelved', 'promoted'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`text-sm px-3 py-1.5 rounded-md transition-colors ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-300'
              }`}
            >
              {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              <span className="ml-1.5 text-xs opacity-70">
                {s === '' ? ideas.length : ideas.filter(i => i.status === s).length}
              </span>
            </button>
          ))}
        </div>

        <button
          onClick={() => { setEditing(null); setShowForm(true) }}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 transition-colors"
        >
          + New Idea
        </button>
      </div>

      {/* Inline add/edit form */}
      {showForm && (
        <IdeaForm
          idea={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); refresh() }}
        />
      )}

      {/* Cards */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading ideas...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          {statusFilter ? 'No ideas with this status.' : 'No ideas yet. Add your first one!'}
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map(idea => (
            <div
              key={idea.id}
              className={`bg-white border border-gray-200 rounded-lg p-4 flex items-start gap-4 ${
                idea.status === 'shelved' || idea.status === 'promoted' ? 'opacity-60' : ''
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-medium text-gray-900">{idea.title}</span>
                  <Badge className={STATUS_STYLES[idea.status]}>
                    {idea.status.charAt(0).toUpperCase() + idea.status.slice(1)}
                  </Badge>
                  {idea.article_type && (
                    <Badge className="bg-gray-100 text-gray-600">
                      {ARTICLE_TYPE_LABELS[idea.article_type as ArticleType]}
                    </Badge>
                  )}
                </div>
                {idea.notes && (
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{idea.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => { setEditing(idea); setShowForm(true) }}
                  className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
                >
                  Edit
                </button>
                {idea.status !== 'shelved' && idea.status !== 'promoted' && (
                  <button
                    onClick={() => promote(idea)}
                    className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1 rounded-md font-medium transition-colors"
                  >
                    → Article #{nextNumber}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function IdeaForm({ idea, onClose, onSaved }: {
  idea: Idea | null
  onClose: () => void
  onSaved: () => void
}) {
  const ARTICLE_TYPES = Object.keys(ARTICLE_TYPE_LABELS) as ArticleType[]
  const [form, setForm] = useState({
    title: idea?.title ?? '',
    notes: idea?.notes ?? '',
    article_type: idea?.article_type ?? '' as ArticleType | '',
    status: idea?.status ?? 'new' as IdeaStatus,
  })
  const [saving, setSaving] = useState(false)

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function handleSave() {
    if (!form.title.trim()) return
    setSaving(true)
    const payload = {
      title: form.title.trim(),
      notes: form.notes || null,
      article_type: form.article_type || null,
      status: form.status,
    }
    if (idea) {
      await supabase.from('ideas').update(payload).eq('id', idea.id)
    } else {
      await supabase.from('ideas').insert(payload)
    }
    setSaving(false)
    onSaved()
  }

  async function handleDelete() {
    if (!idea) return
    if (!confirm(`Delete idea "${idea.title}"?`)) return
    await supabase.from('ideas').delete().eq('id', idea.id)
    onSaved()
  }

  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">{idea ? 'Edit Idea' : 'New Idea'}</h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <input
            type="text"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            placeholder="Article idea title..."
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            autoFocus
          />
        </div>
        <div>
          <select
            value={form.article_type}
            onChange={e => set('article_type', e.target.value)}
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Type (optional)</option>
            {ARTICLE_TYPES.map(t => (
              <option key={t} value={t}>{ARTICLE_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={form.status}
            onChange={e => set('status', e.target.value)}
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="new">New</option>
            <option value="considering">Considering</option>
            <option value="shelved">Shelved</option>
            <option value="promoted">Promoted</option>
          </select>
        </div>
        <div className="col-span-2">
          <textarea
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            placeholder="Notes, angle, context..."
            rows={2}
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>
      </div>
      <div className="flex items-center justify-between mt-3">
        <div>
          {idea && (
            <button onClick={handleDelete} className="text-xs text-red-500 hover:text-red-700">
              Delete
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="text-sm px-3 py-1.5 border border-gray-200 rounded-md text-gray-600 hover:bg-white transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.title.trim()}
            className="text-sm px-3 py-1.5 bg-indigo-600 text-white rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : idea ? 'Save' : 'Add idea'}
          </button>
        </div>
      </div>
    </div>
  )
}
