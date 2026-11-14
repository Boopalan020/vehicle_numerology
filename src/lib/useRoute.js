import { useCallback, useEffect, useState } from 'react'

// Two pages, no router library: "/" (the checker) and "/about". Moving
// between them uses the browser's history, so Back and Forward work and the
// checker stays mounted — results survive a visit to About. vercel.json
// sends /about to index.html so the address works when shared or refreshed.
export const ROUTES = { home: '/', about: '/about' }

function routeFromPath(pathname) {
  return pathname.replace(/\/+$/, '') === '/about' ? 'about' : 'home'
}

export function useRoute() {
  const [route, setRoute] = useState(() => routeFromPath(window.location.pathname))

  useEffect(() => {
    const onPop = () => setRoute(routeFromPath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // `hash` jumps to a section ("faq", "privacy") once the page has drawn.
  const navigate = useCallback((to, hash = '') => {
    const url = ROUTES[to] + (hash ? `#${hash}` : '')
    if (window.location.pathname + window.location.hash !== url) window.history.pushState({}, '', url)
    setRoute(to)
  }, [])

  return [route, navigate]
}

// A plain link that still works without JavaScript (and for crawlers), but
// moves in-app on an ordinary click.
export function linkProps(navigate, to, hash = '') {
  return {
    href: ROUTES[to] + (hash ? `#${hash}` : ''),
    onClick: (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      navigate(to, hash)
    },
  }
}
