import { useEffect, useRef, useState } from 'react'

import { Field, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

interface NominatimResult {
  display_name: string
}

interface LocationInputProps {
  value: string
  searchAfterTyping?: boolean
  onChange: (value: string) => void
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'AbioWeb/1.0 (location autocomplete)'

export function LocationInput({ value, onChange, searchAfterTyping = false }: LocationInputProps) {
  // Opening the full profile editor must not submit a saved location to autocomplete.
  const [typed, setTyped] = useState<string | null>(null)
  const query = searchAfterTyping ? typed : value
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!query || query.trim().length < 2) return
    const request = new AbortController()
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({
        q: query,
        format: 'json',
        addressdetails: '0',
        limit: '5',
      })
      try {
        const res = await fetch(`${NOMINATIM_URL}?${params}`, {
          headers: { 'User-Agent': USER_AGENT },
          signal: request.signal,
        })
        if (!res.ok) return
        const data = (await res.json()) as NominatimResult[]
        if (!request.signal.aborted) {
          setSuggestions(data)
          setOpen(!searchAfterTyping || !!containerRef.current?.contains(document.activeElement))
        }
      } catch {
        // Location is still a free-text field if suggestions are unavailable.
      }
    }, 400)

    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [query, searchAfterTyping])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={containerRef} className="relative ">
      <Field>
        <FieldLabel htmlFor="location">Location</FieldLabel>
        <Input
          id="location"
          value={value}
          onChange={(e) => {
            setTyped(e.target.value)
            setSuggestions([])
            onChange(e.target.value)
          }}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="City, country"
        />
        {open && suggestions.length > 0 ? (
          <ul className="absolute z-10 mt-1 w-full top-16  border border-border bg-popover py-1 shadow-lg">
            {suggestions.map((item) => (
              <li key={item.display_name}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    setTyped(null)
                    onChange(item.display_name)
                    setOpen(false)
                  }}
                >
                  {item.display_name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Field>
    </div>
  )
}
