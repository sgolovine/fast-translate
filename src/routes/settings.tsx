import { createFileRoute, redirect } from '@tanstack/react-router'

// Settings used to be a page. Updating from there reloads this address in the new version.
export const Route = createFileRoute('/settings')({
  beforeLoad: () => {
    throw redirect({ to: '/', replace: true })
  },
})
