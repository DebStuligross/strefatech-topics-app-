import { useState, useEffect, useCallback } from 'react'
import { supabase, type Article, type App, type Idea, type Series } from '../supabase'

export function useArticles() {
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('articles')
      .select(`
        *,
        series(*),
        apps:article_apps(app:apps(*))
      `)
      .order('number', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      // Flatten the nested app join: [{app: {...}}] -> [App]
      const normalized = (data ?? []).map((a: any) => ({
        ...a,
        apps: (a.apps ?? []).map((row: any) => row.app),
      }))
      setArticles(normalized)
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  function patchArticle(id: string, changes: Partial<Article>) {
    setArticles(prev => prev.map(a => a.id === id ? { ...a, ...changes } : a))
  }

  return { articles, loading, error, refresh: fetch, patchArticle }
}

export function useApps() {
  const [apps, setApps] = useState<App[]>([])

  useEffect(() => {
    supabase.from('apps').select('*').order('name').then(({ data }) => {
      if (data) setApps(data)
    })
  }, [])

  return apps
}

export function useSeries() {
  const [series, setSeries] = useState<Series[]>([])

  useEffect(() => {
    supabase.from('series').select('*').order('name').then(({ data }) => {
      if (data) setSeries(data)
    })
  }, [])

  return series
}

export function useIdeas() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('ideas')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setIdeas(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { ideas, loading, refresh: fetch }
}
