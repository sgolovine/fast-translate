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

/** iOS overlays the keyboard on the page, so shrink the app to the visible part. */
function useVisibleHeight() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    function resize() {
      if (viewport!.scale !== 1) return // Pinch zoom, not a keyboard.
      document.documentElement.style.setProperty('--visible-height', `${viewport!.height}px`)
      window.scrollTo(0, 0)
    }
    resize()
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])
}

function Root() {
  useVisibleHeight()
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
