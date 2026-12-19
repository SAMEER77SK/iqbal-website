import { useEffect, useState } from 'react'
import {
  getStanzaId, getQuestions, askQuestion, answerQuestion,
  reportQuestion, reportAnswer, deleteQuestion, deleteAnswer,
  getAdmin, clearAdminToken,
} from './api'

/* ---------- helpers ---------- */

// "14 Dec", or "14 Dec 2025" if it is from another year
function shortDate(value) {
  const d = new Date(value)
  if (isNaN(d)) return ''
  const opts = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('en-GB', opts)
}

const byTime = (a, b) => new Date(a.createdAt) - new Date(b.createdAt)

// Admin answers first, then oldest to newest
const answerOrder = (a, b) => (a.admin === b.admin ? byTime(a, b) : a.admin ? -1 : 1)

/* ---------- "Que 1 · Sameer · 14 Dec :" ---------- */
function Label({ kind, n, name, admin, date, replyTo }) {
  return (
    <span className="qa-label">
      <span className="qa-no">{kind} {n}</span>
      <span className="qa-dot">·</span>
      {admin ? <span className="qa-admin">Admin</span> : <span className="qa-name">{name}</span>}
      {replyTo && <span className="qa-replyto">↩ {replyTo}</span>}
      {date && (
        <>
          <span className="qa-dot">·</span>
          <span className="qa-date">{shortDate(date)}</span>
        </>
      )}
      <span className="qa-colon">:</span>
    </span>
  )
}

/* ---------- small form: name + text ---------- */
function PostForm({ admin, placeholder, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(localStorage.getItem('readerName') || '')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [msg, setMsg] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!text.trim() || (!admin && !name.trim())) {
      setMsg(admin ? 'Please write something.' : 'Please enter your name and your text.')
      return
    }
    setSending(true)
    setMsg('')
    try {
      if (!admin) localStorage.setItem('readerName', name.trim())
      await onSubmit({ name: admin ? null : name.trim(), text: text.trim() })
    } catch (err) {
      if (err.status === 429) setMsg('You are posting too fast. Please try again in a minute.')
      else if (err.status === 401) setMsg('Your admin login has expired. Please log in again at /admin.')
      else setMsg('Could not post. Please try again.')
      setSending(false)
    }
  }

  return (
    <form className="qa-form" onSubmit={submit}>
      {admin ? (
        <p className="qa-note">
          Posting as <span className="qa-admin">Admin</span>
        </p>
      ) : (
        <input
          className="qa-input"
          placeholder="Your name"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <textarea
        className="qa-input"
        placeholder={placeholder}
        maxLength={1000}
        rows={3}
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
      />
      <p className="qa-actions">
        <button className="qa-link" type="submit" disabled={sending}>
          {sending ? 'Posting…' : submitLabel}
        </button>
        <span className="qa-sep">·</span>
        <button className="qa-link" type="button" onClick={onCancel}>Cancel</button>
      </p>
      {msg && <p className="qa-note">{msg}</p>}
    </form>
  )
}

/* ---------- Answer · Report · Delete ---------- */
function Actions({ onAnswer, onReport, isReported, onDelete }) {
  return (
    <p className="qa-actions">
      <button type="button" className="qa-link" onClick={onAnswer}>Answer</button>
      <span className="qa-sep">·</span>
      <button type="button" className="qa-link" onClick={onReport} disabled={isReported}>
        {isReported ? 'Reported' : 'Report'}
      </button>
      {onDelete && (
        <>
          <span className="qa-sep">·</span>
          <button type="button" className="qa-link qa-danger" onClick={onDelete}>Delete</button>
        </>
      )}
    </p>
  )
}

/* ---------- whole section ---------- */
export default function Questions({ poem, number }) {
  const [admin, setAdmin] = useState(() => getAdmin())
  const [stanzaId, setStanzaId] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [askOpen, setAskOpen] = useState(false)
  const [replyTo, setReplyTo] = useState(null) // { questionId, parentAnswerId }
  const [reported, setReported] = useState({})
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let alive = true
    setQuestions(null)
    setLoadError('')
    setStanzaId(null)
    getStanzaId(poem, number)
      .then((id) => {
        if (!alive) return
        if (!id) {
          setQuestions([])
          return
        }
        setStanzaId(id)
        return getQuestions(id).then((q) => alive && setQuestions(q))
      })
      .catch(() => alive && setLoadError('Questions could not be loaded right now. Please try again in a moment.'))
    return () => {
      alive = false
    }
  }, [poem, number])

  const reload = () => getQuestions(stanzaId).then(setQuestions)

  function checkAuth(err) {
    if (err.status === 401) {
      clearAdminToken()
      setAdmin(null)
      setNotice('Your admin login has expired. Please log in again at /admin.')
    }
  }

  async function submitQuestion({ name, text }) {
    try {
      await askQuestion(stanzaId, name, text, admin?.token)
      setAskOpen(false)
      await reload()
    } catch (err) {
      checkAuth(err)
      throw err
    }
  }

  async function submitAnswer({ name, text }) {
    try {
      await answerQuestion(
        replyTo.questionId,
        { readerName: name, text, parentAnswerId: replyTo.parentAnswerId },
        admin?.token
      )
      setReplyTo(null)
      await reload()
    } catch (err) {
      checkAuth(err)
      throw err
    }
  }

  async function report(kind, id) {
    try {
      if (kind === 'q') await reportQuestion(id)
      else await reportAnswer(id)
      setReported((r) => ({ ...r, [kind + id]: true }))
    } catch {
      /* ignore */
    }
  }

  async function remove(kind, id) {
    const msg =
      kind === 'q'
        ? 'This question and all its answers will be deleted permanently. Are you sure?'
        : 'This answer will be deleted permanently. Are you sure?'
    if (!window.confirm(msg)) return
    try {
      if (kind === 'q') await deleteQuestion(admin.token, id)
      else await deleteAnswer(admin.token, id)
      await reload()
    } catch (err) {
      checkAuth(err)
      if (err.status !== 401) setNotice('Could not delete. Please try again.')
    }
  }

  const openAnswer = (questionId, parentAnswerId) => {
    setAskOpen(false)
    setReplyTo({ questionId, parentAnswerId })
  }
  const isOpen = (questionId, parentAnswerId) =>
    replyTo?.questionId === questionId && replyTo?.parentAnswerId === parentAnswerId

  const answerForm = (
    <PostForm
      admin={admin}
      placeholder="Write your answer…"
      submitLabel="Post answer →"
      onSubmit={submitAnswer}
      onCancel={() => setReplyTo(null)}
    />
  )

  const ordered = [...(questions || [])].sort(byTime)
  const count = ordered.length

  return (
    <section className="qa" aria-label="Sawal o Jawab">
      <header className="qa-head">
        <h4 className="qa-title">Sawal o Jawab</h4>
        <p className="qa-sub">Questions about Shikwa {number} and its answer</p>
        {stanzaId && !askOpen && (
          <button
            type="button"
            className="qa-link qa-ask"
            onClick={() => {
              setReplyTo(null)
              setAskOpen(true)
            }}
          >
            Ask a question +
          </button>
        )}
      </header>

      {notice && <p className="qa-note qa-center">{notice}</p>}

      {stanzaId && askOpen && (
        <div className="qa-compose">
          <PostForm
            admin={admin}
            placeholder={`Ask about Shikwa ${number} or its answer…`}
            submitLabel="Post question →"
            onSubmit={submitQuestion}
            onCancel={() => setAskOpen(false)}
          />
        </div>
      )}

      {loadError && <p className="qa-note qa-center">{loadError}</p>}
      {!loadError && questions === null && <p className="qa-note qa-center">Loading questions…</p>}
      {questions?.length === 0 && (
        <p className="qa-note qa-center">No questions yet. Be the first to ask.</p>
      )}

      {count > 0 && (
        <p className="qa-count">{count} {count === 1 ? 'question' : 'questions'}</p>
      )}

      {ordered.map((q, qi) => {
        const answers = [...q.answers].sort(answerOrder)
        const numById = Object.fromEntries(answers.map((a, i) => [a.id, i + 1]))

        return (
          <article className="qa-thread" key={q.id}>
            {/* ---- question ---- */}
            <div className="qa-row">
              <Label kind="Que" n={qi + 1} name={q.readerName} date={q.createdAt} />
              <div className="qa-body">
                <p className="qa-text qa-q">{q.text}</p>
                <Actions
                  onAnswer={() => openAnswer(q.id, null)}
                  onReport={() => report('q', q.id)}
                  isReported={reported['q' + q.id]}
                  onDelete={admin ? () => remove('q', q.id) : null}
                />
                {isOpen(q.id, null) && answerForm}
              </div>
            </div>

            {/* ---- answers ---- */}
            {answers.length > 0 && (
              <div className="qa-answers">
                {answers.map((a, ai) => {
                  const replyLabel = a.parentAnswerId
                    ? numById[a.parentAnswerId]
                      ? `Ans ${numById[a.parentAnswerId]}`
                      : 'removed answer'
                    : null

                  return (
                    <div className="qa-row" key={a.id}>
                      <Label
                        kind="Ans"
                        n={ai + 1}
                        name={a.readerName}
                        admin={a.admin}
                        date={a.createdAt}
                        replyTo={replyLabel}
                      />
                      <div className="qa-body">
                        <p className="qa-text qa-a-text">{a.text}</p>
                        <Actions
                          onAnswer={() => openAnswer(q.id, a.id)}
                          onReport={() => report('a', a.id)}
                          isReported={reported['a' + a.id]}
                          onDelete={admin ? () => remove('a', a.id) : null}
                        />
                        {isOpen(q.id, a.id) && answerForm}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}