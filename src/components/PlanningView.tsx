import { useArticles } from '../hooks/useData'
import { ARTICLE_TYPE_LABELS, ARTICLE_TYPE_COLORS, type ArticleType } from '../supabase'
import Badge from './Badge'

const ARTICLE_TYPES = Object.keys(ARTICLE_TYPE_LABELS) as ArticleType[]
const TYPE_BAR_COLORS: Record<ArticleType, string> = {
  friday_finds: '#3b82f6',
  deep_dive: '#a855f7',
  how_to: '#22c55e',
  opinion_essay: '#f59e0b',
  my_ai_confessions: '#f43f5e',
  app_overview: '#14b8a6',
}

export default function PlanningView() {
  const { articles, loading } = useArticles()

  if (loading) return <div className="text-center py-16 text-gray-400">Loading...</div>

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // --- Rolling calendar: 4 weeks back + 4 weeks forward ---
  const weeks = buildWeeks(today, 8, -4)
  // Include all articles with a pub_date (published + scheduled)
  const calendarArticles = articles.filter(a => a.pub_date)

  // Map pub_date -> article
  const byDate: Record<string, typeof articles[0][]> = {}
  calendarArticles.forEach(a => {
    if (!a.pub_date) return
    if (!byDate[a.pub_date]) byDate[a.pub_date] = []
    byDate[a.pub_date].push(a)
  })

  // --- Type balance: last 20 published articles ---
  const last20 = articles
    .filter(a => a.status === 'published')
    .slice(0, 20)

  const typeCounts = ARTICLE_TYPES.reduce<Record<ArticleType, number>>((acc, t) => {
    acc[t] = last20.filter(a => a.article_type === t).length
    return acc
  }, {} as Record<ArticleType, number>)

  const maxCount = Math.max(...Object.values(typeCounts), 1)

  // Last time each type was used
  const lastUsed: Record<ArticleType, string | null> = {} as any
  ARTICLE_TYPES.forEach(t => {
    const match = articles.find(a => a.article_type === t && a.status === 'published' && a.pub_date)
    lastUsed[t] = match?.pub_date ?? null
  })

  return (
    <div className="grid grid-cols-5 gap-6">
      {/* Rolling Calendar - 3/5 width */}
      <div className="col-span-3">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Rolling Calendar (±4 weeks)</h2>
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {weeks.map((week, wi) => {
            const isPast = week.end < today
            const articlesThisWeek = week.days.flatMap(d => byDate[formatDateKey(d)] ?? [])
            return (
              <div
                key={wi}
                className={`flex border-b border-gray-100 last:border-0 ${isPast ? 'opacity-50' : ''}`}
              >
                {/* Week label */}
                <div className="w-28 shrink-0 px-3 py-3 border-r border-gray-100 bg-gray-50">
                  <div className="text-xs font-medium text-gray-500">
                    {formatWeekLabel(week.start)}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {formatWeekLabel(week.end)}
                  </div>
                </div>

                {/* Articles */}
                <div className="flex-1 px-3 py-2.5 min-h-[52px] flex flex-wrap items-center gap-2">
                  {articlesThisWeek.length === 0 ? (
                    <span className="text-xs text-gray-300 italic">
                      {isPast ? 'No issue' : 'Empty — nothing scheduled'}
                    </span>
                  ) : (
                    articlesThisWeek.map(a => (
                      <div key={a.id} className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 font-mono">#{a.number}</span>
                        <span className="text-sm text-gray-800 font-medium">{a.title}</span>
                        <Badge className={ARTICLE_TYPE_COLORS[a.article_type as ArticleType]}>
                          {ARTICLE_TYPE_LABELS[a.article_type as ArticleType]}
                        </Badge>
                        <Badge className={a.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}>
                          {a.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Type Balance - 2/5 width */}
      <div className="col-span-2">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Type Balance
          <span className="ml-2 text-sm font-normal text-gray-400">(last 20 published)</span>
        </h2>
        <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
          {ARTICLE_TYPES.map(t => {
            const count = typeCounts[t]
            const pct = (count / maxCount) * 100
            const last = lastUsed[t]
            const daysSinceLast = last ? daysBetween(new Date(last + 'T12:00:00'), today) : null
            const overdue = daysSinceLast !== null && daysSinceLast > 60

            return (
              <div key={t}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-700">{ARTICLE_TYPE_LABELS[t]}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{count}</span>
                    {overdue && (
                      <span className="text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">overdue</span>
                    )}
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: count === 0 ? '4px' : `${pct}%`,
                      backgroundColor: TYPE_BAR_COLORS[t],
                      opacity: count === 0 ? 0.3 : 1,
                    }}
                  />
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {last
                    ? `Last: ${formatDateShort(last)} (${daysSinceLast}d ago)`
                    : 'Never published'}
                </div>
              </div>
            )
          })}
        </div>

        {/* Insights */}
        <div className="mt-4 bg-indigo-50 border border-indigo-100 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-2">Rhythm Check</h3>
          <ul className="space-y-1">
            {ARTICLE_TYPES.filter(t => {
              const last = lastUsed[t]
              if (!last) return true
              return daysBetween(new Date(last + 'T12:00:00'), today) > 45
            }).map(t => (
              <li key={t} className="text-sm text-indigo-800">
                • Consider a <strong>{ARTICLE_TYPE_LABELS[t]}</strong>
                {lastUsed[t]
                  ? ` — last was ${daysBetween(new Date(lastUsed[t]! + 'T12:00:00'), today)}d ago`
                  : ' — none published yet'}
              </li>
            ))}
            {ARTICLE_TYPES.every(t => {
              const last = lastUsed[t]
              return last && daysBetween(new Date(last + 'T12:00:00'), today) <= 45
            }) && (
              <li className="text-sm text-green-700">All article types covered recently!</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

// ---- helpers ----

interface Week { start: Date; end: Date; days: Date[] }

function buildWeeks(from: Date, count: number, offsetWeeks = 0): Week[] {
  // Find the start of the current week (Sunday), then shift by offsetWeeks
  const weekStart = new Date(from)
  weekStart.setDate(from.getDate() - from.getDay() + offsetWeeks * 7)

  const weeks: Week[] = []
  for (let i = 0; i < count; i++) {
    const start = new Date(weekStart)
    start.setDate(weekStart.getDate() + i * 7)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    const days: Date[] = []
    for (let d = 0; d < 7; d++) {
      const day = new Date(start)
      day.setDate(start.getDate() + d)
      days.push(day)
    }
    weeks.push({ start, end, days })
  }
  return weeks
}

function formatDateKey(d: Date) {
  return d.toISOString().split('T')[0]
}

function formatWeekLabel(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatDateShort(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function daysBetween(a: Date, b: Date) {
  return Math.round(Math.abs(b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))
}
