import { profile, projects } from './profile'

export const origin = 'https://shantanu-portfolio-in.pages.dev'
export const pages = {
  home: {
    path: '/',
    title: 'Shantanu Shaw — Full-Stack & Creative Developer',
    description:
      'Explore Shantanu Shaw’s web and mobile projects, from an AI study planner to a gym website, and step into a playable 3D valley. Based in Jharkhand, India.',
    image: 'portfolio',
    alt: 'Shantanu Shaw working beside a mountain lake in his interactive portfolio',
  },
  outstand: {
    path: '/projects/outstand',
    title: 'OUT-STAND — AI Study Planner | Shantanu Shaw',
    description:
      'See how Shantanu Shaw built OUT-STAND for web and mobile. Explore a weekly study plan, AI tutoring, quizzes and a focus timer in the product tour.',
    image: 'outstand',
    alt: 'OUT-STAND study planner with the dashboard, focus timer and quiz screens',
  },
  profitness: {
    path: '/projects/pro-fitness-gym',
    title: 'Pro Fitness Gym — Website Case Study | Shantanu Shaw',
    description:
      'Tour the Pro Fitness Gym website for Chakradharpur. Explore four training zones, a weekly workout planner and WhatsApp trial enquiries. Try the BMI demo.',
    image: 'pro-fitness',
    alt: 'Pro Fitness Gym mobile site with the home screen and training zones',
  },
  resume: {
    path: '/resume',
    title: 'Shantanu Shaw — Developer Résumé | Skills & Education',
    description:
      'Read Shantanu Shaw’s full-stack developer résumé, including projects, technical skills and BCA studies in AI and Deep Learning. Download a PDF or Word copy.',
    image: 'portfolio',
    alt: 'Shantanu Shaw working beside a mountain lake in his interactive portfolio',
  },
} as const
export type Page = keyof typeof pages
export const pageIds = Object.keys(pages) as Page[]

export function metadata(page: Page) {
  const { path, title, description, image, alt } = pages[page]
  const url = origin + path
  const cover = origin + '/social/' + image + '.jpg'
  const person = {
    '@type': 'Person',
    '@id': origin + '/#shantanu',
    name: profile.name,
    url: origin + '/',
    jobTitle: 'Full-Stack & Creative Developer',
    sameAs: [profile.github, profile.linkedin, profile.instagram, profile.x],
  }
  const project = page === 'outstand' || page === 'profitness'
  const entity = project
    ? {
        '@type': 'CreativeWork',
        name: projects[page],
        url: profile[page],
        creator: person,
      }
    : person
  return {
    title,
    url,
    tags: {
      description,
      'og:type': project ? 'article' : 'website',
      'og:site_name': 'Shantanu Shaw',
      'og:title': title,
      'og:description': description,
      'og:url': url,
      'og:image': cover,
      'og:image:type': 'image/jpeg',
      'og:image:alt': alt,
      'og:image:width': '1200',
      'og:image:height': '630',
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': cover,
      'twitter:image:alt': alt,
    },
    json: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': page === 'home' ? 'ProfilePage' : 'WebPage',
      name: title,
      description,
      url,
      image: cover,
      mainEntity: entity,
      isPartOf: {
        '@type': 'WebSite',
        '@id': origin + '/#website',
        name: profile.name,
        url: origin + '/',
      },
      ...(project ? { author: { '@id': person['@id'] } } : {}),
    }).replace(/</g, '\\u003c'),
  }
}

// Initial HTML comes from the build. Keep it in sync on soft navigations.
export function updateMetadata(page: Page) {
  const data = metadata(page)
  document.title = data.title
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonical) canonical.href = data.url
  for (const [key, value] of Object.entries(data.tags)) {
    const attr = key.startsWith('og:') ? 'property' : 'name'
    const element = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
    if (element) element.content = value
  }
  const schema = document.getElementById('page-schema')
  if (schema) schema.textContent = data.json
}
