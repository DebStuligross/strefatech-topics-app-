import { useState, useRef, useEffect } from 'react'
import { supabase } from '../supabase'

interface Message {
  role: 'user' | 'assistant'
  text: string
}

const EXAMPLE_QUESTIONS = [
  'Which article types am I publishing the most?',
  'What apps have I covered most recently?',
  'Which articles had the highest open rates?',
  'What topics in my backlog would make good deep dives?',
  'Have I covered any topics more than once?',
  'What gaps do you see in my content coverage?',
]

export default function AskView() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || loading) return

    setMessages(prev => [...prev, { role: 'user', text: q }])
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ask', {
        body: { question: q },
      })

      if (fnError) {
        // Try to extract the real error message from the response body
        let msg = fnError.message
        try {
          const body = await (fnError as any).context?.json()
          if (body?.error) msg = body.error
        } catch {}
        throw new Error(msg)
      }
      if (data?.error) throw new Error(data.error)

      setMessages(prev => [...prev, { role: 'assistant', text: data.answer }])
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong.')
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      ask(input)
    }
  }

  const isEmpty = messages.length === 0

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">

      {/* Message area */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">

        {/* Empty state */}
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center px-4">
            <div>
              <div className="text-3xl mb-2">✦</div>
              <h2 className="text-lg font-semibold text-gray-800">Ask about your content</h2>
              <p className="text-sm text-gray-500 mt-1 max-w-md">
                Ask anything about your articles, apps, open rates, coverage gaps, or backlog ideas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center max-w-2xl">
              {EXAMPLE_QUESTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="text-xs bg-white border border-gray-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50 rounded-full px-3 py-1.5 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-sm'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex justify-start">
            <div className="max-w-2xl bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm">
              ⚠ {error}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-200 pt-4">
        {!isEmpty && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {EXAMPLE_QUESTIONS.slice(0, 3).map(q => (
              <button
                key={q}
                onClick={() => ask(q)}
                disabled={loading}
                className="text-xs text-gray-500 hover:text-indigo-600 border border-gray-200 hover:border-indigo-300 rounded-full px-2.5 py-1 transition-colors disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question… (Enter to send, Shift+Enter for new line)"
            disabled={loading}
            className="flex-1 resize-none text-sm border border-gray-200 rounded-xl px-4 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 leading-relaxed"
            style={{ maxHeight: '120px' }}
            onInput={e => {
              const el = e.currentTarget
              el.style.height = 'auto'
              el.style.height = Math.min(el.scrollHeight, 120) + 'px'
            }}
          />
          <button
            onClick={() => ask(input)}
            disabled={loading || !input.trim()}
            className="flex-none px-4 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5 text-center">
          Powered by Claude — answers are based on your live database
        </p>
      </div>
    </div>
  )
}
