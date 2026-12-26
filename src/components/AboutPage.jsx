import { useEffect } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { DISPLAY_BANDS } from '../lib/numerology.js'
import { FANCY_PATTERNS, FANCY_TIERS } from '../lib/fancy.js'
import { STRINGS } from '../lib/i18n.js'
import { linkProps } from '../lib/useRoute.js'
import { Verdict } from './Verdict.jsx'
import { Chevron } from './Chevron.jsx'

// FAQPage structured data, always in English whatever the UI language, so it
// doesn't flip under crawlers. It lives here because Google expects it on the
// same page as the visible questions.
const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: STRINGS.en.seo.faq.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}

const FANCY_EXAMPLES = {
  quad: '7777',
  sequence: '1234, 6543',
  single: '0001–0009',
  round: '5000, 9900',
  mirror: '7337, 1001',
  repeat: '1212',
  doublePair: '1122',
  triple: '1119, 9111',
}
const FANCY_TIER_OF = { quad: 'premium', sequence: 'premium', single: 'premium' } // the rest are Fancy; Round is both

function Section({ id, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-24 flex-col gap-3">
      <h2 id={`${id}-heading`} tabIndex={-1} className="m-0 text-[25px] leading-tight font-extrabold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function AboutPage({ navigate, header }) {
  const { t, lang, fancyLabel } = useLang()
  const seo = t('seo')
  const about = t('about')

  // Land on the requested section ("/about#faq"), or at the top.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    const target = id && document.getElementById(id)
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [])

  const sections = [
    ['what', seo.whatIsHeading],
    ['how', seo.howHeading],
    ['verdicts', seo.bandsHeading],
    ['fancy', about.fancyHeading],
    ['available', about.availableHeading],
    ['wishlists', about.wishlistHeading],
    ['privacy', about.privacyHeading],
    ['faq', seo.faqHeading],
  ]
  const tierLabel = (key) => fancyLabel(FANCY_TIERS[key])
  const body = 'm-0 text-[17px] leading-relaxed text-muted'

  return (
    <div className="min-h-screen bg-background text-foreground">
      {header}

      <div className="mx-auto max-w-5xl px-5 pt-6 pb-16 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-14 lg:px-8">
        {/* Section links stay in view while reading — laptops only. */}
        <nav aria-label={about.contents} className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-1">
            <p className="m-0 mb-1 text-sm font-semibold text-muted">{about.contents}</p>
            {sections.map(([id, title]) => (
              <a key={id} href={`#${id}`} className="rounded-lg py-1.5 text-[15px] leading-snug text-foreground hover:underline">
                {title}
              </a>
            ))}
          </div>
        </nav>

        <article className="flex max-w-[68ch] flex-col gap-12">
          <div className="flex flex-col gap-3">
            <a {...linkProps(navigate, 'home')} className="flex min-h-11 items-center gap-1.5 self-start font-semibold text-muted hover:text-foreground">
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 3L5 9l6 6" />
              </svg>
              {about.back}
            </a>
            <h1 id="about-title" tabIndex={-1} className={`m-0 leading-tight font-extrabold ${lang === 'ta' ? 'text-[31px]' : 'text-[39px]'}`}>{about.title}</h1>
            <p className="m-0 text-[19px] leading-snug">{about.lead}</p>
          </div>

          <Section id="what" title={seo.whatIsHeading}>
            <p className={body}>{seo.whatIsBody}</p>
          </Section>

          <Section id="how" title={seo.howHeading}>
            <ol className="m-0 flex list-decimal flex-col gap-2 pl-6 text-[17px] leading-relaxed text-muted">
              {seo.howSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </Section>

          <Section id="verdicts" title={seo.bandsHeading}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[16px]">
                <thead>
                  <tr className="border-b-2 border-border-strong text-sm text-muted">
                    <th scope="col" className="py-2 pr-4 font-semibold">
                      {lang === 'ta' ? 'முடிவு' : 'Verdict'}
                    </th>
                    <th scope="col" className="py-2 font-semibold">
                      {lang === 'ta' ? 'அட்டவணைப் பெயர்' : 'Chart name'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {DISPLAY_BANDS.map((band) => (
                    <tr key={band.key} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-4">
                        <Verdict band={band} />
                      </td>
                      <td className="py-2.5 text-muted">{lang === 'ta' ? band.labelTa : band.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="fancy" title={about.fancyHeading}>
            <p className={body}>{about.fancyBody}</p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[16px]">
                <thead>
                  <tr className="border-b-2 border-border-strong text-sm text-muted">
                    {about.fancyCols.map((c) => (
                      <th key={c} scope="col" className="py-2 pr-4 font-semibold">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {FANCY_PATTERNS.map((p) => (
                    <tr key={p.key} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-4 font-bold text-fancy">
                        <span aria-hidden="true">✦ </span>
                        {fancyLabel(p)}
                      </td>
                      <td className="py-2.5 pr-4 font-plate text-lg font-bold whitespace-nowrap">{FANCY_EXAMPLES[p.key]}</td>
                      <td className="py-2.5 text-muted">
                        {p.key === 'round' ? about.fancyRoundTier : tierLabel(FANCY_TIER_OF[p.key] ?? 'fancy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="available" title={about.availableHeading}>
            <p className={body}>{about.availableBody}</p>
            <ol className="m-0 flex list-decimal flex-col gap-2 pl-6 text-[17px] leading-relaxed text-muted">
              {about.availableSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <p className={body}>{about.availableNote}</p>
          </Section>

          <Section id="wishlists" title={about.wishlistHeading}>
            <ul className="m-0 flex list-disc flex-col gap-2 pl-6 text-[17px] leading-relaxed text-muted">
              {about.wishlistPoints.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          </Section>

          <Section id="privacy" title={about.privacyHeading}>
            <p className={body}>{about.privacyBody}</p>
          </Section>

          <Section id="faq" title={seo.faqHeading}>
            <div className="divide-y divide-border border-y border-border">
              {seo.faq.map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-2 text-[17px] font-semibold">
                    {item.q}
                    <Chevron />
                  </summary>
                  <p className="m-0 pb-3 text-[17px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </Section>

          <p className="m-0 border-t border-border pt-6 text-[15px] text-muted">{about.disclaimer}</p>
        </article>
      </div>

      <script type="application/ld+json">{JSON.stringify(FAQ_SCHEMA)}</script>
    </div>
  )
}
