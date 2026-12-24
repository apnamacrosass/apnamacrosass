import { HOME, OWNER, SITE, URL_HERE, YEAR } from '@/lib/site';

/** What a list page is, for search engines. Only the page is ours: the videos are not claimed. `path` ends with a slash. */
export function PageData({ name, about, path = '', count }: { name: string; about: string; path?: string; count?: number }) {
  const who = { '@type': 'Person', name: OWNER }, mine = { creator: who, author: who, copyrightHolder: who, copyrightYear: Number(YEAR), copyrightNotice: `© ${YEAR} ${OWNER}. All Rights Reserved.` };
  const url = `${URL_HERE}${path}`, steps = [['Home', HOME], ['Videos', URL_HERE], ...(path ? [[name, url]] : [])];
  const data = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': `${HOME}#website`, url: HOME, name: SITE, ...mine },
    { '@type': 'CollectionPage', '@id': `${url}#page`, url, name, description: about, inLanguage: 'en', isAccessibleForFree: true, isPartOf: { '@id': `${HOME}#website` }, ...(count ? { mainEntity: { '@type': 'ItemList', name, numberOfItems: count } } : {}), ...mine },
    { '@type': 'BreadcrumbList', '@id': `${url}#path`, itemListElement: steps.map(([n, item], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item })) },
  ] };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
