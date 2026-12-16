'use client'

import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'

import type { ChangeEvent, KeyboardEvent } from 'react'
import type { CharacterSummary } from '@/types/character'

interface CharacterSearchProps {
  excludeIds: number[]
  disabled: boolean
  onSelect: (characterId: number) => void
}

const SEARCH_DEBOUNCE_MS = 250

export default function CharacterSearch({
  excludeIds,
  disabled,
  onSelect,
}: CharacterSearchProps) {
  const [results, setResults] = useState<CharacterSummary[]>([])
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [query, setQuery] = useState('')

  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const excludeKey = excludeIds.join(',')

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setResults([])
        setSelectedIndex(-1)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)

    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()

    if (!trimmed || disabled) {
      setResults([])
      setSelectedIndex(-1)
      return
    }

    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search: trimmed })

        if (excludeKey) {
          params.set('excludeIds', excludeKey)
        }

        const response = await fetch(`/api/characters?${params.toString()}`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          return
        }

        const data = (await response.json()) as { characters: CharacterSummary[] }

        setResults(data.characters)
        setSelectedIndex(data.characters.length > 0 ? 0 : -1)
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return
        }

        setResults([])
      }
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [query, excludeKey, disabled])

  const handleSelect = (characterId: number) => {
    setQuery('')
    setResults([])
    setSelectedIndex(-1)
    onSelect(characterId)
    inputRef.current?.focus()
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
    setSelectedIndex(-1)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setResults([])
      setSelectedIndex(-1)
      return
    }

    if (results.length === 0) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0))
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1))
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()

      const index = selectedIndex >= 0 ? selectedIndex : 0
      const chosen = results[index]

      if (chosen) {
        handleSelect(chosen.id)
      }
    }
  }

  const hasDropdown = results.length > 0

  return (
    <div ref={containerRef} className='relative w-72'>
      <div
        className={`flex items-center space-x-3 rounded-md bg-zinc-100 p-2 text-zinc-800 ${
          disabled ? 'cursor-not-allowed opacity-50' : ''
        } ${hasDropdown ? 'rounded-b-none' : ''}`}
      >
        <Search className='size-4 shrink-0 text-zinc-800/50' />

        <input
          ref={inputRef}
          type='text'
          placeholder='Digite um nome'
          aria-label='Buscar personagem de One Piece'
          disabled={disabled}
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className={`w-full bg-transparent text-sm placeholder:text-zinc-800/50 focus:outline-none ${
            disabled ? 'cursor-not-allowed' : ''
          }`}
        />
      </div>

      {hasDropdown && (
        <ul
          role='listbox'
          className='absolute z-40 max-h-80 w-72 overflow-y-auto rounded-b-md border-t border-zinc-200 bg-zinc-100 shadow-lg'
        >
          {results.map((character, index) => (
            <li
              key={character.id}
              role='option'
              aria-selected={index === selectedIndex}
              onClick={() => handleSelect(character.id)}
              className={`flex cursor-pointer select-none items-center space-x-3 p-2 text-black transition-colors hover:bg-zinc-200 ${
                index === selectedIndex ? 'bg-zinc-200' : ''
              }`}
            >
              <img
                src={character.imageUrl}
                alt={character.name}
                className='size-10 rounded bg-zinc-200 object-cover object-top'
              />
              <span className='text-sm font-medium'>{character.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
