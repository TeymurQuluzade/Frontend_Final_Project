import { Input, Select } from 'antd'
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
} from 'libphonenumber-js/max'
import type { CountryCode } from 'libphonenumber-js/max'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { cn } from '@/lib/utils'

export const PHONE_VALIDATION_ERROR =
  'Please enter a valid phone number for the selected country.'

export const isValidPhoneValue = (value?: string | null): boolean => {
  if (!value || !value.trim()) {
    return false
  }

  const parsed = parsePhoneNumberFromString(value.trim())

  return Boolean(parsed?.isValid())
}

interface CountryOption {
  value: CountryCode
  label: string
  name: string
}

const regionNames =
  typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null

const countryName = (code: CountryCode): string =>
  regionNames?.of(code) ?? code

const countryOptions: CountryOption[] = getCountries()
  .slice()
  .sort()
  .map((code) => ({
    value: code,
    label: `${code} (+${getCountryCallingCode(code)})`,
    name: countryName(code),
  }))

const getDefaultCountry = (): CountryCode => {
  if (typeof navigator !== 'undefined') {
    const region = navigator.language?.split('-').pop()?.toUpperCase()

    if (region && isSupportedCountry(region)) {
      return region
    }
  }

  return 'US'
}

type PhoneValidation =
  | { status: 'empty' }
  | { status: 'valid'; e164: string; formatted: string }
  | { status: 'invalid'; message: string }

const getPhoneValidation = (
  display: string,
  country: CountryCode,
): PhoneValidation => {
  const trimmed = display.trim()

  if (!trimmed) {
    return { status: 'empty' }
  }

  const parsed = parsePhoneNumberFromString(trimmed, country)

  if (parsed?.isValid()) {
    return {
      status: 'valid',
      e164: parsed.format('E.164'),
      formatted: parsed.formatInternational(),
    }
  }

  const lengthResult = validatePhoneNumberLength(trimmed, country)
  const name = countryName(country)

  switch (lengthResult) {
    case 'TOO_SHORT':
      return {
        status: 'invalid',
        message: `Phone number is too short for ${name}.`,
      }
    case 'TOO_LONG':
      return {
        status: 'invalid',
        message: `Phone number is too long for ${name}.`,
      }
    case 'INVALID_LENGTH':
      return {
        status: 'invalid',
        message: `Phone number length is invalid for ${name}.`,
      }
    case 'NOT_A_NUMBER':
      return {
        status: 'invalid',
        message: 'Phone number contains invalid characters.',
      }
    case 'INVALID_COUNTRY':
      return {
        status: 'invalid',
        message: 'Please select a valid country.',
      }
    default:
      return {
        status: 'invalid',
        message: `Invalid prefix for ${name}.`,
      }
  }
}

const describeValue = (raw: string | undefined, fallback: CountryCode) => {
  const trimmed = (raw ?? '').trim()

  if (!trimmed) {
    return { country: fallback, display: '' }
  }

  const international = parsePhoneNumberFromString(trimmed)

  if (international) {
    return {
      country: international.country ?? fallback,
      display: international.formatNational(),
    }
  }

  const national = parsePhoneNumberFromString(trimmed, fallback)

  if (national) {
    return {
      country: national.country ?? fallback,
      display: national.formatNational(),
    }
  }

  return { country: fallback, display: trimmed }
}

const filterCountryOption = (input: string, option?: CountryOption) => {
  if (!option) {
    return false
  }

  const query = input.trim().toLowerCase()

  if (!query) {
    return true
  }

  return (
    option.value.toLowerCase().includes(query) ||
    option.label.toLowerCase().includes(query) ||
    option.name.toLowerCase().includes(query)
  )
}

export interface PhoneInputFieldProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  id?: string
  className?: string
}

const PhoneInputField = ({
  value,
  onChange,
  placeholder = '+1 (555) 123-4567',
  disabled = false,
  id,
  className,
}: PhoneInputFieldProps) => {
  const [state, setState] = useState(() =>
    describeValue(value, getDefaultCountry()),
  )
  const lastEmittedRef = useRef<string | null>(null)
  const countryRef = useRef(state.country)
  const messageId = useId()

  countryRef.current = state.country

  useEffect(() => {
    if (value === undefined || value === lastEmittedRef.current) {
      return
    }

    const next = describeValue(value, countryRef.current)

    setState(next)
    lastEmittedRef.current = value
  }, [value])

  const { country, display } = state
  const validation = useMemo(
    () => getPhoneValidation(display, country),
    [country, display],
  )

  const emit = (nextDisplay: string, nextCountry: CountryCode) => {
    const trimmed = nextDisplay.trim()

    if (!trimmed) {
      lastEmittedRef.current = ''
      onChange?.('')
      return
    }

    const parsed = parsePhoneNumberFromString(trimmed, nextCountry)
    const nextValue = parsed?.isValid() ? parsed.format('E.164') : trimmed

    lastEmittedRef.current = nextValue
    onChange?.(nextValue)
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value

    if (raw.trim().startsWith('+')) {
      const parsed = parsePhoneNumberFromString(raw)
      const nextCountry = parsed?.country ?? country
      const formatted = new AsYouType(nextCountry).input(raw)

      setState({ country: nextCountry, display: formatted })
      emit(formatted, nextCountry)
      return
    }

    const digits = raw.replace(/\D/g, '')
    const formatted = new AsYouType(country).input(digits)

    setState({ country, display: formatted })
    emit(formatted, country)
  }

  const handleCountryChange = (nextCountry: CountryCode) => {
    const digits = display.replace(/\D/g, '')

    if (!digits) {
      setState({ country: nextCountry, display: '' })
      lastEmittedRef.current = ''
      onChange?.('')
      return
    }

    let nationalDigits = digits

    if (display.trim().startsWith('+')) {
      const parsed = parsePhoneNumberFromString(display)

      if (
        parsed?.countryCallingCode &&
        nationalDigits.startsWith(parsed.countryCallingCode)
      ) {
        nationalDigits = nationalDigits.slice(parsed.countryCallingCode.length)
      }
    }

    const formatted = new AsYouType(nextCountry).input(nationalDigits)

    setState({ country: nextCountry, display: formatted })
    emit(formatted, nextCountry)
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-stretch gap-2">
        <Select<CountryCode, CountryOption>
          aria-label="Country"
          value={country}
          options={countryOptions}
          showSearch={{ filterOption: filterCountryOption }}
          onChange={handleCountryChange}
          disabled={disabled}
          status={validation.status === 'invalid' ? 'error' : undefined}
          style={{ width: 132 }}
          className="shrink-0"
          popupMatchSelectWidth={240}
        />
        <Input
          id={id}
          value={display}
          onChange={handleInputChange}
          placeholder={placeholder}
          autoComplete="tel"
          inputMode="tel"
          disabled={disabled}
          status={validation.status === 'invalid' ? 'error' : undefined}
          aria-invalid={validation.status === 'invalid'}
          aria-describedby={
            validation.status === 'empty' ? undefined : messageId
          }
          className="min-w-0 flex-1"
        />
      </div>

      {validation.status === 'invalid' && (
        <p
          id={messageId}
          role="alert"
          className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
        >
          {validation.message}
        </p>
      )}

      {validation.status === 'valid' && (
        <p
          id={messageId}
          role="status"
          className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
        >
          Valid number ·{' '}
          <span className="tabular-nums">{validation.formatted}</span>
        </p>
      )}
    </div>
  )
}

export default PhoneInputField
