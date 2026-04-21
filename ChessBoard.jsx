import { useMemo } from 'react'
import { Chess } from 'chess.js'
import { FILES, RANKS, PIECE_SVG_CHARS, sqToCoords } from '../lib/chess.js'

const SQ_SIZE = 60

export default function ChessBoard({ fen, flipped = false, lastMove = null, highlights = {}, arrows = [], squareSize = SQ_SIZE }) {
  const board = useMemo(() => {
    if (!fen) return null
    try {
      const g = new Chess(fen)
      return g.board()
    } catch { return null }
  }, [fen])

  if (!board) return (
    <div style={{ width: squareSize * 8, height: squareSize * 8, background: '#1a1a2e', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555' }}>
      Load a game to start
    </div>
  )

  const ranks = flipped ? [...RANKS].reverse() : RANKS
  const files = flipped ? [...FILES].reverse() : FILES
  const bSize = squareSize * 8

  return (
    <div style={{ position: 'relative', width: bSize, height: bSize, userSelect: 'none', flexShrink: 0 }}>
      {/* Board squares + pieces */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(8, ${squareSize}px)`,
        width: bSize, height: bSize,
        borderRadius: 8,
        overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.4)',
      }}>
        {ranks.map((rank, ri) =>
          files.map((file, fi) => {
            const sq = file + rank
            const isLight = (ri + fi) % 2 === 0
            const isLastFrom = lastMove?.from === sq
            const isLastTo = lastMove?.to === sq
            const isHighlighted = highlights[sq]

            const piece = (() => {
              const ri2 = flipped ? 7 - ri : ri
              const fi2 = flipped ? 7 - fi : fi
              return board[ri2]?.[fi2]
            })()

            let bg = isLight ? 'var(--sq-light)' : 'var(--sq-dark)'
            if (isLastFrom || isLastTo) bg = isLight ? 'var(--sq-light-hl)' : 'var(--sq-dark-hl)'
            if (isHighlighted === 'best') bg = isLight ? '#7fc97f' : '#4ea64e'
            if (isHighlighted === 'check') bg = '#ff4444'

            const pieceKey = piece ? (piece.color + piece.type.toUpperCase()) : null

            return (
              <div key={sq} style={{
                width: squareSize, height: squareSize,
                background: bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative',
                transition: 'background 0.2s ease',
              }}>
                {/* Rank label */}
                {fi === 0 && (
                  <span style={{
                    position: 'absolute', top: 2, left: 3,
                    fontSize: 10, fontWeight: 700, lineHeight: 1,
                    color: isLight ? 'var(--sq-dark)' : 'var(--sq-light)',
                    opacity: 0.8,
                  }}>{rank}</span>
                )}
                {/* File label */}
                {ri === 7 && (
                  <span style={{
                    position: 'absolute', bottom: 2, right: 3,
                    fontSize: 10, fontWeight: 700, lineHeight: 1,
                    color: isLight ? 'var(--sq-dark)' : 'var(--sq-light)',
                    opacity: 0.8,
                  }}>{file}</span>
                )}
                {/* Piece */}
                {pieceKey && (
                  <span style={{
                    fontSize: squareSize * 0.72,
                    lineHeight: 1,
                    display: 'block',
                    filter: piece.color === 'w'
                      ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.7)) drop-shadow(0 0 1px rgba(0,0,0,0.9))'
                      : 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))',
                    transition: 'transform 0.15s ease',
                  }}>
                    {PIECE_SVG_CHARS[pieceKey]}
                  </span>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* SVG Overlay: arrows */}
      <svg
        style={{ position: 'absolute', top: 0, left: 0, width: bSize, height: bSize, pointerEvents: 'none', overflow: 'visible' }}
        viewBox={`0 0 ${bSize} ${bSize}`}
      >
        <defs>
          {['green', 'blue', 'orange', 'red'].map(c => {
            const fill = { green: '#22c55e', blue: '#3b82f6', orange: '#f97316', red: '#ef4444' }[c]
            return (
              <marker key={c} id={`arrow-${c}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill={fill} opacity="0.9" />
              </marker>
            )
          })}
        </defs>
        {arrows.map((arrow, i) => {
          const from = sqToCoords(arrow.from, flipped, squareSize)
          const to = sqToCoords(arrow.to, flipped, squareSize)

          // Shorten arrow to not overlap arrowhead
          const dx = to.x - from.x
          const dy = to.y - from.y
          const shortened = 0.82
          const ex = from.x + dx * shortened
          const ey = from.y + dy * shortened

          const color = arrow.color || 'green'
          const strokeColor = { green: '#22c55e', blue: '#3b82f6', orange: '#f97316', red: '#ef4444' }[color] || '#22c55e'

          return (
            <line
              key={i}
              x1={from.x} y1={from.y}
              x2={ex} y2={ey}
              stroke={strokeColor}
              strokeWidth={squareSize * 0.12}
              strokeOpacity={0.82}
              strokeLinecap="round"
              markerEnd={`url(#arrow-${color})`}
            />
          )
        })}
      </svg>
    </div>
  )
}
