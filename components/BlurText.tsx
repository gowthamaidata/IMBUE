'use client'
// IMBUE adaptation of David Haz's React Bits BlurText (43b7952).
// See public/react-bits-license.txt. Keep text readable with JS disabled.
import { useEffect, useRef } from 'react'

export function BlurText({ text, delay = 0 }: { text: string; delay?: number }) {
  const node = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = node.current
    if (!el || !el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Three keyframes from the default blur profile. Stagger words via the Web Animations API.
    const distance = 16
    const blur = 8
    const runs = Array.from(el.children).map((word, i) =>
      word.animate(
        [
          { filter: 'blur(' + blur + 'px)', opacity: 0, transform: 'translateY(' + distance + 'px)' },
          {
            filter: 'blur(' + blur / 2 + 'px)',
            opacity: 0.5,
            transform: 'translateY(' + -distance / 10 + 'px)',
          },
          { filter: 'blur(0)', opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 610, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards', delay: delay + i * 85 },
      ),
    )
    return () => runs.forEach((a) => a.cancel())
  }, [text, delay])
  return (
    <span ref={node} className="word-group">
      {text.split(' ').map((word, i) => (
        <span key={i}>
          {i ? '\u00a0' : ''}
          {word}
        </span>
      ))}
    </span>
  )
}
