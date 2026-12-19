import { useEffect, useState } from 'react'
import {
  adminLogin, adminQuestions, deleteQuestion, deleteAnswer,
  getAdmin, saveAdminToken, clearAdminToken,
} from './api'

export default function Admin() {
  const [admin, setAdmin] = useState(() => getAdmin())
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [reported, setReported] = useState(false)
  const [list, setList] = useState(null)

  function logout() {
    clearAdminToken()
    setAdmin(null)
    setList(null)
  }

  async function load() {
    setError('')
    try {
      setList(await adminQuestions(admin.token, reported))
    } catch (e) {
      if (e.status === 401) logout()
      else setError(e.message)
    }
  }

  useEffect(() => {
    if (admin) load()
  }, [admin, reported])

  async function login(e) {
    e.preventDefault()
    setError('')
    try {
      const { token } = await adminLogin(user.trim(), pass)
      saveAdminToken(token)
      setAdmin(getAdmin())
      setPass('')
    } catch {
      setError('Galat username ya password')
    }
  }

  async function remove(kind, id) {
    const msg =
      kind === 'q'
        ? 'Ye sawal aur iske saare answers hamesha ke liye delete ho jayenge. Pakka?'
        : 'Ye answer hamesha ke liye delete ho jayega. Pakka?'
    if (!window.confirm(msg)) return
    try {
      if (kind === 'q') await deleteQuestion(admin.token, id)
      else await deleteAnswer(admin.token, id)
      load()
    } catch (e) {
      if (e.status === 401) logout()
      else setError(e.message)
    }
  }

  if (!admin) {
    return (
      <main className="admin">
        <h2>Admin</h2>
        <form className="qa-form" onSubmit={login}>
          <input className="qa-input" placeholder="Username" value={user} onChange={(e) => setUser(e.target.value)} />
          <input className="qa-input" type="password" placeholder="Password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <p className="qa-actions">
            <button className="qa-link" type="submit">Login →</button>
          </p>
          {error && <p className="qa-note">{error}</p>}
        </form>
      </main>
    )
  }

  return (
    <main className="admin">
      <h2>Admin</h2>
      <p className="qa-note">
        Logged in: {admin.name}. Answer dene ke liye site par jaiye, wahan har sawal ke neeche Answer milega.
      </p>
      <p className="qa-actions">
        <a className="qa-link" href="/">← Site par jao</a>
        <span className="qa-sep">·</span>
        <button className="qa-link" onClick={() => setReported(false)} disabled={!reported}>Saare sawal</button>
        <span className="qa-sep">·</span>
        <button className="qa-link" onClick={() => setReported(true)} disabled={reported}>Report hue</button>
        <span className="qa-sep">·</span>
        <button className="qa-link" onClick={logout}>Logout</button>
      </p>

      {error && <p className="qa-note">{error}</p>}
      {list === null && <p className="qa-note">Load ho raha hai...</p>}
      {list?.length === 0 && <p className="qa-note">Koi sawal nahi.</p>}

      {list?.map((q) => (
        <div className="qa-thread" key={q.id}>
          <p className="qa-note">
            {q.poem} {q.stanzaNumber} · reports: {q.reportCount}
          </p>
          <p className="qa-q">
            <span className="qa-name">{q.readerName}</span> {q.text}
          </p>
          <p className="qa-actions">
            <button className="qa-link qa-danger" onClick={() => remove('q', q.id)}>Sawal delete</button>
          </p>

          {q.answers.length > 0 && (
            <div className="qa-answers">
              {q.answers.map((a) => (
                <div className="qa-answer" key={a.id}>
                  <p className="qa-a-text">
                    <span className="qa-name">{a.readerName}</span>
                    {a.admin && <span className="qa-admin">Admin</span>}
                    {a.text}
                  </p>
                  <p className="qa-actions">
                    <span className="qa-note">reports: {a.reportCount}</span>
                    <span className="qa-sep">·</span>
                    <button className="qa-link qa-danger" onClick={() => remove('a', a.id)}>Delete</button>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </main>
  )
}