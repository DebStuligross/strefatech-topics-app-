import { useState } from 'react'
import { useArticles, useApps } from '../hooks/useData'
import {
  supabase,
  ARTICLE_TYPE_LABELS, ARTICLE_TYPE_COLORS, STATUS_COLORS,
  type ArticleType, type ArticleStatus, type Article,
} from '../supabase'
import Badge from './Badge'
import ArticleForm from './ArticleForm'

type SortCol = 'number' | 'title' | 'pub_date' | 'article_type' | 'status' | 'open_rate' | 'recipient_count' | 'views'
type SortDir = 'asc' | 'desc'

export default function ArticleList() {
  const { articles, loading, error, refresh, patchArticle } = useArticles()
  const apps = useApps()

  const [typeFilter, setTypeFilter] = useState<ArticleType | ''>('')
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | ''>('')
  const [appFilter, setAppFilter] = useState<string>('')
  const [editing, setEditing] = useState<Article | null | 'new'>(null)

  // Sorting
  const [sortCol, setSortCol] = useState<SortCol>('number')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  // Inline type edit
  const [inlineEditId, setInlineEditId] = useState<string | null>(null)
  const [inlineEditSaving, setInlineEditSaving] = useState(false)

  function handleSort(col: SortCol) {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortCol(col)
      setSortDir('asc')
    }
  }

  function SortIcon({ col }: { col: SortCol }) {
    if (sortCol !== col) return <span className="ml-1 text-gray-300">↕</span>
    return <span className="ml-1 text-indigo-500">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  function SortableTh({ col, children, className }: { col: SortCol; children: React.ReactNode; className?: string }) {
    return (
      <th
        className={`text-left px-4 py-3 text-gray-600 font-medium cursor-pointer select-none hover:text-gray-900 ${className ?? ''}`}
        onClick={() => handleSort(col)}
      >
        {children}<SortIcon col={col} />
      </th>
    )
  }

  const filtered = articles.filter(a => {
    if (typeFilter && a.article_type !== typeFilter) return false
    if (statusFilter && a.status !== statusFilter) return false
    if (appFilter && !a.apps?.some(ap => ap.id === appFilter)) return false
    return true
  })

  // Apply sort
  const sorted = [...filtered].sort((a, b) => {
    let av: any, bv: any
    switch (sortCol) {
      case 'number':     av = a.number ?? 0;         bv = b.number ?? 0;         break
      case 'title':      av = a.title ?? '';          bv = b.title ?? '';         break
      case 'pub_date':   av = a.pub_date ?? '';       bv = b.pub_date ?? '';      break
      case 'article_type': av = a.article_type ?? ''; bv = b.article_type ?? ''; break
      case 'status':     av = a.status ?? '';         bv = b.status ?? '';        break
      case 'open_rate':      av = a.open_rate ?? -1;       bv = b.open_rate ?? -1;       break
      case 'recipient_count': av = a.recipient_count ?? -1; bv = b.recipient_count ?? -1; break
      case 'views':          av = a.views ?? -1;           bv = b.views ?? -1;           break
    }
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  // Top 10% open rate within the last 12 months
  const twelveMonthsAgo = new Date()
  twelveMonthsAgo.setFullYear(twelveMonthsAgo.getFullYear() - 1)
  const recentWithRates = articles.filter(
    a => a.open_rate != null && a.pub_date != null && new Date(a.pub_date) >= twelveMonthsAgo
  )
  const top10Count = Math.max(1, Math.round(recentWithRates.length * 0.1))
  const top10Ids = new Set(
    [...recentWithRates]
      .sort((a, b) => (b.open_rate ?? 0) - (a.open_rate ?? 0))
      .slice(0, top10Count)
      .map(a => a.id)
  )

  async function handleInlineTypeChange(articleId: string, newType: string) {
    setInlineEditSaving(true)
    const { error } = await supabase
      .from('articles')
      .update({ article_type: newType || null, updated_at: new Date().toISOString() })
      .eq('id', articleId)
    if (!error) patchArticle(articleId, { article_type: (newType || null) as ArticleType })
    setInlineEditId(null)
    setInlineEditSaving(false)
  }

  if (editing !== null) {
    return (
      <ArticleForm
        article={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); refresh() }}
      />
    )
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as ArticleType | '')}
            className="text-sm border border-gray-200 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All types</option>
            {(Object.entries(ARTICLE_TYPE_LABELS) as [ArticleType, string][]).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as ArticleStatus | '')}
            className="text-sm border border-gray-200 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="future">Future</option>
          </select>

          <select
            value={appFilter}
            onChange={e => setAppFilter(e.target.value)}
            className="text-sm border border-gray-200 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All apps</option>
            {apps.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>

          {(typeFilter || statusFilter || appFilter) && (
            <button
              onClick={() => { setTypeFilter(''); setStatusFilter(''); setAppFilter('') }}
              className="text-sm text-gray-500 hover:text-gray-900 px-2"
            >
              Clear filters
            </button>
          )}
        </div>

        <button
          onClick={() => setEditing('new')}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 transition-colors"
        >
          + New Article
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-4 mb-4 text-sm text-gray-500">
        <span><strong className="text-gray-900">{articles.filter(a => a.status === 'published').length}</strong> published</span>
        <span><strong className="text-gray-900">{articles.filter(a => a.status === 'scheduled').length}</strong> scheduled</span>
        <span><strong className="text-gray-900">{articles.filter(a => a.status === 'future').length}</strong> future</span>
        {filtered.length !== articles.length && (
          <span className="text-indigo-600">Showing {filtered.length} of {articles.length}</span>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading articles...</div>
      ) : error ? (
        <div className="text-center py-16 text-red-500">{error}</div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No articles match your filters.</div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <SortableTh col="number" className="w-12">#</SortableTh>
                <SortableTh col="title">Title</SortableTh>
                <SortableTh col="pub_date" className="w-32">Date</SortableTh>
                <SortableTh col="article_type" className="w-44">Type</SortableTh>
                <SortableTh col="status" className="w-28">Status</SortableTh>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Apps</th>
                <SortableTh col="views" className="w-20 text-right">Views</SortableTh>
                <SortableTh col="recipient_count" className="w-24 text-right">Recipients</SortableTh>
                <SortableTh col="open_rate" className="w-20 text-right">Open %</SortableTh>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map(article => (
                <tr
                  key={article.id}
                  onClick={() => { if (inlineEditId !== article.id) setEditing(article) }}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                  style={top10Ids.has(article.id) ? {
                    borderLeft: '3px solid #C9A04A',
                    backgroundColor: '#fffdf7',
                    fontWeight: 600,
                  } : { borderLeft: '3px solid transparent' }}
                >
                  <td className="px-4 py-3 text-gray-500 font-mono">{article.number}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">{article.title}</span>
                    {article.series && (
                      <span className="ml-2 text-xs text-gray-400">{article.series.name} #{article.series_order}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {article.pub_date ? formatDate(article.pub_date) : <span className="text-gray-300">—</span>}
                  </td>

                  {/* Inline-editable Type cell */}
                  <td
                    className="px-4 py-3"
                    onClick={e => {
                      e.stopPropagation()
                      setInlineEditId(article.id)
                    }}
                  >
                    {inlineEditId === article.id ? (
                      <select
                        autoFocus
                        disabled={inlineEditSaving}
                        defaultValue={article.article_type ?? ''}
                        onChange={e => handleInlineTypeChange(article.id, e.target.value)}
                        onBlur={() => setInlineEditId(null)}
                        className="text-xs border border-indigo-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
                        onClick={e => e.stopPropagation()}
                      >
                        <option value="">— unset —</option>
                        {(Object.entries(ARTICLE_TYPE_LABELS) as [ArticleType, string][]).map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                    ) : (
                      <span title="Click to change type">
                        {article.article_type ? (
                          <Badge className={ARTICLE_TYPE_COLORS[article.article_type as ArticleType]}>
                            {ARTICLE_TYPE_LABELS[article.article_type as ArticleType]}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-300 italic">click to set</span>
                        )}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <Badge className={STATUS_COLORS[article.status]}>
                      {article.status.charAt(0).toUpperCase() + article.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {article.apps?.slice(0, 3).map(app => (
                        <span key={app.id} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          {app.name}
                        </span>
                      ))}
                      {(article.apps?.length ?? 0) > 3 && (
                        <span className="text-xs text-gray-400">+{article.apps!.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {article.views != null ? article.views.toLocaleString() : <span className="text-gray-300 font-normal">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {article.recipient_count != null ? article.recipient_count.toLocaleString() : <span className="text-gray-300 font-normal">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {article.open_rate != null ? `${Math.round(article.open_rate)}%` : <span className="text-gray-300 font-normal">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
