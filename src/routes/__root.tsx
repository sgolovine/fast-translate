import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { UpdatesProvider } from '../components/Updates'
import { AppProvider } from '../lib/app-state'
import '../styles.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content:
          'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content',
      },
      { name: 'apple-mobile-web-app-title', content: 'Translate' },
      { title: 'Fast Translate' },
    ],
    links: [
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'icon', href: '/icon-192.png' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  component: Root,
})

/**
 * iOS overlays the keyboard on the page and pans the page to the focused input, sometimes only
 * after the resize. Keep the app exactly over the visible part.
 */
function useVisibleArea() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    function update() {
      if (viewport!.scale !== 1) return // Pinch zoom, not a keyboard.
      const root = document.documentElement
      // iOS can leave a stale offset behind; never move further than the hidden part.
      const hidden = Math.max(0, root.clientHeight - viewport!.height)
      const top = Math.min(Math.max(0, viewport!.offsetTop), hidden)
      root.style.setProperty('--visible-height', `${viewport!.height}px`)
      root.style.setProperty('--visible-top', `${top}px`)
      window.scrollTo(0, 0)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])
}

function Root() {
  useVisibleArea()
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Not in head() above, which keeps only one tag per name. */}
        <meta name="theme-color" content="#f4f4f6" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#121214" media="(prefers-color-scheme: dark)" />
      </head>
      <body>
        <AppProvider>
          <UpdatesProvider>
            <Outlet />
          </UpdatesProvider>
        </AppProvider>
        <Scripts />
      </body>
    </html>
  )
}
