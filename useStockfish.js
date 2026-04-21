import { useEffect, useRef, useState, useCallback } from 'react'

export const ENGINE_STATUS = {
  IDLE: 'idle',
  LOADING: 'loading',
  READY: 'ready',
  ERROR: 'error',
}

export function useStockfish() {
  const [status, setStatus] = useState(ENGINE_STATUS.IDLE)
  const workerRef = useRef(null)
  const resolveRef = useRef(null)
  const bufferRef = useRef([])
  const queueRef = useRef([])

  useEffect(() => {
    setStatus(ENGINE_STATUS.LOADING)

    const worker = new Worker('/stockfish-worker.js')
    workerRef.current = worker

    worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data)

      if (line.startsWith('error:')) {
        setStatus(ENGINE_STATUS.ERROR)
        return
      }

      if (line === 'readyok') {
        setStatus(ENGINE_STATUS.READY)
        return
      }

      bufferRef.current.push(line)

      if (line.startsWith('bestmove')) {
        const resolve = resolveRef.current
        resolveRef.current = null
        const result = [...bufferRef.current]
        bufferRef.current = []
        if (resolve) resolve(result)
        // Process next in queue
        const next = queueRef.current.shift()
        if (next) next()
      }
    }

    worker.onerror = (err) => {
      console.error('Stockfish worker error:', err)
      setStatus(ENGINE_STATUS.ERROR)
    }

    worker.postMessage('init')

    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  const analyze = useCallback((fen, depth = 18) => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) return reject(new Error('No worker'))

      const task = () => {
        bufferRef.current = []
        resolveRef.current = resolve
        workerRef.current.postMessage('stop')
        workerRef.current.postMessage(`position fen ${fen}`)
        workerRef.current.postMessage(`go depth ${depth}`)
      }

      if (!resolveRef.current) {
        task()
      } else {
        queueRef.current.push(task)
      }
    })
  }, [])

  const stop = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage('stop')
    }
    resolveRef.current = null
    bufferRef.current = []
    queueRef.current = []
  }, [])

  return { status, analyze, stop }
}

// Parse Stockfish output lines into structured data
export function parseEngineOutput(lines) {
  const multipvMap = {}

  for (const line of lines) {
    if (!line.startsWith('info') || !line.includes('score') || !line.includes(' pv ')) continue
    const mpMatch = line.match(/multipv (\d+)/)
    const mp = mpMatch ? parseInt(mpMatch[1]) : 1
    // Keep latest line per multipv
    multipvMap[mp] = line
  }

  const bestmoveLine = lines.find(l => l.startsWith('bestmove'))
  const bestmove = bestmoveLine ? bestmoveLine.split(' ')[1] : null
  const ponder = bestmoveLine ? (bestmoveLine.split(' ')[3] ?? null) : null

  const pvs = Object.entries(multipvMap).map(([mp, line]) => {
    const cpMatch = line.match(/score cp (-?\d+)/)
    const mateMatch = line.match(/score mate (-?\d+)/)
    const pvMatch = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?(?:\s[a-h][1-8][a-h][1-8][qrbn]?)*)/)
    const depthMatch = line.match(/depth (\d+)/)

    let score = 0
    let isMate = false
    let mateIn = 0

    if (mateMatch) {
      isMate = true
      mateIn = parseInt(mateMatch[1])
      score = mateIn > 0 ? 30000 : -30000
    } else if (cpMatch) {
      score = parseInt(cpMatch[1])
    }

    const moves = pvMatch ? pvMatch[1].trim().split(/\s+/) : []

    return {
      rank: parseInt(mp),
      score,        // centipawns, from side-to-move perspective
      isMate,
      mateIn,
      moves,
      depth: depthMatch ? parseInt(depthMatch[1]) : 0,
    }
  })

  pvs.sort((a, b) => a.rank - b.rank)

  return { pvs, bestmove, ponder }
}
