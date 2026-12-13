import { useEffect, useRef } from 'react'
import { useComputedColorScheme } from '@mantine/core'
import { useApp } from '../context/AppContext.jsx'

function makeSprite(color, size) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const sprite = document.createElement('canvas')
  sprite.width = Math.round(size * dpr)
  sprite.height = Math.round(size * dpr)

  const ctx = sprite.getContext('2d')
  ctx.scale(dpr, dpr)
  ctx.translate(size / 2, size / 2)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(1, size / 16)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const arms = 6
  const r = size * 0.44
  for (let i = 0; i < arms; i++) {
    ctx.save()
    ctx.rotate((Math.PI * 2 / arms) * i)

    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    ctx.stroke()

    for (const t of [0.4, 0.72]) {
      const y = -r * t
      const len = r * (0.5 - t * 0.25)
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(len, y - len * 0.85)
      ctx.moveTo(0, y)
      ctx.lineTo(-len, y - len * 0.85)
      ctx.stroke()
    }
    ctx.restore()
  }

  ctx.beginPath()
  ctx.arc(0, 0, Math.max(1, size * 0.05), 0, Math.PI * 2)
  ctx.fill()

  return { sprite, size }
}

export default function Snow() {
  const { snow } = useApp()
  const canvasRef = useRef(null)
  const colorScheme = useComputedColorScheme('light')

  useEffect(() => {
    if (!snow) return
    const canvas = canvasRef.current
    if (!canvas) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const ctx = canvas.getContext('2d')
    const color = colorScheme === 'dark' ? '#ffffff' : '#3f83c7'
    const sprites = [6, 8, 11, 15].map(size => makeSprite(color, size))

    let width = 0
    let height = 0
    let raf = 0
    let flakes = []

    function spawn(initial) {
      const pick = sprites[Math.floor(Math.random() * sprites.length)]
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : -30,
        size: pick.size,
        sprite: pick.sprite,
        vy: Math.random() * 0.6 + 0.35 + pick.size / 40,
        vx: Math.random() * 0.4 - 0.2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() * 0.4 - 0.2) * 0.02,
        phase: Math.random() * Math.PI * 2,
        swing: Math.random() * 0.7 + 0.3,
        alpha: Math.random() * 0.45 + 0.4
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = width + 'px'
      canvas.style.height = height + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.round(Math.min(90, Math.max(35, width / 16)))
      flakes = Array.from({ length: count }, () => spawn(true))
    }

    resize()
    window.addEventListener('resize', resize)

    let t = 0
    function frame() {
      t += 0.012
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.y += f.vy
        f.x += f.vx + Math.sin(t + f.phase) * f.swing * 0.4
        f.rot += f.vr
        if (f.y - f.size > height) { f.y = -f.size; f.x = Math.random() * width }
        if (f.x < -f.size) f.x = width + f.size
        else if (f.x > width + f.size) f.x = -f.size

        ctx.globalAlpha = f.alpha
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size)
        ctx.restore()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [snow, colorScheme])

  if (!snow) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 190
      }}
    />
  )
}
