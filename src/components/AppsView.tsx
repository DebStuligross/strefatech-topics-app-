import { useState, useEffect, Fragment, useMemo } from 'react'
import { supabase, ARTICLE_TYPE_LABELS, ARTICLE_TYPE_COLORS, type ArticleType } from '../supabase'
import Badge from './Badge'

interface ArticleRef {
  id: string
  number: number
  title: string
  pub_date: string | null
  article_type: ArticleType | null
  status: string
}

interface AppWithArticles {
  id: string
  name: string
  category: string | null
  url: string | null
  articles: ArticleRef[]
}

type Period = 3 | 6 | 9 | 12 | 0  // months; 0 = all time

const PERIODS: { value: Period; label: string }[] = [
  { value: 3,  label: 'Last 3 months' },
  { value: 6,  label: 'Last 6 months' },
  { value: 9,  label: 'Last 9 months' },
  { value: 12, label: 'Last year' },
  { value: 0,  label: 'All time' },
]

function getCutoff(months: Period): Date | null {
  if (months === 0) return null
  const d = new Date()
  d.setMonth(d.getMonth() - months)
  return d
}

export default function AppsView() {
  const [apps, setApps] = useState<AppWithArticles[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<Period>(0)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data } = await supabase
        .from('apps')
        .select(`
          *,
          article_apps(
            article:articles(id, number, title, pub_date, article_type, status)
          )
        `)
        .order('name')

      if (data) {
        const normalized: AppWithArticles[] = data.map((app: any) => ({
          id: app.id,
          name: app.name,
          category: app.category,
          url: app.url,
          articles: (app.article_apps ?? [])
            .map((row: any) => row.article)
            .filter(Boolean)
            .sort((a: ArticleRef, b: ArticleRef) => b.number - a.number),
        }))
        setApps(normalized)
      }
      setLoading(false)
    }
    load()
  }, [])

  // Apply period filter to each app's articles, then sort by filtered count
  const displayed = useMemo(() => {
    const cutoff = getCutoff(period)
    return apps
      .map(app => ({
        ...app,
        visibleArticles: cutoff
          ? app.articles.filter(a => a.pub_date && new Date(a.pub_date + 'T12:00:00') >= cutoff)
          : app.articles,
        totalCount: app.articles.length,
      }))
      .filter(app =>
        // hide apps with 0 mentions in the selected window (unless all-time)
        (period === 0 || app.visibleArticles.length > 0) &&
        (!search || app.name.toLowerCase().includes(search.toLowerCase()))
      )
      .sort((a, b) =>
        b.visibleArticles.length - a.visibleArticles.length || a.name.localeCompare(b.name)
      )
  }, [apps, period, search])

  function toggle(id: string) {
    setExpanded(prev => (prev === id ? null : id))
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          type="text"
          placeholder="Search apps…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="text-sm border border-gray-200 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-56"
        />

        <select
          value={period}
          onChange={e => { setPeriod(Number(e.target.value) as Period); setExpanded(null) }}
          className="text-sm border border-gray-200 rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {PERIODS.map(p => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        <span className="text-sm text-gray-500">{displayed.length} apps</span>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading apps…</div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No apps match your filters.</div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">App</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium w-36">Category</th>
                <th className="text-right px-4 py-3 text-gray-600 font-medium w-32">Mentions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayed.map(app => (
                <Fragment key={app.id}>
                  {/* App row */}
                  <tr
                    onClick={() => toggle(app.id)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <span className="flex items-center gap-2">
                        <span
                          className="text-gray-400 text-[10px] inline-block transition-transform duration-150"
                          style={{ transform: expanded === app.id ? 'rotate(90deg)' : 'rotate(0deg)' }}
                        >
                          ▶
                        </span>
                        {app.name}
                        {app.url && (
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-xs text-indigo-400 hover:text-indigo-600"
                          >
                            ↗
                          </a>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {app.category ?? <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1.5 justify-end">
                        <span className="inline-flex items-center justify-center bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full w-7 h-7">
                          {app.visibleArticles.length}
                        </span>
                        {period !== 0 && app.totalCount !== app.visibleArticles.length && (
                          <span className="text-gray-300 text-xs">/ {app.totalCount}</span>
                        )}
                      </span>
                    </td>
                  </tr>

                  {/* Expanded articles */}
                  {expanded === app.id && (
                    <tr>
                      <td colSpan={3} className="p-0 bg-indigo-50/40 border-b border-indigo-100">
                        {app.visibleArticles.length === 0 ? (
                          <p className="pl-12 py-3 text-gray-400 text-xs italic">No articles in this time window.</p>
                        ) : (
                          <table className="w-full text-sm">
                            <tbody>
                              {app.visibleArticles.map(article => (
                                <tr key={article.id} className="border-t border-indigo-100 first:border-t-0">
                                  <td className="pl-12 pr-3 py-2 text-gray-400 font-mono text-xs w-14">
                                    #{article.number}
                                  </td>
                                  <td className="px-3 py-2 text-gray-800">{article.title}</td>
                                  <td className="px-3 py-2 text-gray-500 text-xs w-28 whitespace-nowrap">
                                    {article.pub_date ? formatDate(article.pub_date) : <span className="text-gray-300">—</span>}
                                  </td>
                                  <td className="px-3 py-2 w-36">
                                    {article.article_type ? (
                                      <Badge className={ARTICLE_TYPE_COLORS[article.article_type]}>
                                        {ARTICLE_TYPE_LABELS[article.article_type]}
                                      </Badge>
                                    ) : null}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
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
