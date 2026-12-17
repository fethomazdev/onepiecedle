'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { SEARCH_DEBOUNCE_MS } from '@/lib/game-constants'

import type { CharacterSummary } from '@/types/character'
import type { ChangeEvent, KeyboardEvent } from 'react'

export interface UseCharacterSearchOptions {
  excludeIds: number[]
  disabled: boolean
  onSelect: (characterId: number) => void
}

export function useCharacterSearch({
  excludeIds,
  disabled,
  onSelect,
}: UseCharacterSearchOptions) {
  const [results, setResults] = useState<CharacterSummary[]>([])
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [hasSearched, setHasSearched] = useState(false)
  const [searching, setSearching] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  const optionRefs = useRef<(HTMLLIElement | null)[]>([])
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const excludeKey = excludeIds.join(',')

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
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
      setHasSearched(false)
      setSearching(false)
      setIsOpen(false)
      return
    }

    const controller = new AbortController()
    setSearching(true)
    setHasSearched(false)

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
          setResults([])
          setSelectedIndex(-1)
          setHasSearched(true)
          setIsOpen(true)
          return
        }

        const data = (await response.json()) as { characters: CharacterSummary[] }

        setResults(data.characters)
        setSelectedIndex(data.characters.length > 0 ? 0 : -1)
        setHasSearched(true)
        setIsOpen(true)
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return
        }

        setResults([])
        setSelectedIndex(-1)
        setHasSearched(true)
        setIsOpen(true)
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false)
        }
      }
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [query, excludeKey, disabled])

  useEffect(() => {
    if (selectedIndex < 0) {
      return
    }

    optionRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  const handleSelect = useCallback(
    (characterId: number) => {
      setQuery('')
      setResults([])
      setSelectedIndex(-1)
      setHasSearched(false)
      setSearching(false)
      setIsOpen(false)
      onSelect(characterId)
      inputRef.current?.focus()
    },
    [onSelect],
  )

  const handleClear = useCallback(() => {
    setQuery('')
    setResults([])
    setSelectedIndex(-1)
    setHasSearched(false)
    setSearching(false)
    setIsOpen(false)
    inputRef.current?.focus()
  }, [])

  const handleInputChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
    setSelectedIndex(-1)
  }, [])

  const handleFocus = useCallback(() => {
    if (query.trim() && (results.length > 0 || hasSearched)) {
      setIsOpen(true)
    }
  }, [query, results.length, hasSearched])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        setSelectedIndex(-1)
        return
      }

      if (!isOpen || results.length === 0) {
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
    },
    [isOpen, results, selectedIndex, handleSelect],
  )

  const showEmptyState = isOpen && hasSearched && !searching && results.length === 0
  const showDropdown = isOpen && (results.length > 0 || showEmptyState)

  return {
    query,
    results,
    selectedIndex,
    searching,
    showEmptyState,
    showDropdown,
    containerRef,
    inputRef,
    optionRefs,
    handleInputChange,
    handleKeyDown,
    handleSelect,
    handleClear,
    handleFocus,
  }
}
