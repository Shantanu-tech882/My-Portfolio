import { tr } from './language/runtime'
import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowRight, ArrowUpRight, ChevronLeft, RotateCcw } from 'lucide-react'
import { profile } from './profile'
import {
  calculate,
  convert,
  empty,
  routine,
  type Unit,
  type Errors,
  type Measurements,
} from './fitness'

type Result = NonNullable<ReturnType<typeof calculate>['result']>

function Switch({
  label,
  choices,
  second,
  change,
}: {
  label: string
  choices: [string, string]
  second: boolean
  change: (value: boolean) => void
}) {
  return (
    <div className="fit-switch" role="group" aria-label={label}>
      {choices.map((choice, i) => (
        <button
          key={choice}
          type="button"
          aria-pressed={second === (i === 1)}
          onClick={() => change(i === 1)}
        >
          {choice}
        </button>
      ))}
    </div>
  )
}

const units = { cm: 'cm', kg: 'kg', ft: 'ft', inches: 'in', lb: 'lb' }
const placeholders = { cm: '175', kg: '70', ft: '5', inches: '9', lb: '154' }
const names = {
  cm: 'Height in centimetres',
  kg: 'Weight in kilograms',
  ft: 'Height in feet',
  inches: 'Additional inches',
  lb: 'Weight in pounds',
}

export function FitnessDemo() {
  const [unit, setUnit] = useState<Unit>('metric')
  const [values, setValues] = useState<Measurements>(empty)
  const source = useRef<{ height: Unit; weight: Unit }>({ height: 'metric', weight: 'metric' })
  const [errors, setErrors] = useState<Errors>({})
  const [result, setResult] = useState<Result | null>(null)
  const [sit, setSit] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const nextFocus = useRef<string | null>(null)
  const metric = unit === 'metric'
  useLayoutEffect(() => {
    if (!nextFocus.current) return
    const target = document.getElementById(nextFocus.current)
    nextFocus.current = null
    target?.focus({ preventScroll: true })
    const block = card.current
    if (block) {
      const rect = block.getBoundingClientRect()
      const header = document.querySelector('header')?.getBoundingClientRect().bottom || 0
      if (rect.top < header || rect.bottom > window.innerHeight)
        block.scrollIntoView({ block: 'start' })
    }
  }, [result, errors])
  function edit(key: keyof Measurements, value: string) {
    source.current[key === 'kg' || key === 'lb' ? 'weight' : 'height'] = unit
    const updated = { ...values, [key]: value }
    if (key === 'cm') {
      updated.ft = ''
      updated.inches = ''
    }
    if (key === 'ft' || key === 'inches') updated.cm = ''
    if (key === 'lb') updated.kg = ''
    if (key === 'kg') updated.lb = ''
    setValues(updated)
    setErrors({})
  }
  function changeUnits(imperial: boolean) {
    const next = imperial ? 'imperial' : 'metric'
    if (unit === next) return
    setUnit(next)
    setValues(convert(values, next))
    setErrors({})
  }
  function reset() {
    setValues(empty)
    setErrors({})
    setResult(null)
    setSit(false)
    nextFocus.current = metric ? 'bmi-cm' : 'bmi-ft'
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const answer = calculate(values, unit, source.current)
    setErrors(answer.errors)
    setResult(answer.result)
    if (answer.result) {
      setSit(answer.result.index === 3)
      nextFocus.current = 'bmi-result'
    } else {
      const first = (metric ? (['cm', 'kg'] as const) : (['ft', 'inches', 'lb'] as const)).find(
        (key) => answer.errors[key],
      )
      nextFocus.current = 'bmi-' + first
    }
  }
  function field(key: keyof Measurements) {
    return (
      <label className="fit-field">
        <input
          id={'bmi-' + key}
          type="text"
          autoComplete="off"
          maxLength={10}
          inputMode={key === 'ft' ? 'numeric' : 'decimal'}
          value={values[key]}
          placeholder={placeholders[key]}
          onChange={(e) => edit(key, e.currentTarget.value)}
          aria-label={tr(names[key])}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? 'bmi-errors' : undefined}
        />
        <span>{units[key]}</span>
      </label>
    )
  }
  return (
    <section
      id="demo"
      className="container section split feature fitness-demo"
      aria-labelledby="bmi-title"
    >
      <div className="fitness-intro">
        <div className="eyebrow">{tr('Interactive demo')}</div>
        <h2 id="bmi-title" tabIndex={-1}>
          {tr('Check your BMI')}
          <span className="period">.</span>
        </h2>
        <p>
          {tr(
            'Enter your height and weight to get your body mass index and a short routine for today.',
          )}
        </p>
        <blockquote>{tr('“Trade your next scroll for your first rep.”')}</blockquote>
        <a
          className="line-link gym-link"
          href={profile.powerhouse}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tr('Visit Powerhouse Fit X')} <ArrowUpRight />
        </a>
      </div>
      <div className="demo bmi-card" ref={card}>
        {!result ? (
          <form className="bmi-form" onSubmit={submit} noValidate>
            <div className="fit-top">
              <span className="bmi-tag">
                <Activity size={20} /> {tr('Adults 20+')}
              </span>
              <Switch
                label={tr('Measurement units')}
                choices={[tr('Metric'), tr('Imperial')]}
                second={!metric}
                change={changeUnits}
              />
            </div>
            <div className="measurements">
              <div>
                <label className="measure-name" htmlFor={metric ? 'bmi-cm' : 'bmi-ft'}>
                  {tr('Height')}
                </label>
                {metric ? (
                  field('cm')
                ) : (
                  <div className="fit-height">
                    {field('ft')}
                    {field('inches')}
                  </div>
                )}
              </div>
              <div>
                <label className="measure-name" htmlFor={metric ? 'bmi-kg' : 'bmi-lb'}>
                  {tr('Weight')}
                </label>
                {field(metric ? 'kg' : 'lb')}
              </div>
            </div>
            {Object.keys(errors).length > 0 && (
              <div role="alert" id="bmi-errors">
                {Object.values(errors).map((s) => (
                  <div key={tr(s)}>{tr(s)}</div>
                ))}
              </div>
            )}
            <button type="submit" className="fit-action bmi-submit">
              {tr('Calculate BMI')} <ArrowRight size={18} />
            </button>
            <div className="fit-tail">
              <span>{tr('Calculated on this device.')}</span>
              <button type="button" className="fit-edit" onClick={reset}>
                <RotateCcw size={14} />
                {tr('Reset')}
              </button>
            </div>
          </form>
        ) : (
          <div className="fit-result">
            <div className="fit-top">
              <span className="bmi-tag">
                <Activity size={20} /> {tr('Your BMI')}
              </span>
              <button
                className="fit-edit"
                type="button"
                onClick={() => {
                  nextFocus.current = metric ? 'bmi-cm' : 'bmi-ft'
                  setResult(null)
                }}
              >
                <ChevronLeft size={16} />
                {tr('Edit')}
              </button>
            </div>
            <div
              tabIndex={-1}
              id="bmi-result"
              role="group"
              aria-label={tr('Your BMI is') + ' ' + result.display + ', ' + tr(result.category)}
            >
              <output id="bmi-score">{result.display}</output>
              <span>{tr(result.category)}</span>
            </div>
            <div className="fit-top routine-title">
              <h3>{tr('8-minute routine')}</h3>
              <Switch
                label={tr('Routine position')}
                choices={[tr('Standing'), tr('Seated')]}
                second={sit}
                change={setSit}
              />
            </div>
            <ol className="routine" aria-live="polite">
              {routine(result.index, sit).map(([step, duration], i) => (
                <li key={i}>
                  <span>{tr(step)}</span>
                  <b>{tr(duration)}</b>
                </li>
              ))}
            </ol>
            <div className="fit-note">
              {tr('Go at your own pace and rest as needed. Stop if you feel pain or dizziness.')}
            </div>
            <a
              className="fit-action bmi-visit"
              href={profile.powerhouse}
              target="_blank"
              rel="noopener noreferrer"
            >
              {tr('Try Powerhouse Fit X')} <ArrowUpRight size={18} />
            </a>
          </div>
        )}
        <div className="fit-caution">
          {tr('BMI is a')}{' '}
          <a
            href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr('screening measure')}
          </a>{' '}
          {tr('for adults 20+. It can’t tell you how fit you are.')}
        </div>
      </div>
    </section>
  )
}
