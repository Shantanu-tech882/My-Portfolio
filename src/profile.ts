// To add the approved photo, import its image file and assign it below.
export const portrait: string = ''

export const profile = {
  name: 'Shantanu Shaw',
  github: 'https://github.com/Shantanu-tech882',
  linkedin: 'https://www.linkedin.com/in/shantanu-shaw-',
  instagram: 'https://instagram.com/__shantanu__shaw__.56',
  x: 'https://x.com/ShantanuShaw69',
  outstand: 'https://out-stand.vercel.app',
  profitness: 'https://profitness-foryou.netlify.app/',
  timeZone: 'Asia/Kolkata',
}
export const projects = { outstand: 'OUT-STAND', profitness: 'Pro Fitness Gym' }
export type Project = keyof typeof projects

export const CONTACT_SUBJECT_EVENT = 'ss-contact-subject'

export function goToContact(event?: { preventDefault: () => void }, subject?: string) {
  const section = document.getElementById('contact')
  if (!section) return
  event?.preventDefault()
  if (subject) {
    window.dispatchEvent(new CustomEvent(CONTACT_SUBJECT_EVENT, { detail: subject }))
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
  document.getElementById('contact-name')?.focus({ preventScroll: true })
}
