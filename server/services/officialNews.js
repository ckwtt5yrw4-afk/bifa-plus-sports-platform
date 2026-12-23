// BIFA official news: published editorial articles that ship with the platform.
// Every article states its source. Each fact here is also documented elsewhere on the site
// (founder milestones, cooperation and knowledge pages). Inserted once by slug and never
// overwritten, so admin edits, corrections and removals in the newsroom are kept.

export const OFFICIAL_NEWS = [
  {
    slug: 'fatum-world-premiere-moscow-2021', category: 'general', sport: null, verification: 'official', published_at: '2021-04-13',
    title_en: '“Fatum” world premiere in Moscow',
    title_ar: 'العرض العالمي الأول للعبة "فاتوم" في موسكو',
    summary_en: 'World premiere of the intellectual sports game "Fatum" and its first training tournament, with eight FIDE grandmasters from eight federal districts of Russia.',
    summary_ar: 'العرض العالمي الأول للعبة الذهنية الرياضية "فاتوم" وبطولتها التدريبية الأولى بمشاركة ثمانية أساتذة كبار من الاتحاد الدولي للشطرنج من ثماني مقاطعات فيدرالية روسية.',
    sources: [{ name: 'International Federation of BRICS Intellectual Games', url: 'https://www.TheFatum.com' }],
  },
  {
    slug: 'bifa-signs-cooperation-agreements-2024', category: 'bifa_official', sport: 'football', verification: 'official', published_at: '2024-10-18',
    title_en: 'BIFA signs cooperation agreements with BRICS partners',
    title_ar: 'بيفا توقّع اتفاقيات تعاون مع شركاء من دول بريكس',
    summary_en: 'On 18 October 2024 BIFA signed three memoranda of understanding: with the International Alliance of BRICS Strategic Projects, the BRICS International Sports Center and the International Federation of BRICS Intellectual Games.',
    summary_ar: 'في 18 أكتوبر 2024 وقّعت بيفا ثلاث مذكرات تفاهم مع التحالف الدولي لمشاريع بريكس الاستراتيجية ومركز بريكس الرياضي الدولي والاتحاد الدولي للألعاب الذهنية لدول بريكس.',
    sources: [{ name: 'BIFA press article “Ball of unity”, 2025', url: '' }],
  },
  {
    slug: 'bifa-appoints-china-representative', category: 'bifa_official', sport: 'football', verification: 'confirmed', published_at: '2025-04-30',
    title_en: 'BIFA appoints a China representative',
    title_ar: 'بيفا تعيّن ممثلة لها في الصين',
    summary_en: 'BRICS SPORT reported that BIFA’s founder signed an authorization appointing Wang Min as BIFA’s representative in China. The initiative was presented as an opportunity to expand football exchanges, develop industry connections and encourage cultural dialogue.',
    summary_ar: 'أفاد موقع BRICS SPORT بأن مؤسس بيفا وقّع تفويضاً بتعيين وانغ مين ممثلة لبيفا في الصين. وقُدّمت المبادرة كفرصة لتوسيع التبادل الكروي وتطوير الروابط المهنية وتشجيع الحوار الثقافي.',
    image_path: '/img/people/wang-min.jpg', image_credit: 'Wang Min. Photo: bifa.ai',
    sources: [{ name: 'BRICS SPORT', url: 'https://brics-sport.ru/30-%D0%B0%D0%BF%D1%80%D0%B5%D0%BB%D1%8F-2025-%D0%B3%D0%BE%D0%B4%D0%B0-%D0%B2-1700-%D0%BF%D0%BE-%D0%BF%D0%B5%D0%BA%D0%B8%D0%BD%D1%81%D0%BA%D0%BE%D0%BC%D1%83-%D0%B2%D1%80%D0%B5%D0%BC%D0%B5%D0%BD%D0%B8/' }],
  },
  {
    slug: 'bifa-founder-india-meetings-2026', category: 'bifa_official', sport: 'football', verification: 'confirmed', published_at: '2026-08-23',
    title_en: 'BIFA’s founder takes part in India sports and youth meetings',
    title_ar: 'مؤسس بيفا يشارك في اجتماعات الرياضة والشباب في الهند',
    summary_en: 'BRICS SPORT reported the participation of BIFA’s founder in the India meetings. On 23 August the sports ministers adopted a joint declaration, according to the Government of India.',
    summary_ar: 'أفاد موقع BRICS SPORT بمشاركة مؤسس بيفا في اجتماعات الهند. وفي 23 أغسطس اعتمد وزراء الرياضة إعلاناً مشتركاً، بحسب الحكومة الهندية.',
    image_path: '/img/people/salem-al-mazini.jpg', image_credit: 'Dr. Salem Humaid Saif Al Mazini. Photo: BRICS Africa Festival brochure',
    sources: [
      { name: 'BRICS SPORT', url: 'https://brics-sport.ru/%D1%81%D0%B0%D0%BC%D0%BC%D0%B8%D1%82-%D0%B1%D1%80%D0%B8%D0%BA%D1%81-%D0%BC%D0%B8%D0%BD%D0%B8%D1%81%D1%82%D1%80%D0%BE%D0%B2-%D1%81%D0%BF%D0%BE%D1%80%D1%82%D0%B0-%D0%B8-%D0%BF%D0%BE-%D0%B4%D0%B5%D0%BB/' },
      { name: 'Press Information Bureau, Government of India', url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2302494&lang=2&reg=48', primary: false },
    ],
  },
  {
    slug: 'bifa-announces-india-chapter', category: 'bifa_official', sport: 'football', verification: 'confirmed', published_at: '2026-09-13',
    title_en: 'BIFA announces its India chapter',
    title_ar: 'بيفا تعلن عن فرعها في الهند',
    summary_en: 'ANI coverage carried by The Tribune reported that BIFA announced its India chapter at an event on the sidelines of the 18th BRICS Summit. The launch was presented as an initiative to build connections and promote peace and integration through football.',
    summary_ar: 'أفادت وكالة ANI، في تقرير نشرته صحيفة ذا تريبيون، بأن بيفا أعلنت عن فرعها في الهند خلال فعالية على هامش قمة بريكس الثامنة عشرة. وقُدّم الإطلاق كمبادرة لبناء الروابط وتعزيز السلام والتكامل من خلال كرة القدم.',
    sources: [{ name: 'ANI / The Tribune', url: 'https://www.tribuneindia.com/news/sports/bifa-launches-india-chapter-to-strengthen-brics-ties-through-football/amp' }],
  },
  {
    slug: 'india-hosts-traditional-sports-2026', category: 'general', sport: null, verification: 'official', published_at: '2026-10-12',
    title_en: 'India hosts traditional and indigenous sports',
    title_ar: 'الهند تستضيف الرياضات التقليدية والتراثية',
    summary_en: 'Ten nations showcased their sporting traditions, including the UAE’s Al Tabbah, India’s sports ministry reported. This was not a BIFA event.',
    summary_ar: 'عرضت عشر دول تقاليدها الرياضية، ومنها لعبة «الطبة» الإماراتية، بحسب وزارة الرياضة الهندية. ولم تكن هذه فعالية لبيفا.',
    sources: [{ name: 'Press Information Bureau, Government of India', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2322256&lang=1&reg=3' }],
  },
];

export function seedOfficialNews(db) {
  const exists = db.prepare('SELECT 1 FROM articles WHERE slug=?');
  const sportOk = db.prepare('SELECT 1 FROM sports WHERE code=?');
  const ins = db.prepare(`INSERT INTO articles(slug,category,sport,title_en,title_ar,summary_en,summary_ar,image_path,image_credit,verification,status,origin,published_at,updated_at,created_at)
                          VALUES (?,?,?,?,?,?,?,?,?,?,'published','editorial',?,?,?)`);
  const src = db.prepare('INSERT INTO article_sources(article_id,source_name,url,is_primary) VALUES (?,?,?,?)');
  for (const a of OFFICIAL_NEWS) {
    if (exists.get(a.slug)) continue;
    const sport = a.sport && sportOk.get(a.sport) ? a.sport : null;
    const r = ins.run(a.slug, a.category, sport, a.title_en, a.title_ar, a.summary_en, a.summary_ar, a.image_path || null, a.image_credit || null, a.verification, a.published_at, a.published_at, a.published_at);
    a.sources.forEach((s, i) => src.run(r.lastInsertRowid, s.name, s.url, s.primary === false || i > 0 ? 0 : 1));
  }
}
