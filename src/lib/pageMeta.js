import { translate } from './i18n.js'

const SITE = 'https://vehicle-numerology-eight.vercel.app'

// index.html carries the checker's title and description. The About page
// swaps in its own (and its own canonical address) while it's open.
let homeMeta = null

function el(selector) {
  return document.head.querySelector(selector)
}

export function applyPageMeta(route, lang) {
  const description = el('meta[name="description"]')
  const canonical = el('link[rel="canonical"]')
  const ogUrl = el('meta[property="og:url"]')
  const ogTitle = el('meta[property="og:title"]')
  if (!homeMeta) {
    homeMeta = {
      title: document.title,
      description: description?.content,
      canonical: canonical?.href,
      ogUrl: ogUrl?.content,
      ogTitle: ogTitle?.content,
    }
  }
  if (route === 'about') {
    const about = translate(lang, 'about')
    document.title = about.pageTitle
    if (description) description.content = about.pageDescription
    if (canonical) canonical.href = `${SITE}/about`
    if (ogUrl) ogUrl.content = `${SITE}/about`
    if (ogTitle) ogTitle.content = about.pageTitle
  } else {
    document.title = homeMeta.title
    if (description) description.content = homeMeta.description
    if (canonical) canonical.href = homeMeta.canonical
    if (ogUrl) ogUrl.content = homeMeta.ogUrl
    if (ogTitle) ogTitle.content = homeMeta.ogTitle
  }
}
