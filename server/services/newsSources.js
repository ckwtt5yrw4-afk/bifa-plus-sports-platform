// Default news feeds seeded on first start (admin can pause, resume or add more in Admin → News → Sources).
// Only headline, link and a short excerpt are stored; the site links out to the publisher for the full story.
// Check each publisher's RSS terms before any commercial use – the admin is responsible for that decision.
export const DEFAULT_NEWS_SOURCES = [
  { name: 'BIFA (bifa.ai)', url: 'https://bifa.ai/feed/', trust: 'official', sports: ['football'], lang: 'en', note: 'BIFA’s own website feed.' },
  { name: 'BRICS SPORT', url: 'https://brics-sport.ru/feed/', trust: 'aggregator', sports: [], lang: 'ru', note: 'Partner institutional publisher (Russian). Public RSS: headline + link only.' },
  { name: 'The National – Sport (UAE)', url: 'https://www.thenationalnews.com/arc/outboundfeeds/rss/category/sport/?outputType=xml', trust: 'reliable', sports: [], lang: 'en', note: 'Public RSS: headline + link only.' },
  { name: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml', trust: 'reliable', sports: [], lang: 'en', note: 'Public RSS (BBC terms for RSS feeds): headline + link only.' },
  { name: 'ESPN FC', url: 'https://www.espn.com/espn/rss/soccer/news', trust: 'reliable', sports: ['football'], lang: 'en', note: 'Public RSS: headline + link only.' },
  { name: 'The Guardian – Football', url: 'https://www.theguardian.com/football/rss', trust: 'reliable', sports: ['football'], lang: 'en', note: 'Public RSS: headline + link only.' },
  { name: 'Sky Sports', url: 'https://www.skysports.com/rss/12040', trust: 'reliable', sports: [], lang: 'en', note: 'Public RSS: headline + link only.' },
];

export function seedNewsSources(db) {
  const ins = db.prepare('INSERT OR IGNORE INTO news_sources(name,url,trust_level,sports,license_note) VALUES (?,?,?,?,?)');
  for (const s of DEFAULT_NEWS_SOURCES) ins.run(s.name, s.url, s.trust, JSON.stringify(s.sports), s.note);
}
