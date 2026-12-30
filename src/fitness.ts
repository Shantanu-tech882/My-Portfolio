export type Measurements = { cm: string; kg: string; ft: string; inches: string; lb: string }
export type Unit = 'metric' | 'imperial'
export type Errors = Partial<Record<keyof Measurements, string>>
export const empty: Measurements = { cm: '', kg: '', ft: '', inches: '', lb: '' }
const inch = 2.54
const pound = 0.45359237
const number = (raw: string) =>
  /^\d+(?:[.,]\d*)?$/.test(raw.trim()) ? Number(raw.replace(',', '.')) : NaN
const show = (n: number) => (Number.isFinite(n) ? String(Number(n.toFixed(2))) : '')

// Retain the original values when switching back. Only user edits invalidate them.
export function convert(fields: Measurements, to: Unit): Measurements {
  const values = { ...fields }
  if (to === 'metric') {
    const feet = number(fields.ft)
    if (!values.cm && Number.isInteger(feet) && (!fields.inches || number(fields.inches) < 12))
      values.cm = show((feet * 12 + number(fields.inches || '0')) * inch)
    if (!values.kg) values.kg = show(number(fields.lb) * pound)
  } else {
    const total = Number((number(fields.cm) / inch).toFixed(2))
    if (!values.ft && !values.inches && Number.isFinite(total)) {
      values.ft = String(Math.floor(total / 12))
      values.inches = show(total % 12)
    }
    if (!values.lb) values.lb = show(number(fields.kg) / pound)
  }
  return values
}

// CDC adult categories (age 20+). Compare before rounding for the display.
const groups = ['Underweight', 'Healthy weight', 'Overweight', 'Obesity']
function band(bmi: number) {
  return bmi < 18.5 ? 0 : bmi < 25 ? 1 : bmi < 30 ? 2 : 3
}
export function calculate(
  values: Measurements,
  units: Unit,
  source = { height: units, weight: units },
) {
  const metric = units === 'metric'
  const ft = number(values.ft)
  const inches = number(values.inches || '0')
  // Calculate from what the visitor entered, even after displaying rounded conversions.
  const cm = source.height === 'metric' ? number(values.cm) : (ft * 12 + inches) * inch
  const kg = source.weight === 'metric' ? number(values.kg) : number(values.lb) * pound
  const errors: Errors = {}
  if (!metric && !(inches >= 0 && inches < 12)) errors.inches = 'Use 0 to less than 12 inches.'
  if (!metric && (!Number.isInteger(ft) || ft <= 0)) errors.ft = 'Enter whole feet.'
  if (!errors.inches && !errors.ft && (!(cm >= 50 && cm <= 280) || (metric && !number(values.cm))))
    errors[metric ? 'cm' : 'ft'] = metric
      ? 'Check your height in centimetres (50–280).'
      : 'Check your height in feet and inches.'
  if (!(kg >= 15 && kg <= 700))
    errors[metric ? 'kg' : 'lb'] = metric
      ? 'Check your weight in kilograms (15–700).'
      : 'Check your weight in pounds (34–1,543).'
  if (Object.keys(errors).length) return { errors, result: null }
  const bmi = Number(((kg * 10000) / (cm * cm)).toFixed(9))
  const index = band(bmi)
  const decimal = bmi.toFixed(1)
  const display = band(Number(decimal)) === index ? decimal : '< ' + decimal
  return { errors, result: { display, category: groups[index], index } }
}

type Step = [action: string, time: string]
// Short examples only. BMI does not establish tolerance for exercise.
// Allow the visitor to switch position and vary the middle exercise by day.
const standing = [
  ['Walk slowly with relaxed arm swings', 'Alternate easy steps and gentle heel lifts with support'],
  [
    'Alternate 1 min of walking and 1 min of side steps',
    'Walk for 1 min, then march in place for 1 min. Repeat.',
  ],
  [
    'Alternate 1 min of easy walking and 1 min of step-touches',
    'Take short steps and gently swing your arms',
  ],
  [
    'Do 4 rounds of 30 sec walking and 30 sec resting.',
    'Hold a sturdy chair. Alternate 30 sec of toe taps and 30 sec of rest.',
  ],
]
const seated = [
  [
    'Gently lift one arm at a time, resting between sets',
    'Alternate heel lifts and gentle forward reaches',
  ],
  [
    'Alternate 1 min of seated marching and 1 min of toe taps',
    'March slowly, adding gentle arm swings',
  ],
  [
    'Alternate 1 min of heel taps and 1 min of light marching',
    'Lift one knee at a time, pausing between lifts',
  ],
  [
    'Do 4 rounds of 30 sec marching and 30 sec resting.',
    'Alternate 30 sec of gentle ankle pumps and 30 sec of rest.',
  ],
]
export function routine(index: number, sit: boolean, date = new Date()): Step[] {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % 2
  return [
    [sit ? 'Roll your shoulders on a stable chair' : 'Warm up with easy steps in place', '2 min'],
    [(sit ? seated : standing)[index][day], '4 min'],
    [sit ? 'Slowly point and flex your feet' : 'Slow your walk and relax your shoulders', '2 min'],
  ]
}
