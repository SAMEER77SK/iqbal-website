import { useEffect, useState } from 'react'
import {
  getStanzaId,
  getQuestions,
  askQuestion,
  updateQuestion,
  deleteOwnQuestion,
  answerQuestion,
  deleteQuestion,
  deleteAnswer,
  getAdmin,
  clearAdminToken,
} from './api'

const ADMIN_BADGE = 'SCHOLAR'
const OWNER_KEYS_STORAGE = 'myQuestionKeys'

function getOwnerKeys() {
  try {
    return JSON.parse(localStorage.getItem(OWNER_KEYS_STORAGE) || '{}')
  } catch {
    return {}
  }
}

function saveOwnerKey(questionId, key) {
  if (!questionId || !key) return
  const next = { ...getOwnerKeys(), [questionId]: key }
  localStorage.setItem(OWNER_KEYS_STORAGE, JSON.stringify(next))
}

function removeOwnerKey(questionId) {
  if (!questionId) return
  const next = { ...getOwnerKeys() }
  delete next[questionId]
  localStorage.setItem(OWNER_KEYS_STORAGE, JSON.stringify(next))
}

function shortDate(value) {
  const d = new Date(value)
  if (isNaN(d)) return ''
  const opts = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('en-GB', opts)
}

const byTime = (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
const answerOrder = (a, b) => (a.admin === b.admin ? byTime(a, b) : a.admin ? -1 : 1)

function Label({ kind, n, name, admin, date, replyTo }) {
  return (
    <span className="qa-label">
      <span className="qa-no">{kind} {n}</span>
      {admin ? (
        <span className="qa-admin">{ADMIN_BADGE}</span>
      ) : (
        <span className="qa-name">{name}</span>
      )}
      {replyTo && <span className="qa-replyto">↩ {replyTo}</span>}
      {date && (
        <>
          <span className="qa-dot">·</span>
          <span className="qa-date">{shortDate(date)}</span>
        </>
      )}
    </span>
  )
}

function PostForm({
  admin,
  initialText = '',
  hideName = false,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(localStorage.getItem('readerName') || '')
  const [text, setText] = useState(initialText)
  const [sending, setSending] = useState(false)
  const [msg, setMsg] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!text.trim() || (!admin && !hideName && !name.trim())) {
      setMsg(admin || hideName ? 'Please write something.' : 'Please enter your name and your text.')
      return
    }
    setSending(true)
    setMsg('')
    try {
      if (!admin && !hideName) localStorage.setItem('readerName', name.trim())
      await onSubmit({
        name: admin || hideName ? null : name.trim(),
        text: text.trim(),
      })
    } catch (err) {
      if (err.status === 429) setMsg('You are posting too fast. Please try again in a minute.')
      else if (err.status === 401) setMsg('Your admin login has expired. Please log in again at /admin.')
      else if (err.status === 403) setMsg('You are not allowed to modify this question.')
      else setMsg('Could not save. Please try again.')
      setSending(false)
    }
  }

  return (
    <form className="qa-form" onSubmit={submit}>
      {admin && !hideName && (
        <p className="qa-note">
          Posting as <span className="qa-admin">{ADMIN_BADGE}</span>
        </p>
      )}
      {!admin && !hideName && (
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
        maxLength={500}
        rows={3}
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
      />
      <p className="qa-actions">
        <button className="qa-link" type="submit" disabled={sending}>
          {sending ? 'Saving…' : submitLabel}
        </button>
        <span className="qa-sep">·</span>
        <button className="qa-link" type="button" onClick={onCancel}>
          Cancel
        </button>
      </p>
      {msg && <p className="qa-note">{msg}</p>}
    </form>
  )
}

function Actions({ onAnswer, onEdit, onDelete }) {
  const buttons = [
    onAnswer && (
      <button key="answer" type="button" className="qa-link" onClick={onAnswer}>
        Answer
      </button>
    ),
    onEdit && (
      <button key="edit" type="button" className="qa-link" onClick={onEdit}>
        Edit
      </button>
    ),
    onDelete && (
      <button key="delete" type="button" className="qa-link qa-danger" onClick={onDelete}>
        Delete
      </button>
    ),
  ].filter(Boolean)

  if (buttons.length === 0) return null

  return (
    <p className="qa-actions">
      {buttons.map((btn, idx) => (
        <span key={btn.key}>
          {idx > 0 && <span className="qa-sep">·</span>}
          {btn}
        </span>
      ))}
    </p>
  )
}

export default function Questions({ poem, number }) {
  const [admin, setAdmin] = useState(() => getAdmin())
  const [ownerKeys, setOwnerKeys] = useState(() => getOwnerKeys())
  const [stanzaId, setStanzaId] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [threadOpen, setThreadOpen] = useState(false)
  const [askOpen, setAskOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [replyTo, setReplyTo] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let alive = true
    setQuestions(null)
    setLoadError('')
    setStanzaId(null)
    setThreadOpen(false)
    setAskOpen(false)
    setEditingId(null)
    setReplyTo(null)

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
      .catch(() =>
        alive &&
        setLoadError('Questions could not be loaded right now. Please try again in a moment.')
      )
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
      const created = await askQuestion(stanzaId, name, text, admin?.token)
      const qId = created?.question?.id ?? created?.id
      const editToken = created?.editToken
      if (qId && editToken) {
        saveOwnerKey(qId, editToken)
        setOwnerKeys(getOwnerKeys())
      }
      setAskOpen(false)
      setThreadOpen(true)
      await reload()
    } catch (err) {
      checkAuth(err)
      throw err
    }
  }

  async function submitEdit(questionId, { text }) {
    const editToken = ownerKeys[questionId]
    await updateQuestion(questionId, text, editToken)
    setEditingId(null)
    await reload()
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

  async function remove(kind, id) {
    const msg =
      kind === 'q'
        ? 'This question and all its answers will be deleted permanently. Are you sure?'
        : 'This answer will be deleted permanently. Are you sure?'
    if (!window.confirm(msg)) return

    try {
      if (kind === 'q') {
        if (admin) {
          await deleteQuestion(admin.token, id)
        } else if (ownerKeys[id]) {
          await deleteOwnQuestion(id, ownerKeys[id])
        }
        removeOwnerKey(id)
        setOwnerKeys(getOwnerKeys())
      } else {
        await deleteAnswer(admin.token, id)
      }
      await reload()
    } catch (err) {
      checkAuth(err)
      if (err.status !== 401) setNotice('Could not delete. Please try again.')
    }
  }

  const openAnswer = (questionId, parentAnswerId = null) => {
    setAskOpen(false)
    setEditingId(null)
    setThreadOpen(true)
    setReplyTo({ questionId, parentAnswerId })
  }

  const openEdit = (questionId) => {
    setAskOpen(false)
    setReplyTo(null)
    setThreadOpen(true)
    setEditingId(questionId)
  }

  const isOpen = (questionId, parentAnswerId = null) =>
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
        <button
          type="button"
          className="qa-title-btn"
          aria-expanded={threadOpen}
          onClick={() => setThreadOpen((v) => !v)}
        >
          <h4 className="qa-title">Sawal o Jawab</h4>
        </button>

        <div className="ornament" aria-hidden="true">
          <span />
          <i className="ornament-dot" />
          <span />
        </div>

        <div className="qa-head-actions">
          {stanzaId && (
            <button
              type="button"
              className="qa-link qa-ask"
              onClick={() => {
                setThreadOpen(true)
                setReplyTo(null)
                setEditingId(null)
                setAskOpen((v) => !v)
              }}
            >
              + Ask a question
            </button>
          )}

          {count > 0 && (
            <button
              type="button"
              className="qa-link qa-toggle-threads"
              aria-expanded={threadOpen}
              onClick={() => setThreadOpen((v) => !v)}
            >
              {threadOpen ? 'Hide questions −' : 'View questions +'}
            </button>
          )}
        </div>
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

      {threadOpen && (
        <>
          {loadError && <p className="qa-note qa-center">{loadError}</p>}
          {!loadError && questions === null && (
            <p className="qa-note qa-center">Loading questions…</p>
          )}
          {questions?.length === 0 && (
            <p className="qa-note qa-center">No questions yet. Be the first to ask.</p>
          )}

          {count > 0 && (
            <p className="qa-count">
              {count} {count === 1 ? 'QUESTION' : 'QUESTIONS'}
            </p>
          )}

          {ordered.map((q, qi) => {
            const answers = [...q.answers].sort(answerOrder)
            const numById = Object.fromEntries(answers.map((a, i) => [a.id, i + 1]))
            const isOwner = Boolean(ownerKeys[q.id])
            const canDeleteQuestion = Boolean(admin || isOwner)

            return (
              <article className="qa-thread" key={q.id}>
                <div className="qa-row">
                  <Label kind="Q" n={qi + 1} name={q.readerName} date={q.createdAt} />
                  <Actions
                    onAnswer={() => openAnswer(q.id, null)}
                    onEdit={isOwner ? () => openEdit(q.id) : null}
                    onDelete={canDeleteQuestion ? () => remove('q', q.id) : null}
                  />
                  <div className="qa-body">
                    {editingId === q.id ? (
                      <PostForm
                        admin={false}
                        hideName={true}
                        initialText={q.text}
                        placeholder="Edit your question…"
                        submitLabel="Save changes →"
                        onSubmit={(data) => submitEdit(q.id, data)}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : (
                      <p className="qa-text qa-q">{q.text}</p>
                    )}
                    {isOpen(q.id, null) && answerForm}
                  </div>
                </div>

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
                          <Actions onDelete={admin ? () => remove('a', a.id) : null} />
                          <div className="qa-body">
                            <p className="qa-text qa-a-text">{a.text}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </article>
            )
          })}
        </>
      )}
    </section>
  )
}