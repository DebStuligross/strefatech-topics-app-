import { useState } from 'react'
import ArticleList from './components/ArticleList'
import IdeasBacklog from './components/IdeasBacklog'
import PlanningView from './components/PlanningView'
import AppsView from './components/AppsView'
import AskView from './components/AskView'

type Tab = 'articles' | 'ideas' | 'planning' | 'apps' | 'ask'

export default function App() {
  const [tab, setTab] = useState<Tab>('articles')

  const tabs: { id: Tab; label: string }[] = [
    { id: 'articles', label: 'Articles' },
    { id: 'ideas', label: 'Ideas' },
    { id: 'planning', label: 'Planning' },
    { id: 'apps', label: 'Apps' },
    { id: 'ask', label: '✦ Ask' },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FAF8F4' }}>
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between" style={{ backgroundColor: '#254C5D', borderBottom: '3px solid #C9A04A' }}>
        <div className="flex items-center gap-4">
          <img src="/logo.png" alt="StrefaTECH" className="h-10 w-auto" />
          <div>
            <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Raleway, sans-serif' }}>StrefaTECH Topics</h1>
            <p className="text-sm" style={{ color: '#C9A04A' }}>Article tracker &amp; planner</p>
          </div>
        </div>
        <nav className="flex gap-1 rounded-lg p-1" style={{ backgroundColor: '#1d3d4b' }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-1.5 rounded-md text-sm font-medium transition-colors"
              style={tab === t.id
                ? { backgroundColor: '#C9A04A', color: '#2C3E50' }
                : { color: '#d4e2ec' }}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Content */}
      <main className="px-6 py-6 max-w-7xl mx-auto">
        {tab === 'articles' && <ArticleList />}
        {tab === 'ideas' && <IdeasBacklog onPromote={() => setTab('articles')} />}
        {tab === 'planning' && <PlanningView />}
        {tab === 'apps' && <AppsView />}
        {tab === 'ask' && <AskView />}
      </main>
    </div>
  )
}
