import { renderToString, renderToStaticMarkup } from 'react-dom/server'
import { App } from '../src/main'
import { metadata, origin, pages, pageIds, type Page } from '../src/pages'
import { seasonNow } from '../src/seasons/calendar'

export { origin, pages, pageIds }
export function render(page: Page) {
  const { title, url, tags, json } = metadata(page)
  const head = renderToStaticMarkup(
    <>
      <title>{title}</title>
      <link rel="canonical" href={url} />
      {Object.entries(tags).map(([key, value]) =>
        key.startsWith('og:') ? (
          <meta key={key} property={key} content={value} />
        ) : (
          <meta key={key} name={key} content={value} />
        ),
      )}
      <script id="page-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
    </>,
  )
  const body = renderToString(<App initial={{ page, anchor: '' }} />)
  return { head, body, season: seasonNow() }
}
