import { customerLabel } from '../account/labels'
import { useState, type ReactNode } from 'react'
import { CheckCircle, AlertCircle } from 'lucide-react'
export type Choice = [string | number, string]
export type Field = [
  key: string,
  label: string,
  kind?: string | Choice[],
  initial?: string | number,
  optional?: boolean,
]
export type Values = Record<string, string>
export function EditorForm({
  title,
  onValues,
  fields,
  submit,
  lang = 0,
  label = 'Save',
  children,
}: {
  lang?: number
  title?: string
  onValues?: (values: Values) => void
  fields: Field[]
  submit: (values: Values) => unknown
  label?: string
  children?: ReactNode
}) {
  const t = customerLabel(lang)
  const [error, show] = useState(''),
    [done, count] = useState(0)
  return (
    <form
      className="panel form"
      onChange={(e) => {
        show('')
        if (onValues) {
          const data: Values = {}
          for (const [key, value] of new FormData(e.currentTarget)) data[key] = String(value).trim()
          onValues(data)
        }
      }}
      onSubmit={(e) => {
        e.preventDefault()
        const values: Values = {}
        for (const [key, value] of new FormData(e.currentTarget)) values[key] = String(value).trim()
        try {
          if (fields.some(([key, , , , optional]) => !optional && !values[key]))
            throw Error('Complete the required fields.')
          const message = submit(values)
          if (message instanceof Promise) throw Error('A synchronous action is required.')
          count(done + 1)
          show('✓ ' + (typeof message === 'string' ? message : t('Saved')))
        } catch (e) {
          show(t((e as Error).message))
        }
      }}
    >
      {title && <h2>{t(title)}</h2>}
      {fields.map(([key, name, type = 'text', value, optional]) => (
        <label key={key + done}>
          {t(name)}
          {Array.isArray(type) ? (
            <select name={key} required={!optional} defaultValue={value ?? type[0]?.[0] ?? ''}>
              {!type.length && <option value="">No eligible entries</option>}
              {type.map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <input
              required={!optional}
              name={key}
              maxLength={180}
              autoComplete="off"
              type={
                ['count', 'zero', 'money', 'integer', 'signed', 'percent', 'decimal', 'positive'].includes(
                  type,
                )
                  ? 'number'
                  : type
              }
              min={
                type === 'count'
                  ? 1
                  : type === 'positive'
                    ? 0.01
                    : ['zero', 'money', 'percent', 'decimal'].includes(String(type))
                      ? 0
                      : undefined
              }
              max={type === 'percent' ? 100 : undefined}
              step={
                ['money', 'percent', 'positive', 'signed'].includes(String(type))
                  ? 0.01
                  : type === 'decimal'
                    ? 0.001
                    : type === 'time'
                      ? 60
                      : 1
              }
              defaultValue={value}
            />
          )}
        </label>
      ))}
      {children}
      <button
        className="primary"
        disabled={fields.some(([, , type]) => Array.isArray(type) && !type.length)}
      >
        {t(label)}
      </button>
      {error && (
        <p className="notice" role={error.startsWith('✓') ? 'status' : 'alert'}>
          {error}
        </p>
      )}
    </form>
  )
}
export const skuOptions = (): Choice[] =>
  window.BimContent.products.map((v, i) => [i, v.name[0] + ' · ' + v.size])
export const choices = (...values: string[]): Choice[] => values.map((x) => [x, x])
export function useNotice() {
  const [message, set] = useState(''),
    [bad, fail] = useState(false)
  function run(fn: () => unknown, success = 'Saved') {
    try {
      fn()
      fail(false)
      set(success)
    } catch (e) {
      fail(true)
      set((e as Error).message)
    }
  }
  return {
    run,
    notice: message ? (
      <p className="notice" role={bad ? 'alert' : 'status'}>
        {bad ? <AlertCircle /> : <CheckCircle />}
        {message}
      </p>
    ) : null,
  }
}
export function Tabs({ items }: { items: Record<string, ReactNode> }) {
  const [tab, change] = useState(Object.keys(items)[0])
  const active = Object.hasOwn(items, tab) ? tab : Object.keys(items)[0]
  return (
    <>
      <div className="tools">
        {Object.keys(items).map((k) => (
          <button
            className={active === k ? 'current' : ''}
            aria-pressed={active === k}
            key={k}
            onClick={() => change(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <div key={active}>{items[active]}</div>
    </>
  )
}
