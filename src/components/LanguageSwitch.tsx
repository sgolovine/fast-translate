import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '../lib/app-state'
import { ArrowIcon } from './icons'

type Look = { x: number; angle: number; color: string }

/** Where a part is drawn right now, even halfway through an animation. */
function lookOf(part: HTMLElement): Look {
  const { translate, rotate, color } = getComputedStyle(part)
  return {
    x: part.offsetLeft + (parseFloat(translate) || 0),
    angle: parseFloat(rotate) || 0,
    color,
  }
}

/** Shows the direction as "from → to". Tapping it, or typing in the other language, swaps them. */
export function LanguageSwitch() {
  const { target, swapLanguages, history } = useApp()
  // Follows `target` one render later, to measure the parts before they move.
  const [shown, setShown] = useState(target)
  const button = useRef<HTMLButtonElement>(null)
  // The saved direction comes with the history. Restoring it on launch doesn't animate.
  const restored = useRef(false)
  const before = useRef<Look[]>(null)

  const parts = () => [...button.current!.children] as HTMLElement[]

  useLayoutEffect(() => {
    if (target === shown) return
    if (restored.current) before.current = parts().map(lookOf)
    setShown(target)
  }, [target])

  useEffect(() => {
    restored.current = history !== undefined
  }, [history])

  // The words differ in width, so everything slides from its measured old place.
  useLayoutEffect(() => {
    const from = before.current
    before.current = null
    if (!from) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    parts().forEach((part, i) => {
      const { x, angle, color } = from[i]
      const start: Keyframe = { color }
      if (!still) {
        start.translate = `${x - part.offsetLeft}px`
        // A full turn, or the rest of one that a quick second tap interrupted.
        if (part.className === 'switch-arrow') start.rotate = `${angle || -360}deg`
      }
      part.animate([start, {}], { duration: 280, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' })
    })
  }, [shown])

  return (
    <button
      ref={button}
      type="button"
      className="switch"
      data-target={shown}
      aria-label={target === 'pt' ? 'English to Portuguese' : 'Portuguese to English'}
      title="Swap languages"
      onClick={swapLanguages}
    >
      {/* CSS puts these in order, so the elements stay put and can animate. */}
      <span className="switch-en">English</span>
      <span className="switch-arrow">
        <ArrowIcon />
      </span>
      <span className="switch-pt">Portuguese</span>
    </button>
  )
}
