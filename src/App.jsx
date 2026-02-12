import { useEffect, useRef, useState, useCallback } from 'react'
import './App.css'

// Sound effect generator using Web Audio API
class SoundEffects {
  constructor() {
    this.audioContext = null
  }

  init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    }
    return this.audioContext
  }

  playExplosion() {
    if (!this.audioContext) return

    try {
      const ctx = this.audioContext
      const now = ctx.currentTime

      const bufferSize = ctx.sampleRate * 0.2
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2)
      }

      const noise = ctx.createBufferSource()
      noise.buffer = buffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(800, now)
      filter.frequency.exponentialRampToValueAtTime(100, now + 0.2)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.3, now)
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)

      noise.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)

      noise.start(now)
      noise.stop(now + 0.2)
    } catch (e) {
      console.log('Sound error:', e)
    }
  }
}

const soundEffects = new SoundEffects()

function App() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const fireworksCanvasRef = useRef(null)
  const [fingerCount, setFingerCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const handsRef = useRef(null)
  const animationRef = useRef(null)
  const fireworksRef = useRef([])
  const lastFireworkTime = useRef(0)
  const prevFingerCount = useRef(0)
  const stableCountRef = useRef(0)
  const stableCountFrames = useRef(0)

  // Firework particle system
  const createFirework = useCallback((canvas) => {
    const hue = Math.random() * 360
    return {
      x: 100 + Math.random() * (canvas.width - 200),
      y: canvas.height + 10,
      targetY: 80 + Math.random() * (canvas.height * 0.35),
      speed: 10 + Math.random() * 5,
      hue: hue,
      trail: [],
      exploded: false,
      particles: [],
      brightness: 60 + Math.random() * 20
    }
  }, [])

  const explodeFirework = useCallback((fw, playSoundFn) => {
    fw.exploded = true
    if (playSoundFn) playSoundFn()

    const particleCount = 80 + Math.floor(Math.random() * 40)
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 / particleCount) * i + Math.random() * 0.1
      const velocity = 2 + Math.random() * 5
      fw.particles.push({
        x: fw.x,
        y: fw.y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        alpha: 1,
        hue: fw.hue + Math.random() * 40 - 20,
        size: 2 + Math.random() * 2
      })
    }
  }, [])

  const updateFirework = useCallback((fw, playSoundFn) => {
    if (!fw.exploded) {
      fw.trail.push({ x: fw.x, y: fw.y, alpha: 1 })
      if (fw.trail.length > 12) fw.trail.shift()
      fw.y -= fw.speed
      fw.speed *= 0.98
      if (fw.y <= fw.targetY || fw.speed < 1.5) {
        explodeFirework(fw, playSoundFn)
      }
    } else {
      fw.particles.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.1
        p.vx *= 0.99
        p.alpha -= 0.015
        p.size *= 0.97
      })
      fw.particles = fw.particles.filter(p => p.alpha > 0.05)
    }
  }, [explodeFirework])

  const drawFirework = useCallback((fw, ctx) => {
    // Draw trail
    fw.trail.forEach((t, i) => {
      const progress = i / fw.trail.length
      ctx.beginPath()
      ctx.arc(t.x, t.y, 2 + progress, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${fw.hue}, 100%, 70%, ${progress * 0.6})`
      ctx.fill()
    })

    if (!fw.exploded) {
      ctx.shadowBlur = 15
      ctx.shadowColor = `hsl(${fw.hue}, 100%, 70%)`
      ctx.beginPath()
      ctx.arc(fw.x, fw.y, 3, 0, Math.PI * 2)
      ctx.fillStyle = `hsl(${fw.hue}, 100%, 80%)`
      ctx.fill()
      ctx.shadowBlur = 0
    } else {
      fw.particles.forEach(p => {
        ctx.shadowBlur = 8
        ctx.shadowColor = `hsla(${p.hue}, 100%, 60%, ${p.alpha})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, ${p.alpha})`
        ctx.fill()
      })
      ctx.shadowBlur = 0
    }
  }, [])

  const isFireworkDead = (fw) => fw.exploded && fw.particles.length === 0

  // Launch fireworks
  const launchFireworks = useCallback((count) => {
    const canvas = fireworksCanvasRef.current
    if (!canvas || count === 0) return

    const playSound = soundEnabled ? () => soundEffects.playExplosion() : null

    for (let i = 0; i < count; i++) {
      const fw = createFirework(canvas)
      fw.playSound = playSound
      fireworksRef.current.push(fw)
    }
  }, [soundEnabled, createFirework])

  // Animate fireworks
  const animateFireworks = useCallback(() => {
    const canvas = fireworksCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')

    // Clear with transparency for trail effect
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const playSound = soundEnabled ? () => soundEffects.playExplosion() : null

    fireworksRef.current.forEach(fw => {
      updateFirework(fw, fw.playSound)
      drawFirework(fw, ctx)
    })

    fireworksRef.current = fireworksRef.current.filter(fw => !isFireworkDead(fw))
    animationRef.current = requestAnimationFrame(animateFireworks)
  }, [soundEnabled, updateFirework, drawFirework])

  // Count fingers from hand landmarks
  const countFingers = (landmarks) => {
    if (!landmarks || landmarks.length === 0) return 0

    let count = 0
    const thumbTip = landmarks[4]
    const thumbIP = landmarks[3]
    const thumbMCP = landmarks[2]
    const isRightHand = thumbMCP.x < landmarks[17].x

    if (isRightHand) {
      if (thumbTip.x < thumbIP.x) count++
    } else {
      if (thumbTip.x > thumbIP.x) count++
    }

    if (landmarks[8].y < landmarks[6].y) count++
    if (landmarks[12].y < landmarks[10].y) count++
    if (landmarks[16].y < landmarks[14].y) count++
    if (landmarks[20].y < landmarks[18].y) count++

    return count
  }

  // Draw hand landmarks
  const drawHand = (landmarks, ctx) => {
    if (!landmarks) return

    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17]
    ]

    ctx.shadowBlur = 10
    ctx.shadowColor = '#00ff88'
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 2

    connections.forEach(([start, end]) => {
      ctx.beginPath()
      ctx.moveTo(landmarks[start].x * ctx.canvas.width, landmarks[start].y * ctx.canvas.height)
      ctx.lineTo(landmarks[end].x * ctx.canvas.width, landmarks[end].y * ctx.canvas.height)
      ctx.stroke()
    })

    ctx.shadowBlur = 0

    landmarks.forEach((landmark, index) => {
      ctx.beginPath()
      ctx.arc(
        landmark.x * ctx.canvas.width,
        landmark.y * ctx.canvas.height,
        index === 0 ? 6 : 4,
        0,
        Math.PI * 2
      )
      ctx.fillStyle = index === 0 ? '#ff4444' : '#00ff88'
      ctx.fill()
    })
  }

  // Initialize MediaPipe Hands
  useEffect(() => {
    const initializeHands = async () => {
      try {
        const { Hands } = await import('@mediapipe/hands')

        const hands = new Hands({
          locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
          }
        })

        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.5
        })

        hands.onResults((results) => {
          const canvas = canvasRef.current
          const ctx = canvas?.getContext('2d')

          if (ctx && canvas) {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            ctx.save()
            ctx.scale(-1, 1)
            ctx.drawImage(results.image, -canvas.width, 0, canvas.width, canvas.height)
            ctx.restore()

            let totalFingers = 0

            if (results.multiHandLandmarks) {
              results.multiHandLandmarks.forEach((landmarks) => {
                const mirroredLandmarks = landmarks.map(l => ({ ...l, x: 1 - l.x }))
                drawHand(mirroredLandmarks, ctx)
                totalFingers += countFingers(mirroredLandmarks)
              })
            }

            setFingerCount(totalFingers)

            // Stabilize count - require same count for several frames
            if (totalFingers === stableCountRef.current) {
              stableCountFrames.current++
            } else {
              stableCountRef.current = totalFingers
              stableCountFrames.current = 0
            }

            // Only trigger fireworks after stable detection and cooldown
            const now = Date.now()
            if (
              stableCountFrames.current >= 5 &&
              totalFingers > 0 &&
              totalFingers !== prevFingerCount.current &&
              now - lastFireworkTime.current > 1500
            ) {
              launchFireworks(totalFingers)
              lastFireworkTime.current = now
              prevFingerCount.current = totalFingers
            }

            // Reset if no fingers for a while
            if (totalFingers === 0) {
              prevFingerCount.current = 0
            }
          }
        })

        handsRef.current = hands
        setIsLoading(false)
      } catch (err) {
        console.error('Failed to initialize MediaPipe:', err)
        setError('Failed to load hand detection model')
        setIsLoading(false)
      }
    }

    initializeHands()

    return () => {
      if (handsRef.current) {
        handsRef.current.close()
      }
    }
  }, [launchFireworks])

  // Start camera
  const startCamera = async () => {
    try {
      soundEffects.init()

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCameraActive(true)

        const detect = async () => {
          if (videoRef.current && handsRef.current && videoRef.current.readyState >= 2) {
            await handsRef.current.send({ image: videoRef.current })
          }
          if (videoRef.current?.srcObject) {
            requestAnimationFrame(detect)
          }
        }
        detect()
      }
    } catch (err) {
      console.error('Camera error:', err)
      setError('Unable to access camera. Please allow camera permissions.')
    }
  }

  // Initialize fireworks canvas
  useEffect(() => {
    const canvas = fireworksCanvasRef.current
    if (canvas) {
      const resize = () => {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
      }
      resize()
      window.addEventListener('resize', resize)

      animateFireworks()

      return () => {
        window.removeEventListener('resize', resize)
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current)
        }
      }
    }
  }, [animateFireworks])

  // Test fireworks
  const testFireworks = () => {
    soundEffects.init()
    launchFireworks(5)
  }

  return (
    <div className="app">
      {/* Fireworks canvas - behind content */}
      <canvas ref={fireworksCanvasRef} className="fireworks-canvas" />

      {/* Main content */}
      <div className="content">
        <nav className="navbar">
          <div className="logo">
            <span className="logo-text">FINGERWORKS</span>
          </div>
          <div className="nav-controls">
            <button
              className={`sound-toggle ${soundEnabled ? 'active' : ''}`}
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
          </div>
        </nav>

        <div className="hero">
          <div className="hero-content">
            <h1 className="hero-title">
              <span className="highlight">Magic</span> at Your Fingertips
            </h1>
            <p className="hero-subtitle">
              Show your fingers. Watch the sky explode with color.
            </p>

            {!cameraActive && (
              <div className="cta-section">
                {isLoading ? (
                  <div className="loading-state">
                    <div className="loader"></div>
                    <p>Loading AI hand detection...</p>
                  </div>
                ) : error ? (
                  <div className="error-state">
                    <p>{error}</p>
                    <button className="btn-primary" onClick={() => window.location.reload()}>
                      Try Again
                    </button>
                  </div>
                ) : (
                  <div className="start-actions">
                    <button className="btn-primary btn-large" onClick={startCamera}>
                      <span className="btn-icon">▶</span>
                      Start Experience
                    </button>
                    <button className="btn-secondary" onClick={testFireworks}>
                      Preview Fireworks
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="experience-container">
          <div className="video-section">
            <div className="video-wrapper">
              <video ref={videoRef} className="video" playsInline />
              <canvas ref={canvasRef} className="overlay-canvas" width={640} height={480} />

              {!cameraActive && (
                <div className="video-placeholder">
                  <div className="placeholder-content">
                    <span className="placeholder-icon">🎥</span>
                    <p>Camera feed will appear here</p>
                  </div>
                </div>
              )}

              {cameraActive && (
                <div className="video-badge">
                  <span className="live-dot"></span>
                  LIVE
                </div>
              )}
            </div>
          </div>

          <div className="stats-panel">
            <div className="finger-counter">
              <div className="counter-label">FINGERS DETECTED</div>
              <div className="counter-value">
                <span className="counter-number">{fingerCount}</span>
              </div>
              <div className="counter-visual">
                {[...Array(10)].map((_, i) => (
                  <span key={i} className={`finger-dot ${i < fingerCount ? 'active' : ''}`} />
                ))}
              </div>
            </div>

            <div className="info-cards">
              <div className="info-card">
                <div className="card-icon">👋</div>
                <div className="card-content">
                  <h3>Hand Tracking</h3>
                  <p>AI-powered detection</p>
                </div>
              </div>
              <div className="info-card">
                <div className="card-icon">🎆</div>
                <div className="card-content">
                  <h3>Live Fireworks</h3>
                  <p>One per finger shown</p>
                </div>
              </div>
              <div className="info-card">
                <div className="card-icon">✌️</div>
                <div className="card-content">
                  <h3>Both Hands</h3>
                  <p>Up to 10 fingers</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="instructions-bar">
          <div className="instruction-step">
            <span className="step-number">1</span>
            <span className="step-text">Click Start</span>
          </div>
          <div className="instruction-divider"></div>
          <div className="instruction-step">
            <span className="step-number">2</span>
            <span className="step-text">Allow Camera</span>
          </div>
          <div className="instruction-divider"></div>
          <div className="instruction-step">
            <span className="step-number">3</span>
            <span className="step-text">Show Fingers</span>
          </div>
          <div className="instruction-divider"></div>
          <div className="instruction-step">
            <span className="step-number">4</span>
            <span className="step-text">Enjoy the Show!</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
