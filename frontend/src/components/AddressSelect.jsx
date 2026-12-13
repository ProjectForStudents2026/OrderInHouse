import { useEffect, useState } from 'react'
import { Autocomplete, Loader } from '@mantine/core'
import { api } from '../lib/api.js'

const DEBOUNCE_MS = 300
const MIN_LENGTH = 3
const TYPE_PREFIX = /^(?:г|город|ул|улица|д|дом|пер|переулок|пр|просп|проспект|пр-кт|проезд|шоссе|б-р|бульвар|пл|площадь|наб|набережная)\.?\s+/i

function splitAddress(text) {
  const parts = text
    .split(',')
    .map(part => part.replace(TYPE_PREFIX, '').trim())
    .filter(Boolean)
  if (parts.length < 3) return null
  return { city: parts[0], street: parts[1], house: parts[2] }
}

export default function AddressSelect({ value, onChange, error }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)

  const text = value.trim()

  useEffect(() => {
    if (text.length < MIN_LENGTH) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        setItems(await api.get(`/address/suggest?query=${encodeURIComponent(text)}`))
      } catch {
        setItems([])
      } finally {
        setLoading(false)
      }
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [text])

  function handleChange(input) {
    const picked = items.find(item => item.value === input) || splitAddress(input)
    onChange({
      address: input,
      city: picked?.city || '',
      street: picked?.street || '',
      house: picked?.house || '',
      cityFias: picked?.cityFias || '',
      streetFias: picked?.streetFias || ''
    })
  }

  return (
    <Autocomplete
      label="Адрес"
      value={value}
      onChange={handleChange}
      data={[...new Set(items.map(item => item.value))]}
      filter={({ options }) => options}
      rightSection={loading ? <Loader size="xs" /> : null}
      error={error}
      placeholder="Начните вводить город, улицу и дом"
      withAsterisk
      aria-label="Адрес"
    />
  )
}
