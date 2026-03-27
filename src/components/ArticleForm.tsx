import { useState, useEffect } from 'react'
import { supabase, ARTICLE_TYPE_LABELS, type Article, type ArticleType, type ArticleStatus } from '../supabase'
import { useApps, useSeries } from '../hooks/useData'

interface Props {
  article: Article | null  // null = new article
  onClose: () => void
  onSaved: () => void
}

const ARTICLE_TYPES = Object.keys(ARTICLE_TYPE_LABELS) as ArticleType[]

export default function ArticleForm({ article, onClose, onSaved }: Props) {
  const apps = useApps()
  const series = useSeries()

  const [form, setForm] = useState({
    number: article?.number ?? '',
    title: article?.title ?? '',
    pub_date: article?.pub_date ?? '',
    article_type: article?.article_type ?? 'deep_dive' as ArticleType,
    status: article?.status ?? 'future' as ArticleStatus,
    substack_url: article?.substack_url ?? '',
    open_rate: article?.open_rate ?? '',
    recipient_count: article?.recipient_count ?? '',
    series_id: article?.series_id ?? '',
    series_order: article?.series_order ?? '',
    notes: article?.notes ?? '',
  })
  const [selectedApps, setSelectedApps] = useState<string[]>(
    article?.apps?.map(a => a.id) ?? []
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appSearch, setAppSearch] = useState('')

  useEffect(() => {
    if (article?.apps) setSelectedApps(article.apps.map(a => a.id))
  }, [article])

  function set(field: string, value: string | number) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function toggleApp(id: string) {
    setSelectedApps(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function handleSave() {
    if (!form.number || !form.title || !form.article_type) {
      setError('Number, title, and type are required.')
      return
    }
    setSaving(true)
    setError(null)

    const payload = {
      number: Number(form.number),
      title: form.title.trim(),
      pub_date: form.pub_date || null,
      article_type: form.article_type,
      status: form.status,
      substack_url: form.substack_url || null,
      open_rate: form.open_rate !== '' ? Number(form.open_rate) : null,
      recipient_count: form.recipient_count !== '' ? Number(form.recipient_count) : null,
      series_id: form.series_id || null,
      series_order: form.series_order !== '' ? Number(form.series_order) : null,
      notes: form.notes || null,
    }

    let articleId = article?.id

    if (article) {
      const { error: e } = await supabase.from('articles').update(payload).eq('id', article.id)
      if (e) { setError(e.message); setSaving(false); return }
    } else {
      const { data, error: e } = await supabase.from('articles').insert(payload).select('id').single()
      if (e) { setError(e.message); setSaving(false); return }
      articleId = data.id
    }

    // Sync apps junction
    await supabase.from('article_apps').delete().eq('article_id', articleId!)
    if (selectedApps.length > 0) {
      await supabase.from('article_apps').insert(
        selectedApps.map(app_id => ({ article_id: articleId!, app_id }))
      )
    }

    setSaving(false)
    onSaved()
  }

  async function handleDelete() {
    if (!article) return
    if (!confirm(`Delete article #${article.number} "${article.title}"? This cannot be undone.`)) return
    await supabase.from('articles').delete().eq('id', article.id)
    onSaved()
  }

  const filteredApps = apps.filter(a =>
    a.name.toLowerCase().includes(appSearch.toLowerCase()) ||
    (a.category ?? '').toLowerCase().includes(appSearch.toLowerCase())
  )

  const groupedApps = filteredApps.reduce<Record<string, typeof apps>>((acc, app) => {
    const cat = app.category ?? 'Other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(app)
    return acc
  }, {})

  return (
    <div>
      {/* Back button */}
      <button
        onClick={onClose}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors"
      >
        ← Back to articles
      </button>

      <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-3xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">
          {article ? `Edit #${article.number}: ${article.title}` : 'New Article'}
        </h2>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {/* Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Issue #*</label>
            <input
              type="number"
              value={form.number}
              onChange={e => set('number', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status*</label>
            <select
              value={form.status}
              onChange={e => set('status', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="future">Future</option>
            </select>
          </div>

          {/* Title */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Title*</label>
            <input
              type="text"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Article Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Article Type*</label>
            <select
              value={form.article_type}
              onChange={e => set('article_type', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ARTICLE_TYPES.map(t => (
                <option key={t} value={t}>{ARTICLE_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          {/* Pub Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Publication Date</label>
            <input
              type="date"
              value={form.pub_date}
              onChange={e => set('pub_date', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Substack URL */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Substack URL</label>
            <input
              type="url"
              value={form.substack_url}
              onChange={e => set('substack_url', e.target.value)}
              placeholder="https://strefatech.substack.com/p/..."
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Open Rate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Open Rate (%)</label>
            <input
              type="number"
              step="0.01"
              value={form.open_rate}
              onChange={e => set('open_rate', e.target.value)}
              placeholder="e.g. 45.40"
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Recipient Count */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Count</label>
            <input
              type="number"
              value={form.recipient_count}
              onChange={e => set('recipient_count', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Series */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Series</label>
            <select
              value={form.series_id}
              onChange={e => set('series_id', e.target.value)}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">None</option>
              {series.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Series Order */}
          {form.series_id && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Part #</label>
              <input
                type="number"
                value={form.series_order}
                onChange={e => set('series_order', e.target.value)}
                className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Notes */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
              rows={3}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Apps */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Apps / Tools Mentioned
              {selectedApps.length > 0 && (
                <span className="ml-2 text-indigo-600 font-normal">{selectedApps.length} selected</span>
              )}
            </label>
            <input
              type="text"
              value={appSearch}
              onChange={e => setAppSearch(e.target.value)}
              placeholder="Search apps..."
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="border border-gray-200 rounded-md max-h-56 overflow-y-auto p-2 bg-gray-50">
              {Object.entries(groupedApps).sort().map(([cat, catApps]) => (
                <div key={cat} className="mb-2">
                  <div className="text-xs font-semibold text-gray-400 uppercase px-1 mb-1">{cat}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {catApps.map(app => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleApp(app.id)}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                          selectedApps.includes(app.id)
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300'
                        }`}
                      >
                        {app.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {Object.keys(groupedApps).length === 0 && (
                <div className="text-sm text-gray-400 text-center py-4">No apps match your search</div>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
          <div>
            {article && (
              <button
                onClick={handleDelete}
                className="text-sm text-red-500 hover:text-red-700 transition-colors"
              >
                Delete article
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm border border-gray-200 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : article ? 'Save changes' : 'Create article'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
