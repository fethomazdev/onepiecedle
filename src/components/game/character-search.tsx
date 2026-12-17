'use client'

import { useCharacterSearch } from '@/hooks/use-character-search'
import { Loader2, Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface CharacterSearchProps {
  excludeIds: number[]
  disabled: boolean
  won: boolean
  onSelect: (characterId: number) => void
}

const LISTBOX_ID = 'character-search-listbox'

export default function CharacterSearch({
  excludeIds,
  disabled,
  won,
  onSelect,
}: CharacterSearchProps) {
  const {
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
  } = useCharacterSearch({ excludeIds, disabled, onSelect })

  const activeOptionId =
    showDropdown && selectedIndex >= 0 && results[selectedIndex]
      ? `character-option-${results[selectedIndex].id}`
      : undefined
  const placeholder = won ? 'Desafio de hoje concluído' : 'Digite o nome de um personagem...'

  return (
    <div ref={containerRef} className='relative w-full max-w-md'>
      <div
        className={cn(
          'flex h-12 items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 text-ink shadow-editorial transition-colors duration-150 focus-within:border-line-strong',
          disabled && 'cursor-not-allowed bg-surface-subtle/80 opacity-75',
        )}
      >
        <Search className='size-4 shrink-0 text-ink-muted' aria-hidden='true' />

        <input
          ref={inputRef}
          type='text'
          role='combobox'
          autoComplete='off'
          aria-autocomplete='list'
          aria-controls={LISTBOX_ID}
          aria-expanded={showDropdown}
          aria-activedescendant={activeOptionId}
          aria-label='Buscar personagem de One Piece'
          placeholder={placeholder}
          disabled={disabled}
          value={query}
          onFocus={handleFocus}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className={cn(
            'w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/75 focus:outline-none',
            disabled && 'cursor-not-allowed',
          )}
        />

        {searching && (
          <Loader2
            className='size-4 shrink-0 animate-spin text-ink-muted'
            aria-label='Buscando personagens'
          />
        )}

        {!searching && query.length > 0 && !disabled && (
          <button
            type='button'
            onClick={handleClear}
            aria-label='Limpar busca'
            className='flex size-10 -mr-1.5 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-[transform,background-color,border-color,color] duration-150 hover:bg-surface-subtle hover:text-ink active:scale-[0.96]'
          >
            <X className='size-4' aria-hidden='true' />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className='absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-2xl border border-line bg-surface p-1.5 shadow-poster'>
          {showEmptyState ? (
            <p className='px-3 py-4 text-center text-xs font-medium text-ink-muted'>
              Nenhum personagem encontrado para &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            <ul id={LISTBOX_ID} role='listbox' className='max-h-72 overflow-y-auto'>
              {results.map((character, index) => {
                const isSelected = index === selectedIndex

                return (
                  <li
                    key={character.id}
                    id={`character-option-${character.id}`}
                    ref={element => {
                      optionRefs.current[index] = element
                    }}
                    role='option'
                    aria-selected={isSelected}
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => handleSelect(character.id)}
                    className={cn(
                      'flex cursor-pointer select-none items-center gap-3 rounded-xl px-2.5 py-2 text-ink transition-colors duration-100 hover:bg-surface-subtle',
                      isSelected && 'bg-surface-subtle',
                    )}
                  >
                    <img
                      src={character.imageUrl}
                      alt={character.name}
                      className='portrait-outline size-10 shrink-0 rounded-lg bg-surface-subtle object-cover object-top'
                    />
                    <span className='truncate text-sm font-medium'>{character.name}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
