import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import {
  highlightTokens,
  isKnownUniversity,
  normalizeUniversityQuery,
  searchUniversities,
} from '../utils/universitySearch'

const BADGE_TONES = {
  Public: 'bg-navy/10 text-navy',
  Private: 'bg-[#F6E3D5] text-[#8A4B22]',
  International: 'bg-emerald-50 text-emerald-700',
}

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function Highlight({ text, tokens }) {
  if (!tokens.length) return text
  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi')
  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="rounded bg-sky/40 px-0.5 text-ink">
        {part}
      </mark>
    ) : (
      <span key={index}>{part}</span>
    ),
  )
}

export default function UniversityAutocomplete({
  value = '',
  onChange,
  label = 'University',
  error,
  hint,
  required = false,
  name,
  placeholder = 'Search your university...',
  className = '',
}) {
  const generatedId = useId()
  const inputId = name ? `university-${name}` : `university-${generatedId.replace(/[:]/g, '')}`
  const listId = `${inputId}-list`
  const wrapperRef = useRef(null)
  const listRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const tokens = useMemo(() => highlightTokens(value), [value])
  const matches = useMemo(() => searchUniversities(value), [value])
  const custom = useMemo(() => {
    const typed = String(value).trim()
    if (typed.length < 3 && matches.length > 0) return false
    return Boolean(typed) && !isKnownUniversity(value)
  }, [matches.length, value])
  const options = useMemo(
    () => (custom ? [...matches, { custom: true, name: String(value).trim() }] : matches),
    [custom, matches, value],
  )

  const showEmptyHint = Boolean(String(value).trim()) && matches.length === 0

  useEffect(() => {
    setActive(0)
  }, [value])

  useEffect(() => {
    if (!open) return
    const node = listRef.current?.querySelector(`[data-index="${active}"]`)
    node?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  useEffect(() => {
    if (!open) return undefined
    const handler = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const select = (option) => {
    if (!option) return
    onChange?.(option.name)
    setOpen(false)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActive(0)
        return
      }
      setActive((index) => (options.length ? (index + 1) % options.length : 0))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return
      setActive((index) => (options.length ? (index - 1 + options.length) % options.length : 0))
      return
    }
    if (event.key === 'Enter') {
      if (open && options[active]) {
        event.preventDefault()
        select(options[active])
      }
      return
    }
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        setOpen(false)
      }
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  const optionId = (index) => `${listId}-option-${index}`
  const activeDescendant = open && options[active] ? optionId(active) : undefined
  const selectedQuery = normalizeUniversityQuery(value)

  return (
    <div ref={wrapperRef} className={`relative block ${className}`}>
      <label htmlFor={inputId} className="field-label">
        {label}
        {required ? (
          <span className="ml-0.5 text-red-500" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          id={inputId}
          name={name}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          required={required}
          className={`field pr-9 ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : ''}`}
          value={value}
          placeholder={placeholder}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendant}
          aria-invalid={error ? true : undefined}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            onChange?.(event.target.value)
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
        />
        {value ? (
          <button
            type="button"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-cream hover:text-slate-600"
            aria-label="Clear university"
            onClick={() => {
              onChange?.('')
              setOpen(true)
            }}
          >
            <X size={15} />
          </button>
        ) : null}
      </div>

      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}
      {!error && hint ? <span className="mt-1 block text-xs text-slate-400">{hint}</span> : null}

      {open ? (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-line bg-white shadow-card">
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Bangladeshi universities"
            className="univ-panel max-h-[300px] overflow-y-auto overscroll-contain py-1"
          >
            {showEmptyHint ? (
              <li
                role="option"
                aria-disabled="true"
                aria-selected={false}
                className="px-3.5 py-2.5 text-sm text-slate-400"
              >
                No university found.
              </li>
            ) : null}

            {options.map((option, index) => {
              if (option.custom) {
                return (
                  <li key="__custom" id={optionId(index)} role="option" aria-selected={active === index}>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-index={index}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => select(option)}
                      className={`flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-sm transition ${
                        active === index ? 'bg-[#F3EEDF] text-navy' : 'bg-white text-slate-600 hover:bg-[#F3EEDF]'
                      }`}
                    >
                      <Plus size={15} className="mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">
                        Add <span className="font-semibold break-all">&quot;{option.name}&quot;</span>
                      </span>
                    </button>
                  </li>
                )
              }

              const isSelected = option.key === selectedQuery
              return (
                <li key={option.name} id={optionId(index)} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-index={index}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => select(option)}
                    className={`flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                      active === index ? 'bg-[#F3EEDF]' : 'bg-white hover:bg-[#F3EEDF]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block break-words text-sm font-medium leading-snug text-ink">
                        <Highlight text={option.name} tokens={tokens} />
                      </span>
                      <span
                        className={`mt-1 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          BADGE_TONES[option.category] || 'bg-[#F1EFE6] text-slate-600'
                        }`}
                      >
                        {option.category}
                      </span>
                    </span>
                    {isSelected ? <Check size={16} className="mt-1 shrink-0 text-navy" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>

          <p className="border-t border-line bg-[#FBF7EC] px-3.5 py-2 text-[11px] text-slate-500">
            {showEmptyHint
              ? 'Pick the option above to use your own university name.'
              : matches.length >= 60
                ? 'Showing the first 60 matches. Type more to narrow the list.'
                : `${matches.length} ${matches.length === 1 ? 'university' : 'universities'} found. Use arrow keys and Enter.`}
          </p>
        </div>
      ) : null}
    </div>
  )
}
