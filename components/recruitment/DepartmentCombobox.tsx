'use client'

import { useId, useState } from 'react'
import { departmentSuggestions, maxDepartmentLength } from '@/lib/departments'

export default function DepartmentCombobox({ className, initialValue = '', required = true }: {
  className: string
  initialValue?: string
  required?: boolean
}) {
  const id = useId()
  const [value, setValue] = useState(initialValue)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = value.trim().toLowerCase().split(/\s+/)
  const results = departmentSuggestions.filter((option) => {
    const search = option.join(' ').toLowerCase()
    return query.every((word) => search.includes(word))
  })
  const expanded = open && results.length > 0

  function close() {
    setOpen(false)
    setActive(-1)
  }

  function choose(name: string) {
    setValue(name)
    close()
  }

  return (
    <div className="relative text-sm font-medium">
      <label htmlFor={id}>Department</label>
      <input
        id={id}
        name="department"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-options` : undefined}
        aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
        aria-describedby={`${id}-help`}
        autoComplete="off"
        className={`${className} text-base`}
        maxLength={maxDepartmentLength}
        required={required}
        value={value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(event) => {
          setValue(event.target.value)
          setActive(-1)
          setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
            event.preventDefault()
            const next = event.key === 'ArrowDown'
              ? Math.min(active + 1, results.length - 1)
              : active <= 0 ? results.length - 1 : active - 1
            setOpen(true)
            setActive(next)
            requestAnimationFrame(() => document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' }))
          } else if (event.key === 'Enter' && expanded && active >= 0) {
            event.preventDefault()
            choose(results[active][0])
          } else if (event.key === 'Escape' && expanded) {
            event.preventDefault()
            close()
          }
        }}
      />
      <p id={`${id}-help`} className="mt-1 text-xs font-normal text-slate-600">
        Search by name or abbreviation, or enter your own department.
      </p>
      {expanded && <ul id={`${id}-options`} role="listbox" aria-label="Department suggestions"
        className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-300 bg-white shadow-lg">
        {results.map(([name, alias], index) => (
          <li key={name} id={`${id}-option-${index}`} role="option" aria-selected={index === active}
            className={`flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2 hover:bg-emerald-50 ${index === active ? 'bg-emerald-100' : ''}`}
            onMouseDown={(event) => event.preventDefault()} onClick={() => choose(name)}>
            <span>{name}</span>{alias.length <= 7 && <span className="text-xs text-slate-600">{alias}</span>}
          </li>
        ))}
      </ul>}
    </div>
  )
}
