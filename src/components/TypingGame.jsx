import { useState, useEffect, useRef, useCallback } from 'react'
import { words } from '../data/words'
import { getRecords, saveRecord, calcStreak, checkedToday, todayBest } from '../data/records'
import './TypingGame.css'

const GAME_DURATION = 60 // 游戏时长（秒）

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function TypingGame() {
  const [phase, setPhase] = useState('idle') // idle | playing | result
  const [queue, setQueue] = useState([])
  const [current, setCurrent] = useState(null)
  const [input, setInput] = useState('')
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [shake, setShake] = useState(false)
  const [flash, setFlash] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [records, setRecords] = useState([])
  const [showRecords, setShowRecords] = useState(false)
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  // 載入紀錄
  useEffect(() => {
    setRecords(getRecords())
  }, [])

  const nextWord = useCallback((q) => {
    if (q.length === 0) {
      // 词库用完，重新洗牌
      const newQ = shuffle(words)
      setCurrent(newQ[0])
      setQueue(newQ.slice(1))
    } else {
      setCurrent(q[0])
      setQueue(q.slice(1))
    }
  }, [])

  const startGame = () => {
    const shuffled = shuffle(words)
    setCurrent(shuffled[0])
    setQueue(shuffled.slice(1))
    setScore(0)
    setMissed(0)
    setInput('')
    setTimeLeft(GAME_DURATION)
    setPhase('playing')
  }

  const stopGame = () => {
    clearInterval(timerRef.current)
    setPhase('idle')
    setInput('')
  }

  // 遊戲結束時自動儲存成績
  useEffect(() => {
    if (phase === 'result') {
      const updated = saveRecord({ score, missed })
      setRecords(updated)
    }
  }, [phase])

  // 倒计时
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          setPhase('result')
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [phase])

  // 自动聚焦输入框
  useEffect(() => {
    if (phase === 'playing') {
      inputRef.current?.focus()
    }
  }, [phase, current])

  const handleInput = (e) => {
    const val = e.target.value.toLowerCase()
    setInput(val)

    if (!current) return

    const target = current.romaji
    if (val === target) {
      // 答对
      setScore((s) => s + 1)
      setFlash(true)
      setTimeout(() => setFlash(false), 300)
      setInput('')
      nextWord(queue)
    } else if (!target.startsWith(val)) {
      // 输错
      setMissed((m) => m + 1)
      setShake(true)
      setTimeout(() => setShake(false), 400)
      setInput('')
    }
  }

  const timerColor =
    timeLeft > 20 ? '#4ade80' : timeLeft > 10 ? '#facc15' : '#f87171'

  const streak = calcStreak(records)
  const doneToday = checkedToday(records)
  const best = todayBest(records)
  const todayRecords = records.filter(
    (r) => r.date === new Date().toISOString().slice(0, 10)
  )

  return (
    <div className="game-container">
      <h1 className="title">日本語タイピング</h1>

      {phase === 'idle' && !showRecords && (
        <div className="panel">
          <div className="checkin-banner">
            <div className="streak">
              <span className="streak-fire">🔥</span>
              <span className="streak-num">{streak}</span>
              <span className="streak-label">日連続</span>
            </div>
            <div className={`checkin-badge ${doneToday ? 'done' : 'pending'}`}>
              {doneToday ? '✅ 本日打卡完了' : '⏳ まだ打卡していません'}
            </div>
          </div>

          {best && (
            <div className="today-best">
              今日ベスト&nbsp;&nbsp;
              <span className="best-score">{best.score}</span> 問正解
              &nbsp;·&nbsp;正確率 <span className="best-acc">{best.accuracy}%</span>
            </div>
          )}

          <p className="desc">ローマ字で日本語を入力するゲームです</p>
          <p className="desc small">制限時間: {GAME_DURATION}秒</p>
          <button className="btn-start" onClick={startGame}>
            スタート
          </button>
          {records.length > 0 && (
            <button className="btn-records" onClick={() => setShowRecords(true)}>
              📊 履歴を見る ({records.length}件)
            </button>
          )}
        </div>
      )}

      {phase === 'idle' && showRecords && (
        <div className="panel records-panel">
          <div className="records-header">
            <h2>📊 打卡履歴</h2>
            <button className="btn-close" onClick={() => setShowRecords(false)}>✕</button>
          </div>
          <div className="records-list">
            {records.slice(0, 50).map((r, i) => (
              <div key={i} className="record-row">
                <span className="rec-date">{r.date} {r.time}</span>
                <span className="rec-score">✅ {r.score}</span>
                <span className="rec-miss">❌ {r.missed}</span>
                <span className="rec-acc">{r.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'playing' && current && (
        <div className="panel">
          <div className="timer-bar-wrap">
            <div
              className="timer-bar"
              style={{
                width: `${(timeLeft / GAME_DURATION) * 100}%`,
                background: timerColor,
              }}
            />
          </div>
          <div className="stats">
            <span>⏱ <strong style={{ color: timerColor }}>{timeLeft}</strong>s</span>
            <span>✅ {score}</span>
            <span>❌ {missed}</span>
            <button
              className={`btn-hint-toggle ${showHint ? 'active' : ''}`}
              onClick={() => setShowHint((v) => !v)}
              title="Toggle romaji hint"
            >
              {showHint ? '💡 Hint ON' : '💡 Hint OFF'}
            </button>
          </div>

          <div className={`word-card ${flash ? 'flash' : ''}`}>
            <div className="word">{current.word}</div>
            <div className="reading">{current.reading}</div>
          </div>

          <input
            ref={inputRef}
            className={`type-input ${shake ? 'shake' : ''}`}
            value={input}
            onChange={handleInput}
            placeholder="ここに入力..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />

          {showHint && (
            <div className="hint">
              {current.romaji.split('').map((ch, i) => (
                <span
                  key={i}
                  className={
                    i < input.length
                      ? input[i] === ch
                        ? 'hint-ok'
                        : 'hint-err'
                      : 'hint-pending'
                  }
                >
                  {ch}
                </span>
              ))}
            </div>
          )}

          <button className="btn-stop" onClick={stopGame}>
            ■ Stop
          </button>
        </div>
      )}

      {phase === 'result' && (
        <div className="panel result">
          <h2>結果</h2>
          {todayRecords.length === 1 && (
            <div className="firstcheckin-badge">🎉 本日初打卡！</div>
          )}
          <div className="result-stats">
            <div className="result-item">
              <span className="result-label">正解数</span>
              <span className="result-value correct">{score}</span>
            </div>
            <div className="result-item">
              <span className="result-label">ミス数</span>
              <span className="result-value miss">{missed}</span>
            </div>
            <div className="result-item">
              <span className="result-label">正確率</span>
              <span className="result-value acc">
                {score + missed === 0
                  ? '0'
                  : Math.round((score / (score + missed)) * 100)}
                %
              </span>
            </div>
          </div>
          <button className="btn-start" onClick={startGame}>
            もう一回
          </button>
          <button className="btn-records" onClick={() => { setPhase('idle'); setShowRecords(true) }}>
            📊 履歴を見る
          </button>
        </div>
      )}
    </div>
  )
}
