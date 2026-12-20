import { useState } from 'react'
import './App.css'
import iqbalPortrait from './assets/iqbal.jpg'

import { shikwaBands } from './data/shikwa'
import { jawabBands } from './data/jawab'
import { connections } from './data/connections'
import Questions from './Questions'

const otherPoetry = [
  {
    title: 'Tarana-e-Milli',
    urdu: 'ترانۂ ملی',
    description: 'A poem reflecting on the collective identity of the Muslim world.',
  },
  {
    title: 'Tarana-e-Hind',
    urdu: 'ترانۂ ہندی',
    description: 'A famous poem expressing love for the homeland.',
  },
  {
    title: 'Bang-e-Dara',
    urdu: 'بانگِ درا',
    description: 'Selected works from Iqbal’s first Urdu collection.',
  },
  {
    title: 'Bal-e-Jibril',
    urdu: 'بالِ جبریل',
    description: 'Selected poetry and philosophical themes.',
  },
]

const READING_MODES = [
  { id: 'all', label: 'Complete study' },
  { id: 'verse', label: 'Verse only' },
]

const TRANSLATION_MODES = [
  { id: 'roman', label: 'Roman Urdu' },
  { id: 'english', label: 'English' },
]

const TEXT_SIZES = [0.9, 1, 1.15, 1.3]

/* ---------- helpers ---------- */

function getLines(text) {
  if (!text) return []
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function getCouplets(text) {
  const lines = getLines(text)
  const couplets = []
  for (let i = 0; i < lines.length; i += 2) {
    couplets.push(lines.slice(i, i + 2))
  }
  return couplets
}

// 1 -> "Stanza 1", 2 -> "Stanzas 1 and 2", 3 -> "Stanzas 1, 2 and 5"
function formatStanzas(numbers) {
  if (!numbers || numbers.length === 0) return ''
  if (numbers.length === 1) return `Stanza ${numbers[0]}`
  const head = numbers.slice(0, -1).join(', ')
  return `Stanzas ${head} and ${numbers[numbers.length - 1]}`
}

/* ---------- stanza body: verse + translation + explanation ---------- */

function StanzaBody({ band, mode, translationMode }) {
  const urduCouplets = getCouplets(band.urdu)
  const belowCouplets =
    translationMode === 'english'
      ? getCouplets(band.translation)
      : getCouplets(band.romanUrdu)

  const showVerse = mode === 'all' || mode === 'verse'

  const explanation = band.explanation || {}
  const [explOpen, setExplOpen] = useState(false)
  const [explLang, setExplLang] = useState('urdu')

  const hasAnyExplanation =
    (explanation.urdu && explanation.urdu.trim()) ||
    (explanation.roman && explanation.roman.trim()) ||
    (explanation.english && explanation.english.trim())

  const explText = explanation[explLang] || ''

  return (
    <>
      {showVerse && (
        <div className="verse">
          {urduCouplets.length > 0 ? (
            urduCouplets.map((couplet, index) => {
              const below = belowCouplets[index] || []

              return (
                <div className="couplet" key={index}>
                  <p className="sher" dir="rtl" lang="ur">
                    {couplet[0]}
                    {couplet[1] && (
                      <>
                        <br />
                        {couplet[1]}
                      </>
                    )}
                  </p>

                  {below.length > 0 ? (
                    <div
                      className={translationMode === 'english' ? 'below-en' : 'roman'}
                      dir="ltr"
                    >
                      {below.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  ) : (
                    translationMode === 'english' && (
                      <p className="below-missing">
                        English translation is not ready yet.
                      </p>
                    )
                  )}
                </div>
              )
            })
          ) : (
            <p className="empty-text">The text of this stanza will appear here.</p>
          )}
        </div>
      )}

      {mode === 'all' && (
        <div className="explain-block">
          <button
            type="button"
            className="explain-toggle"
            aria-expanded={explOpen}
            onClick={() => setExplOpen((v) => !v)}
          >
            {explOpen ? 'Hide explanation −' : 'Read explanation +'}
          </button>

          {explOpen && (
            <div className="explain-body">
              <div className="explain-langs">
                <button
                  type="button"
                  className={`explain-lang ${explLang === 'urdu' ? 'active' : ''}`}
                  onClick={() => setExplLang('urdu')}
                >
                  Urdu
                </button>
                <button
                  type="button"
                  className={`explain-lang ${explLang === 'roman' ? 'active' : ''}`}
                  onClick={() => setExplLang('roman')}
                >
                  Roman Urdu
                </button>
                <button
                  type="button"
                  className={`explain-lang ${explLang === 'english' ? 'active' : ''}`}
                  onClick={() => setExplLang('english')}
                >
                  English
                </button>
              </div>

              {hasAnyExplanation && explText ? (
                <p
                  className={explLang === 'urdu' ? 'explain-text-urdu' : 'explain-text'}
                  dir={explLang === 'urdu' ? 'rtl' : 'ltr'}
                  lang={explLang === 'urdu' ? 'ur' : 'en'}
                >
                  {explText}
                </p>
              ) : (
                <p className="empty-text">
                  The explanation in this language will appear here.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}

/* ---------- app ---------- */

function App() {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [answerIndex, setAnswerIndex] = useState(0)
  const [mode, setMode] = useState('all')
  const [translationMode, setTranslationMode] = useState('roman')
  const [sizeIndex, setSizeIndex] = useState(1)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const currentShikwa = shikwaBands[selectedIndex] || shikwaBands[0]
  const shikwaNumber = currentShikwa?.number ?? selectedIndex + 1

  // Which Jawab stanzas answer this Shikwa stanza (from connections.js)
  const link = connections.find((item) => item.shikwa === shikwaNumber)
  const answerNumbers = [
    ...new Set([...(link?.direct ?? []), ...(link?.sameTopic ?? [])]),
  ].sort((a, b) => a - b)

  const activeIndex = Math.min(answerIndex, Math.max(answerNumbers.length - 1, 0))
  const activeNumber = answerNumbers.length > 0 ? answerNumbers[activeIndex] : null
  const activeJawab = jawabBands.find((band) => band.number === activeNumber) || null

  let pairSentence
  if (answerNumbers.length === 0) {
    pairSentence = `No answer has been linked to Shikwa ${shikwaNumber} yet.`
  } else if (answerNumbers.length === 1) {
    pairSentence = `Shikwa ${shikwaNumber} is answered by Jawab-e-Shikwa Stanza ${answerNumbers[0]}.`
  } else {
    pairSentence = `Shikwa ${shikwaNumber} is answered across Jawab-e-Shikwa ${formatStanzas(answerNumbers)}.`
  }

  const selectShikwa = (index) => {
    setSelectedIndex(index)
    setAnswerIndex(0)
  }

  const closeMenu = () => setMobileMenuOpen(false)

  return (
    <div className="website" id="home">
      <header className="header">
        <a className="logo" href="#home" aria-label="Iqbal — Word & Wisdom home">
          <span className="logo-copy">
            <strong>Iqbal — Word & Wisdom</strong>
            <small>THE POETRY OF ALLAMA IQBAL</small>
          </span>
        </a>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <nav aria-label="Main navigation" className={mobileMenuOpen ? 'open' : ''}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#dialogue" onClick={closeMenu}>Shikwa-o-Jawab</a>
          <a href="#sawal-o-jawab" onClick={closeMenu}>Sawal o Jawab</a>
          <a href="#complete-shikwa" onClick={closeMenu}>Shikwa</a>
          <a href="#complete-jawab" onClick={closeMenu}>Jawab-e-Shikwa</a>
          <a href="#other-poetry" onClick={closeMenu}>Other Poetry</a>
          <a href="#about" onClick={closeMenu}>About</a>
        </nav>
      </header>

      <main>
        <section className="hero-archive">
          <video
            className="hero-archive-bg"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            onLoadedData={(e) => {
              e.currentTarget.muted = true
              e.currentTarget.play().catch(() => {})
            }}
          >
            <source src="/hero-book.mp4" type="video/mp4" />
          </video>

          <div className="hero-archive-content">
            <p className="kicker">The poetry and thought of Allama Iqbal</p>

            <h1>Allama Iqbal — Word & Wisdom</h1>

            <div className="ornament" aria-hidden="true">
              <span />
              <i className="ornament-dot" />
              <span />
            </div>

            <p className="hero-subtitle">When Shikwa spoke, Jawab answered.</p>

            <p className="hero-description">
              A literary conversation read through the original Urdu, Roman
              Urdu, translation and explanation.
            </p>

            <div className="hero-buttons">
              <a href="#dialogue" className="primary-btn">
                Begin reading Shikwa-o-Jawab →
              </a>
              <a href="#complete-shikwa" className="secondary-btn">
                All poems
              </a>
            </div>

            <div className="hero-caption">AN INDEPENDENT DIGITAL POETRY ARCHIVE</div>
          </div>
        </section>

        <section className="section alt iqbal-section">
          <div className="portrait-inner">
            <figure className="mount">
              <img src={iqbalPortrait} alt="Portrait of Allama Muhammad Iqbal" />
              <figcaption>Allama Muhammad Iqbal</figcaption>
            </figure>

            <div className="portrait-copy">
              <p className="kicker">The poet & philosopher</p>
              <h2>Allama Muhammad Iqbal</h2>
              <p>
                Explore the ideas, poetry and intellectual legacy of one of the
                most influential voices in Urdu and Persian literature.
              </p>
              <a className="text-link" href="#about">
                About this archive →
              </a>
            </div>
          </div>
        </section>

        {/* ============ SHIKWA-O-JAWAB ============ */}
        <section className="reading" id="dialogue">
          <div className="reading-head">
            <p className="kicker">The complaint & the answer</p>
            <h2>Shikwa-o-Jawab</h2>
            <div className="ornament" aria-hidden="true">
              <span />
              <i className="ornament-dot" />
              <span />
            </div>
            <p className="reading-intro">
              Read each complaint beside the answer given to it, stanza by
              stanza.
            </p>
          </div>

          <div className="reading-rule" aria-hidden="true" />

          <div className="reading-body">
            {/* One bar: reading mode + translation language + text size */}
            <div className="toolbar" role="group" aria-label="Reading options">
              {READING_MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`tool ${mode === item.id ? 'active' : ''}`}
                  onClick={() => setMode(item.id)}
                >
                  {item.label}
                </button>
              ))}

              <div className="tool translation-tool">
                <span className="tool-label">Translation in</span>
                <select
                  className="translation-select"
                  value={translationMode}
                  onChange={(e) => setTranslationMode(e.target.value)}
                  aria-label="Choose the language shown below each verse"
                >
                  {TRANSLATION_MODES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tool size-tool">
                <span className="tool-label">Text size</span>
                <button
                  type="button"
                  className="size-btn"
                  aria-label="Smaller text"
                  disabled={sizeIndex === 0}
                  onClick={() => setSizeIndex((i) => Math.max(0, i - 1))}
                >
                  A−
                </button>
                <button
                  type="button"
                  className="size-btn"
                  aria-label="Larger text"
                  disabled={sizeIndex === TEXT_SIZES.length - 1}
                  onClick={() =>
                    setSizeIndex((i) => Math.min(TEXT_SIZES.length - 1, i + 1))
                  }
                >
                  A+
                </button>
              </div>
            </div>

            {/* Change the Shikwa stanza; the Jawab follows it */}
            <div className="stanza-nav">
              <button
                type="button"
                className="nav-btn"
                disabled={selectedIndex === 0}
                onClick={() => selectShikwa(Math.max(0, selectedIndex - 1))}
              >
                ← Previous Shikwa
              </button>

              <select
                className="shikwa-select"
                value={selectedIndex}
                onChange={(e) => selectShikwa(Number(e.target.value))}
                aria-label="Jump to a Shikwa stanza"
              >
                {shikwaBands.map((band, index) => (
                  <option key={band.id ?? band.number} value={index}>
                    Shikwa {band.number}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="nav-btn"
                disabled={selectedIndex >= shikwaBands.length - 1}
                onClick={() =>
                  selectShikwa(Math.min(shikwaBands.length - 1, selectedIndex + 1))
                }
              >
                Next Shikwa →
              </button>
            </div>

            {/* The one sentence above both pages */}
            <p className="pair-note" aria-live="polite">
              {pairSentence}
            </p>

            <div className="reader" style={{ '--scale': TEXT_SIZES[sizeIndex] }}>
              {/* ---------- SHIKWA ---------- */}
              <article className="panel" id="shikwa">
                {/* empty row so both Urdu titles sit on the same line */}
                <div className="switch-row spacer" aria-hidden="true" />

                <div className="leaf" key={`shikwa-${selectedIndex}`}>
                  <header className="panel-head">
                    <span className="col-urdu">شکوہ</span>
                    <span className="col-en">Shikwa · the complaint</span>
                    <h3>Stanza {shikwaNumber}</h3>
                  </header>

                  {currentShikwa ? (
                    <StanzaBody
                      band={currentShikwa}
                      mode={mode}
                      translationMode={translationMode}
                    />
                  ) : (
                    <p className="empty-text">Shikwa has not been added yet.</p>
                  )}
                </div>
              </article>

              {/* ---------- JAWAB ---------- */}
              <article className="panel" id="jawab">
                <div className="switch-row">
                  {answerNumbers.length > 0 && (
                    <div className="switcher" role="tablist" aria-label="Choose an answer">
                      {answerNumbers.map((num, i) => {
                        const hasText = jawabBands.some((b) => b.number === num)

                        return (
                          <button
                            key={num}
                            type="button"
                            role="tab"
                            aria-selected={i === activeIndex}
                            title={
                              hasText
                                ? `Jawab-e-Shikwa Stanza ${num}`
                                : `Stanza ${num} has not been added yet`
                            }
                            className={`switch-num ${i === activeIndex ? 'active' : ''} ${
                              hasText ? '' : 'missing'
                            }`}
                            onClick={() => setAnswerIndex(i)}
                          >
                            {num}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="leaf" key={`jawab-${selectedIndex}-${activeNumber ?? 'none'}`}>
                  <header className="panel-head">
                    <span className="col-urdu">جوابِ شکوہ</span>
                    <span className="col-en">Jawab-e-Shikwa · the answer</span>
                    <h3>
                      {activeNumber !== null ? `Stanza ${activeNumber}` : 'No stanza linked'}
                    </h3>
                  </header>

                  {activeNumber !== null ? (
                    activeJawab ? (
                      <StanzaBody
                        band={activeJawab}
                        mode={mode}
                        translationMode={translationMode}
                      />
                    ) : (
                      <p className="empty-text">
                        The text of Jawab-e-Shikwa Stanza {activeNumber} will
                        appear here.
                      </p>
                    )
                  ) : (
                    <p className="empty-text">
                      No answer has been linked to this stanza yet.
                    </p>
                  )}
                </div>
              </article>
            </div>

            {/* ---------- ek hi Sawal o Jawab, Shikwa band se juda ---------- */}
      {/* ---------- ek hi Sawal o Jawab, Shikwa band se juda ---------- */}
                  {mode === 'all' && (
                    <section className="sawal-section" id="sawal-o-jawab">
                      <div className="sawal-container">
                        <Questions key={shikwaNumber} poem="shikwa" number={shikwaNumber} />
                      </div>
                    </section>
                  )}
          </div>
        </section>

        <section className="section alt" id="complete-shikwa">
          <div className="section-heading">
            <p className="kicker">The complaint</p>
            <h2>Complete Shikwa</h2>
            <p className="reading-intro">
              The poem in its original order, with Urdu, Roman Urdu,
              translation and explanation.
            </p>
          </div>

          <div className="frontispiece">
            <span className="urdu-name">شکوہ</span>
            <p>The complete verified text will be set here. Forthcoming.</p>
          </div>
        </section>

        <section className="section" id="complete-jawab">
          <div className="section-heading">
            <p className="kicker">The answer</p>
            <h2>Complete Jawab-e-Shikwa</h2>
            <p className="reading-intro">
              The reply in its original order, with the same notes as Shikwa.
            </p>
          </div>

          <div className="frontispiece">
            <span className="urdu-name">جوابِ شکوہ</span>
            <p>The complete verified text will be set here. Forthcoming.</p>
          </div>
        </section>

        <section className="section alt" id="other-poetry">
          <div className="section-heading">
            <p className="kicker">Further reading</p>
            <h2>Other Poetry of Iqbal</h2>
          </div>

          <ol className="contents-list">
            {otherPoetry.map((poem, index) => (
              <li className="contents-row" key={poem.title}>
                <span className="contents-no">{index + 1}.</span>
                <span className="contents-title">
                  {poem.title}
                  <small>{poem.description}</small>
                </span>
                <span className="contents-leader" aria-hidden="true" />
                <span className="contents-urdu">{poem.urdu}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" id="about">
          <div className="section-heading">
            <p className="kicker">About this project</p>
            <h2>A space to read, reflect and understand.</h2>
          </div>

          <p className="about-text">
            An independent educational project to make Iqbal’s poetry easier to
            read and study. It offers the original Urdu, Roman Urdu,
            translation, explanation and reliable literary references, so that
            each complaint in Shikwa can be read beside the answer it received.
          </p>

          <div className="colophon">
            <p className="kicker">Colophon</p>
            <p>
              The pairing of stanzas draws on a recorded recitation with
              commentary, Yusuf Salim Chishti’s Sharah Bang-e-Dara, and Syed
              Abid Ali Abid’s analysis of the two poems.
            </p>
          </div>
        </section>
      </main>

      <footer>
        <div className="ornament" aria-hidden="true">
          <span />
          <i className="ornament-dot" />
          <span />
        </div>
        <h3>Iqbal — Word & Wisdom</h3>
        <p>An independent educational reading project.</p>
        <a href="#home">BACK TO TOP ↑</a>
      </footer>
    </div>
  )
}

export default App