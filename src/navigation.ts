import { useLayoutEffect, useState } from 'react'
import { pages, pageIds, type Page } from './pages'

const portable = typeof location !== 'undefined' && location.protocol === 'file:'
export const pageHref = (id: Exclude<Page, 'home'>) => (portable ? '#/' + id : pages[id].path)
export const homeHref = (anchor: string, away = true) => (away && !portable ? '/#' : '#') + anchor
const pathPage = (path: string) => pageIds.find((id) => pages[id].path === path)

export type Route = { page: Page; anchor: string }
export function readRoute(): Route {
  const { pathname, search, hash } = location
  const fragment = hash.slice(1)
  const old = fragment === '/powerhouse' ? '/profitness' : fragment
  const legacy = pageIds.find((id) => old === '/' + id)
  const path = pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/'
  let page = legacy ?? pathPage(path) ?? 'home'
  const anchor = legacy ? '' : fragment
  // Old links opened the home sections from any screen.
  if (['top', 'work', 'about', 'achievement', 'services', 'beyond'].includes(anchor)) page = 'home'
  if (page === 'resume' && anchor === 'contact') page = 'home'
  if (portable) {
    if (fragment === '/powerhouse') history.replaceState(history.state, '', '#/profitness')
  } else if (legacy || (pathPage(path) && pages[page].path !== pathname)) {
    history.replaceState(history.state, '', pages[page].path + search + (legacy ? '' : hash))
  }
  return { page, anchor }
}

export function useRoute(initial: Route) {
  const [route, setRoute] = useState(initial)
  useLayoutEffect(() => {
    function change() {
      const next = readRoute()
      setRoute((prev) => (prev.page === next.page && prev.anchor === next.anchor ? prev : next))
    }
    // Keep native new tabs, downloads, local anchors and external links intact.
    function follow(e: MouseEvent) {
      if (
        portable ||
        e.defaultPrevented ||
        e.button !== 0 ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return
      const a = e.target instanceof Element ? e.target.closest('a') : null
      if (
        !a ||
        a.target ||
        a.hasAttribute('download') ||
        a.origin !== location.origin ||
        a.pathname === location.pathname ||
        !pathPage(a.pathname)
      )
        return
      e.preventDefault()
      history.pushState(
        null,
        '',
        a.pathname +
          (a.search ||
            (new URLSearchParams(location.search).get('hero') === 'classic' ? '?hero=classic' : '')) +
          a.hash,
      )
      change()
    }
    document.addEventListener('click', follow)
    window.addEventListener('popstate', change)
    window.addEventListener('hashchange', change)
    return () => {
      document.removeEventListener('click', follow)
      window.removeEventListener('popstate', change)
      window.removeEventListener('hashchange', change)
    }
  }, [])
  return route
}
