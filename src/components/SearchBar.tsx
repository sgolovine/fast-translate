import { useRef } from 'react'
import { CloseIcon, SearchIcon } from './icons'

type Props = { query: string; onChange: (query: string) => void }

export function SearchBar({ query, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)

  return (
    <div className="search" role="search">
      <SearchIcon />
      <input
        ref={input}
        type="search"
        aria-label="Search translations"
        placeholder="Search"
        value={query}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Results are already there, so only close the keyboard.
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()
        }}
      />
      {query && (
        <button
          aria-label="Clear search"
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <CloseIcon />
        </button>
      )}
    </div>
  )
}
