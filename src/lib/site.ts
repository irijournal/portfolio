// A link the way it was typed in Pages CMS: "/essays/" is a page here, "linkedin.com/in/me" still needs its https.
export function at(link: string) {
  if (link.startsWith('/')) return import.meta.env.BASE_URL.replace(/\/$/, '') + link;
  if (/^(\w+:|#)/.test(link)) return link;
  return (/^[^/]+@/.test(link) ? 'mailto:' : 'https://') + link;
}

// "Jun 2026", or only "2025".
export const month = (date: string | Date, yearOnly = false) =>
  new Date(date).toLocaleDateString('en-US', { month: yearOnly ? undefined : 'short', year: 'numeric', timeZone: 'UTC' });
