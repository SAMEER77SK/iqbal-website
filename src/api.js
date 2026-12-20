const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080'

async function request(path, { method = 'GET', body, token, headers: extraHeaders } = {}) {
  const headers = { ...(extraHeaders || {}) }
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(data?.error || 'Kuch gadbad ho gayi')
    err.status = res.status
    throw err
  }
  return data
}

const idCache = {}
function stanzaIds(poem) {
  if (!idCache[poem]) {
    idCache[poem] = request(`/api/poems/${poem}/stanzas`)
      .then((list) => Object.fromEntries(list.map((s) => [s.number, s.id])))
      .catch((err) => {
        delete idCache[poem]
        throw err
      })
  }
  return idCache[poem]
}

export async function getStanzaId(poem, number) {
  const ids = await stanzaIds(poem)
  return ids[number]
}

const TOKEN_KEY = 'adminToken'

function readPayload(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(part))
  } catch {
    return null
  }
}

export function getAdmin() {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return null
  const p = readPayload(token)
  if (!p || !p.exp || p.exp * 1000 <= Date.now()) {
    localStorage.removeItem(TOKEN_KEY)
    return null
  }
  return { token, name: p.sub }
}

export const saveAdminToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearAdminToken = () => localStorage.removeItem(TOKEN_KEY)

export const getQuestions = (stanzaId) => request(`/api/stanzas/${stanzaId}/questions`)

export const askQuestion = (stanzaId, readerName, text, token) =>
  request(`/api/stanzas/${stanzaId}/questions`, {
    method: 'POST',
    token,
    body: { readerName, text },
  })

export const updateQuestion = (questionId, text, editToken) =>
  request(`/api/questions/${questionId}`, {
    method: 'PATCH',
    headers: editToken ? { 'X-Edit-Token': editToken } : undefined,
    body: { text, editToken },
  })

export const deleteOwnQuestion = (questionId, editToken) =>
  request(`/api/questions/${questionId}?editToken=${encodeURIComponent(editToken || '')}`, {
    method: 'DELETE',
    headers: editToken ? { 'X-Edit-Token': editToken } : undefined,
  })

export const answerQuestion = (questionId, { readerName, text, parentAnswerId }, token) =>
  request(`/api/questions/${questionId}/answers`, {
    method: 'POST',
    token,
    body: { readerName, text, parentAnswerId },
  })

export const reportQuestion = (id) => request(`/api/questions/${id}/report`, { method: 'POST' })
export const reportAnswer = (id) => request(`/api/answers/${id}/report`, { method: 'POST' })

export const adminLogin = (username, password) =>
  request('/api/admin/login', { method: 'POST', body: { username, password } })

export const adminQuestions = (token, reported) =>
  request(`/api/admin/questions?reported=${reported}`, { token })

export const deleteQuestion = (token, id) =>
  request(`/api/admin/questions/${id}`, { method: 'DELETE', token })

export const deleteAnswer = (token, id) =>
  request(`/api/admin/answers/${id}`, { method: 'DELETE', token })