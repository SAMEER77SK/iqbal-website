
import { useState } from 'react'

// Split poetry into individual lines
function getPoetryLines(text) {
  if (!text) return []
  return text.split('\n').map((line) => line.trim()).filter(Boolean)
}

// Render Urdu couplets with their corresponding Roman Urdu
export function renderPoetry(urduText, romanText = '') {
  const urduLines = getPoetryLines(urduText)
  const romanLines = getPoetryLines(romanText)

  const couplets = []

  for (let i = 0; i < urduLines.length; i += 2) {
    couplets.push({
      urdu: urduLines.slice(i, i + 2),
      roman: romanLines.slice(i, i + 2),
    })
  }

  return couplets.map((couplet, index) => (
    <div className="poetry-couplet" key={index}>
      <p className="sher" dir="rtl" lang="ur">
        {couplet.urdu.map((line, lineIndex) => (
          <span key={lineIndex}>
            {line}
            {lineIndex === 0 && couplet.urdu[1] && <br />}
          </span>
        ))}
      </p>

      {couplet.roman.length > 0 && (
        <div className="roman-couplet" dir="ltr">
          {couplet.roman.map((line, lineIndex) => (
            <p key={lineIndex}>{line}</p>
          ))}
        </div>
      )}
    </div>
  ))
}

export default function PoetryBandView({
  band,
  collapsibleCommentary = false,
  defaultExpanded = true,
  compact = false,
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  if (!band) return null

  const hasVocabulary =
    Array.isArray(band.vocabulary) && band.vocabulary.length > 0

  return (
    <div className={`band-study-body ${compact ? 'is-compact' : ''}`}>

      {/* URDU WITH ROMAN URDU */}
      <div className="dialogue-detail">
        <span className="detail-label">
          ORIGINAL URDU · اصل اردو
        </span>

        <div className="poetry-text">
          {band.urdu ? (
            renderPoetry(band.urdu, band.romanUrdu)
          ) : (
            <p className="empty-state">Urdu text will appear here.</p>
          )}
        </div>
      </div>

      {/* ENGLISH TRANSLATION */}
      <div className="dialogue-detail text-detail">
        <span className="detail-label">ENGLISH TRANSLATION</span>
        <p className="translation-copy">
          {band.translation || 'Translation will appear here.'}
        </p>
      </div>

      {/* EXPLANATION AND VOCABULARY */}
      <div className="dialogue-detail commentary-block">
        {collapsibleCommentary ? (
          <button
            type="button"
            className="tashreeh-toggle"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((prev) => !prev)}
          >
            <span className="detail-label">
              EXPLANATION · تشریح {hasVocabulary ? '& VOCABULARY' : ''}
            </span>

            <span className="toggle-indicator">
              {isExpanded ? 'Hide Notes −' : 'Read Tashreeh +'}
            </span>
          </button>
        ) : (
          <span className="detail-label">EXPLANATION · تشریح</span>
        )}

        {(!collapsibleCommentary || isExpanded) && (
          <div className="commentary-content">
            <p className="explanation-copy">
              {band.explanation || 'Explanation will appear here.'}
            </p>

            {hasVocabulary && (
              <div className="vocab-box">
                <span className="vocab-heading">
                  KEY VOCABULARY · فرہنگ
                </span>

                <dl className="vocab-list">
                  {band.vocabulary.map((entry, idx) => (
                    <div className="vocab-item" key={idx}>
                      <dt>{entry.word || entry.term}</dt>
                      <dd>{entry.meaning || entry.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
