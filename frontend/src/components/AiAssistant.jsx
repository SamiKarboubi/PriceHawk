import { useState } from "react"
import { Link } from "react-router-dom"
import { Bot, Search, Sparkles } from "lucide-react"
import { api, errorMessage } from "../api"
import { Alert, Spinner } from "./Feedback"

const EXAMPLES = [
  "A quiet laptop for programming under 1200 euros",
  "A 27 inch monitor for photo editing",
  "Wireless headphones for long flights",
]

/** Split "- Product name: reason" lines into structured suggestions. */
function parseSuggestions(text) {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf(":")
      return separator > 0 && separator < 80
        ? { name: line.slice(0, separator).trim(), reason: line.slice(separator + 1).trim() }
        : { name: null, reason: line }
    })
}

export default function AiAssistant() {
  const [prompt, setPrompt] = useState("")
  const [answer, setAnswer] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const ask = async (event) => {
    event.preventDefault()
    if (!prompt.trim() || loading) return
    setLoading(true)
    setError("")
    setAnswer("")
    try {
      setAnswer(await api.recommend(prompt.trim()))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const suggestions = answer ? parseSuggestions(answer) : []

  return (
    <div className="card relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-brand-200 to-purple-200 opacity-50 blur-3xl" />

      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 text-white shadow-lg shadow-brand-500/30">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">AI shopping advisor</h2>
            <p className="text-sm text-slate-500">Describe your needs, get five concrete product ideas.</p>
          </div>
        </div>

        <form onSubmit={ask} className="mt-6 space-y-3">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="I need a laptop for programming and some light gaming, budget around 1200 euros..."
            className="input resize-y"
          />
          <div className="flex flex-wrap items-center gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setPrompt(example)}
                className="chip border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"
              >
                {example}
              </button>
            ))}
            <button type="submit" disabled={loading || !prompt.trim()} className="btn-primary ml-auto">
              {loading ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {loading ? "Thinking..." : "Get recommendations"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-5">
            <Alert>{error}</Alert>
          </div>
        )}

        {suggestions.length > 0 && (
          <ul className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white/70">
            {suggestions.map((item, index) => (
              <li key={index} className="flex animate-fade-in items-start gap-4 p-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  {item.name && <p className="font-semibold text-slate-900">{item.name}</p>}
                  <p className="text-sm text-slate-600">{item.reason}</p>
                </div>
                {item.name && (
                  <Link
                    to={`/search?q=${encodeURIComponent(item.name)}`}
                    className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                  >
                    <Search className="h-3.5 w-3.5" /> Compare
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
