// "BIFA+ Global Sports Cooperation – Website Content & Evidence Master" (Editorial Master V1.0, 13 Dec 2026).
// Public-facing copy only. Internal sections of that document (CMS model, QA checklist, internal partner
// contact list, archiving instructions) are deliberately NOT published.
//
// Rules carried over from the master:
//  • Policy documents are government / intergovernmental references – never presented as BIFA agreements.
//  • "Informed by", "consistent with", "seeks to contribute to" – never "appointed", "mandated", "official implementing body".
//  • Proposed programmes and events stay labelled "proposed" until delivery is confirmed.
//  • External reporting is attributed; syndicated copies of one ANI report count as one source.
//  • Impact metrics are published only once validated – no placeholder numbers.
import { ABOUT } from './allianceData.js';
import { CONTACT, ENGAGEMENT } from './bifaContent.js';

// ── §02 About BIFA+ (proposed public copy) ──
Object.assign(ABOUT, {
  intro_en: 'BIFA+ is a UAE-origin international sports and cultural platform focused on connecting communities through football, broader sporting activities, education and cultural exchange. Its vision is to create accessible pathways for participation, cross-border collaboration and lasting people-to-people relationships.',
  intro_ar: 'بيفا بلس منصة رياضية وثقافية دولية انطلقت من دولة الإمارات، تركّز على ربط المجتمعات عبر كرة القدم والأنشطة الرياضية الأوسع والتعليم والتبادل الثقافي. وتتمثل رؤيتها في إتاحة مسارات ميسّرة للمشاركة والتعاون العابر للحدود وبناء علاقات دائمة بين الشعوب.',
  intro2_en: 'BIFA+ seeks to work with cities, educational institutions, sports organisations, community groups and private-sector partners to develop inclusive and sustainable programmes. Football is the starting point; sport and culture provide the wider platform for cooperation.',
  intro2_ar: 'تسعى بيفا بلس إلى العمل مع المدن والمؤسسات التعليمية والمنظمات الرياضية والمجموعات المجتمعية وشركاء القطاع الخاص لتطوير برامج شاملة ومستدامة. كرة القدم هي نقطة الانطلاق، والرياضة والثقافة هما المنصة الأوسع للتعاون.',
  mission_en: 'Develop practical opportunities for communities, young people and institutions to connect through sport and culture.',
  mission_ar: 'تطوير فرص عملية تتيح للمجتمعات والشباب والمؤسسات التواصل عبر الرياضة والثقافة.',
  vision_en: 'A connected international community where participation, mutual respect and cultural understanding are strengthened through sport.',
  vision_ar: 'مجتمع دولي مترابط تتعزّز فيه المشاركة والاحترام المتبادل والتفاهم الثقافي من خلال الرياضة.',
  values: [
    ['Inclusion', 'الشمول'], ['Fair play', 'اللعب النظيف'], ['Cultural respect', 'احترام الثقافات'], ['Safeguarding', 'الحماية'],
    ['Transparency', 'الشفافية'], ['Accessibility', 'إتاحة المشاركة'], ['Sustainable collaboration', 'التعاون المستدام'],
  ],
  slogan2_en: 'Football Without Borders', slogan2_ar: 'كرة القدم بلا حدود',
  legal_en: 'BIFA+ is an independent initiative. It does not present itself as an official BRICS government body, FIFA affiliate or sports regulator. Cooperation with the International Alliance of BRICS Strategic Projects (IABRICS) and its Sports Center is described within its documented scope, with no claim of an intergovernmental mandate.',
  legal_ar: 'بيفا بلس مبادرة مستقلة، ولا تقدّم نفسها بوصفها جهة حكومية رسمية تابعة لبريكس أو جهة تابعة للفيفا أو جهة تنظيمية رياضية. ويُوصف التعاون مع التحالف الدولي لمشاريع بريكس الاستراتيجية ومركزه الرياضي ضمن نطاقه الموثّق، دون ادعاء أي تفويض حكومي دولي.',
});

// ── §03 Homepage ──
export const HOME = {
  headline_en: 'Connecting People, Cultures and Nations Through Sport.',
  headline_ar: 'نربط الشعوب والثقافات والأمم من خلال الرياضة.',
  sub_en: 'From community football to international cultural exchange, BIFA+ aims to create opportunities for participation, friendship and sustainable cooperation across borders.',
  sub_ar: 'من كرة القدم المجتمعية إلى التبادل الثقافي الدولي، تهدف بيفا بلس إلى خلق فرص للمشاركة والصداقة والتعاون المستدام عبر الحدود.',
  buttons: [
    ['/programs', 'Explore Our Programmes', 'استكشف برامجنا'],
    ['/cooperation', 'Discover Our Cooperation', 'اكتشف تعاوننا'],
    ['/knowledge', 'View Knowledge Hub', 'مركز المعرفة'],
  ],
  featured: [
    { icon: '⚽', href: '/programs#p-football', en: 'Football Without Borders', ar: 'كرة القدم بلا حدود', d_en: 'Cross-border exchanges and friendly competition.', d_ar: 'تبادلات عابرة للحدود ومنافسات ودية.' },
    { icon: '🤝', href: '/programs#p-grassroots', en: 'Sport for Every Community', ar: 'رياضة لكل مجتمع', d_en: 'Local leagues, family festivals and accessible formats.', d_ar: 'دوريات محلية ومهرجانات عائلية وأشكال لعب ميسّرة.' },
    { icon: '🎓', href: '/programs#p-youth', en: 'Youth & Education', ar: 'الشباب والتعليم', d_en: 'Schools, universities and safe participation.', d_ar: 'المدارس والجامعات والمشاركة الآمنة.' },
    { icon: '🎭', href: '/programs#p-heritage', en: 'Culture & Sports Diplomacy', ar: 'الثقافة والدبلوماسية الرياضية', d_en: 'Heritage, arts and institutional dialogue.', d_ar: 'التراث والفنون والحوار المؤسسي.' },
    { icon: '🌍', href: '/cooperation', en: 'Global Cooperation', ar: 'التعاون الدولي', d_en: 'Our framework, partnership process and country network.', d_ar: 'إطار عملنا وآلية الشراكة وشبكة الدول.' },
    { icon: '📰', href: '/founder#milestones', en: 'News & Milestones', ar: 'الأخبار والمحطات', d_en: 'Source-attributed milestones and coverage.', d_ar: 'محطات وتغطيات منسوبة إلى مصادرها.' },
  ],
};

// ── §13–14 Source register ──
// cls: inst = institutional publisher · gov = government publication · media = third-party media · un = United Nations · repo = document repository
export const SOURCES = {
  S08: { cls: 'repo', title: 'Kazan Declaration, paras. 123–125', url: 'https://bricsthinktankscouncil.org/knowledge-base/16th-brics-summit-kazan-declaration-2024/' },
  S09: { cls: 'gov', title: 'Brazil BRICS presidency – sports MoU announcement', url: 'https://brics.br/pt-br/noticias/memorando-do-brics-une-esporte-e-politicas-publicas-para-reduzir-desigualdades-e-promover-inclusao-social' },
  S10: { cls: 'gov', title: 'Rio de Janeiro Declaration – government publication (PIB)', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2142786&lang=2&reg=48' },
  S11: { cls: 'gov', title: 'India sports ministers – government release (PIB)', url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2302494&lang=2&reg=48' },
  S12: { cls: 'gov', title: 'New Delhi Declaration, para. 130', url: 'https://www.pmindia.gov.in/en/news_updates/brics-new-delhi-declaration-building-for-resilience-innovation-cooperation-and-sustainability-september-12-2026/' },
  S13: { cls: 'media', title: 'ANI report via The Tribune', url: 'https://www.tribuneindia.com/news/sports/bifa-launches-india-chapter-to-strengthen-brics-ties-through-football/amp' },
  S14: { cls: 'un', title: 'United Nations – World Football Day', url: 'https://www.un.org/observances/football-day' },
  S15: { cls: 'un', title: 'UN resolution A/RES/78/281 – record', url: 'https://digitallibrary.un.org/record/4047224' },
  S16: { cls: 'inst', title: 'International Alliance of BRICS Strategic Projects', url: 'https://iabrics.org/' },
  S17: { cls: 'inst', title: 'Kazan BRICS Games – event organiser', url: 'https://dsspkazan.ru/en/projects/bricsgames2024/' },
  S18: { cls: 'gov', title: 'India youth and sports meeting announcement (PIB)', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301860&lang=1&reg=3' },
  S19: { cls: 'gov', title: 'BRICS previous summit declarations – Brazil presidency', url: 'https://brics.br/en/about-the-brics/brics-previous-summits' },
  S20: { cls: 'gov', title: 'Sports MoU document – linked by Brazil presidency (PDF)', url: 'https://brics.br/pt-br/noticias/memorando-do-brics-une-esporte-e-politicas-publicas-para-reduzir-desigualdades-e-promover-inclusao-social/2506_brics-memorandum-of-understanding-from-the-brics-sports-group.pdf/@@download/file' },
  S21: { cls: 'repo', title: '2026 sports ministerial joint statement – repository', url: 'https://infobrics.org/en/documents/2026/' },
  S22: { cls: 'media', title: 'Asianet Newsable – ANI report', url: 'https://newsable.asianetnews.com/amp/sports/bifa-india-launched-to-promote-peace-integration-among-brics-nations-articleshow-uv058vg' },
};
export const SOURCE_CLASSES = {
  inst: ['Institutional report', 'تقرير مؤسسي'], gov: ['Government source', 'مصدر حكومي'], media: ['Third-party media', 'وسائل إعلام خارجية'],
  un: ['United Nations', 'الأمم المتحدة'], repo: ['Document repository', 'مستودع وثائق'],
};
export const SOURCE_NOTES = [
  { en: 'S13 and S22 are syndicated copies of one ANI report and count as a single reporting chain.', ar: 'المصدران S13 وS22 نسختان منشورتان لتقرير واحد من وكالة ANI، ويُعدّان سلسلة إبلاغ واحدة.' },
  { en: 'S16 identifies the Alliance; it does not imply authority. Policy summaries are paraphrases – follow the links for the original texts.', ar: 'يعرّف المصدر S16 بالتحالف ولا يعني أي سلطة. ملخصات السياسات صياغات موجزة، ويمكن الرجوع إلى النصوص الأصلية عبر الروابط.' },
];

// ── §04–05 Policy library (government / intergovernmental references – NOT BIFA agreements) ──
export const POLICY = [
  { id: 'kazan', date: '2024-10-23', place_en: 'Kazan, Russia', place_ar: 'قازان، روسيا', title_en: 'Kazan Declaration', title_ar: 'إعلان قازان',
    summary_en: 'Paragraphs 123–125 recognise traditional sporting heritage, reject discrimination, support sports science and medicine, and promote mass-participation, youth, school, student and adaptive sport. They also highlight youth exchanges and volunteering. The declaration acknowledges the Kazan BRICS Games, which involved 27 disciplines.',
    summary_ar: 'تعترف الفقرات 123–125 بالتراث الرياضي التقليدي، وترفض التمييز، وتدعم علوم الرياضة وطبها، وتعزّز الرياضة الجماهيرية ورياضة الشباب والمدارس والطلاب والرياضة المكيّفة، كما تبرز تبادل الشباب والتطوع. ويشير الإعلان إلى ألعاب بريكس في قازان التي شملت 27 تخصصًا رياضيًا.',
    apply_en: 'School and university programmes; accessible grassroots sport; heritage demonstrations; volunteer training and cross-border knowledge exchange. These are proposed applications, not assignments made by the declaration.',
    apply_ar: 'برامج المدارس والجامعات، والرياضة المجتمعية الميسّرة، وعروض التراث، وتدريب المتطوعين وتبادل المعرفة عبر الحدود. وهذه تطبيقات مقترحة وليست مهامًّا كلّف بها الإعلان.',
    sources: ['S08', 'S17', 'S19'] },
  { id: 'mou', date: '2025-06-04', place_en: 'Brazil', place_ar: 'البرازيل', title_en: 'BRICS sports cooperation memorandum', title_ar: 'مذكرة التفاهم للتعاون الرياضي في بريكس',
    summary_en: 'The Brazilian BRICS presidency reported that sports ministers signed a memorandum linking physical culture and sport with public policy, inclusion and reduced inequality. It provides a policy reference for cooperation among participating public authorities.',
    summary_ar: 'أفادت الرئاسة البرازيلية لبريكس بأن وزراء الرياضة وقّعوا مذكرة تربط الثقافة البدنية والرياضة بالسياسات العامة والإدماج والحدّ من عدم المساواة، وهي مرجع سياساتي للتعاون بين السلطات العامة المشاركة.',
    apply_en: 'Design measurable inclusion programmes and propose institutional partnerships. BIFA+ is not a signatory to the memorandum.',
    apply_ar: 'تصميم برامج إدماج قابلة للقياس واقتراح شراكات مؤسسية. وبيفا بلس ليست طرفًا موقّعًا على المذكرة.',
    sources: ['S09', 'S20'] },
  { id: 'rio', date: '2025-07-06', end: '2025-07-07', place_en: 'Rio de Janeiro, Brazil', place_ar: 'ريو دي جانيرو، البرازيل', title_en: 'Rio de Janeiro Declaration', title_ar: 'إعلان ريو دي جانيرو',
    summary_en: 'The leaders encouraged traditional and non-Olympic sport, international sporting participation and dialogue on physical culture. The declaration welcomed the sports memorandum and noted the need for a cooperation framework to support implementation.',
    summary_ar: 'شجّع القادة الرياضات التقليدية وغير الأولمبية والمشاركة الرياضية الدولية والحوار حول الثقافة البدنية. ورحّب الإعلان بمذكرة التفاهم الرياضية وأشار إلى الحاجة إلى إطار تعاون يدعم تنفيذها.',
    apply_en: 'Propose a practical cooperation framework for cities, universities and community organisations, supported by approved bilateral agreements and event permits.',
    apply_ar: 'اقتراح إطار تعاون عملي للمدن والجامعات والمنظمات المجتمعية، تدعمه اتفاقيات ثنائية معتمدة وتصاريح للفعاليات.',
    sources: ['S10'] },
  { id: 'wfd', date: '2024-05-07', place_en: 'United Nations General Assembly', place_ar: 'الجمعية العامة للأمم المتحدة', title_en: 'World Football Day – 25 May', title_ar: 'اليوم العالمي لكرة القدم – 25 مايو', un: true,
    summary_en: 'On 7 May 2024 the UN General Assembly adopted resolution A/RES/78/281, designating 25 May as World Football Day.',
    summary_ar: 'في 7 مايو 2024 اعتمدت الجمعية العامة للأمم المتحدة القرار A/RES/78/281 الذي حدّد يوم 25 مايو يومًا عالميًا لكرة القدم.',
    apply_en: 'BIFA+ may propose independently organised annual community events aligned with this observance, subject to applicable permissions. This does not imply UN sponsorship.',
    apply_ar: 'قد تقترح بيفا بلس فعاليات مجتمعية سنوية تنظّمها بشكل مستقل تزامنًا مع هذه المناسبة، رهنًا بالتصاريح اللازمة. ولا يعني ذلك أي رعاية من الأمم المتحدة.',
    sources: ['S14', 'S15'] },
  { id: 'vizag', date: '2026-08-22', end: '2026-08-23', place_en: 'Visakhapatnam, India', place_ar: 'فيساخاباتنام، الهند', title_en: 'BRICS sports ministers’ meeting', title_ar: 'اجتماع وزراء الرياضة في بريكس',
    summary_en: 'The Government of India reported that the sports ministers adopted a joint declaration by consensus on 23 August. The ministerial agenda promoted tangible cooperation through athlete and coach exchanges, competitions and sports science. It also addressed women’s participation and para-sport.',
    summary_ar: 'أفادت حكومة الهند بأن وزراء الرياضة اعتمدوا بالإجماع إعلانًا مشتركًا في 23 أغسطس. وعزّز جدول الأعمال الوزاري التعاون الملموس عبر تبادل الرياضيين والمدربين والمسابقات وعلوم الرياضة، كما تناول مشاركة المرأة ورياضة ذوي الإعاقة.',
    table: [
      { i_en: 'Sports technology working group', i_ar: 'فريق عمل التقنية الرياضية', o_en: 'Pilot sports science, responsible AI, athlete development and digital tools with qualified research partners.', o_ar: 'تجارب في علوم الرياضة والذكاء الاصطناعي المسؤول وتطوير الرياضيين والأدوات الرقمية مع شركاء بحثيين مؤهلين.' },
      { i_en: 'Sports manufacturing conclave (Udaipur was proposed for November 2026)', i_ar: 'ملتقى الصناعات الرياضية (اقتُرحت أودايبور لشهر نوفمبر 2026)', o_en: 'Explore equipment, SMEs, quality standards, investment and supply-chain partnerships.', o_ar: 'استكشاف شراكات المعدات والمنشآت الصغيرة والمتوسطة ومعايير الجودة والاستثمار وسلاسل الإمداد.' },
      { i_en: 'Traditional and indigenous sports demonstration games (Ahmedabad was proposed for 12–13 October 2026)', i_ar: 'ألعاب استعراضية للرياضات التقليدية والأصلية (اقتُرحت أحمد آباد في 12–13 أكتوبر 2026)', o_en: 'Design respectful, non-competitive heritage exchanges.', o_ar: 'تصميم تبادلات تراثية غير تنافسية تراعي الاحترام.' },
    ],
    table_note_en: 'Initiatives as reported by India; their actual delivery requires separate confirmation. The right-hand column lists BIFA+ proposals only.',
    table_note_ar: 'المبادرات كما أعلنتها الهند، ويحتاج تنفيذها الفعلي إلى تأكيد منفصل. ويتضمن العمود الثاني مقترحات بيفا بلس فقط.',
    sources: ['S11', 'S18', 'S21'] },
  { id: 'delhi', date: '2026-09-12', place_en: 'New Delhi, India', place_ar: 'نيودلهي، الهند', title_en: 'New Delhi Declaration', title_ar: 'إعلان نيودلهي',
    summary_en: 'Paragraph 130 treats sport as a means of social development, international exchange and healthy living. It recognises the work of the Sports Working Group and implementation of the 2025 MoU, encourages sport for all, leisure and youth/student participation, and promotes knowledge sharing in sport technology and manufacturing.',
    summary_ar: 'تتناول الفقرة 130 الرياضة بوصفها وسيلة للتنمية الاجتماعية والتبادل الدولي والحياة الصحية، وتقرّ بعمل فريق عمل الرياضة وتنفيذ مذكرة التفاهم لعام 2025، وتشجّع الرياضة للجميع والترفيه ومشاركة الشباب والطلاب، وتعزّز تبادل المعرفة في التقنية والصناعات الرياضية.',
    apply_en: 'A community-to-university participation pathway, annual cultural and heritage activity, sports innovation pilots and institutional cooperation proposals.',
    apply_ar: 'مسار مشاركة يمتد من المجتمع إلى الجامعة، ونشاط ثقافي وتراثي سنوي، وتجارب للابتكار الرياضي، ومقترحات للتعاون المؤسسي.',
    sources: ['S12'] },
];
export const POLICY_WORDING = {
  en: 'BIFA+ programmes are informed by, consistent with and seek to contribute to these policy priorities. BIFA+ has not been appointed by BRICS, is not an official implementing body and holds no ministerial mandate.',
  ar: 'تستنير برامج بيفا بلس بهذه الأولويات السياساتية وتتسق معها وتسعى إلى الإسهام فيها. ولم تُعيَّن بيفا بلس من قبل بريكس، وليست جهة تنفيذ رسمية، ولا تحمل أي تفويض وزاري.',
};

// ── §06–07 BIFA news & milestones (attributed; event date kept separate from coverage date) ──
export const MILESTONES = [
  { id: 'N01', cc: 'CN', status: 'documented', event_date: '2025-04-30', place_en: 'Chongqing, China', place_ar: 'تشونغتشينغ، الصين', cat_en: 'International cooperation', cat_ar: 'التعاون الدولي',
    title_en: 'BIFA appoints China representative', title_ar: 'بيفا تعيّن ممثلتها في الصين',
    body_en: 'The BIFA founder signed an authorisation appointing Wang Min as BIFA’s representative in China. The ceremony was held at Chongqing Foreign Economic and Trade (Group) Co., Ltd., with international guests attending online. The initiative was presented as an opportunity to expand football exchanges, develop industry connections and encourage cultural dialogue.',
    body_ar: 'وقّع مؤسس بيفا تفويضًا بتعيين وانغ مين ممثلةً لبيفا في الصين. وأُقيم الحفل في مجموعة تشونغتشينغ للتجارة والاقتصاد الخارجي بحضور ضيوف دوليين عبر الإنترنت، وقُدّمت المبادرة بوصفها فرصة لتوسيع التبادل الكروي وتطوير الروابط الصناعية وتشجيع الحوار الثقافي.',
    sources: [] },
  { id: 'N02', cc: 'RU', status: 'documented', event_date: '', place_en: 'Directory listing', place_ar: 'إدراج في دليل', cat_en: 'Institutional relations', cat_ar: 'العلاقات المؤسسية',
    title_en: 'Founder listed by the IABRICS Sports Center', title_ar: 'إدراج المؤسس في دليل المركز الرياضي للتحالف',
    body_en: 'The Sports Center’s ambassadors and honorary members directory identifies the BIFA founder as vice president of the Sports Center of the International Alliance of BRICS Strategic Projects in the UAE and an official representative. The listing is attributed to the Sports Center, not to BRICS governments, and does not state an appointment date.',
    body_ar: 'يُدرج دليل السفراء والأعضاء الفخريين في المركز الرياضي مؤسس بيفا نائبًا لرئيس المركز الرياضي للتحالف الدولي لمشاريع بريكس الاستراتيجية في الإمارات وممثلًا رسميًا له. ويُنسب هذا الإدراج إلى المركز الرياضي لا إلى حكومات بريكس، ولا يذكر تاريخ التعيين.',
    sources: [] },
  { id: 'N03', cc: 'IN', status: 'documented', event_date: '2026-08-21', event_end: '2026-08-23', place_en: 'Visakhapatnam, Andhra Pradesh, India', place_ar: 'فيساخاباتنام، أندرا براديش، الهند', cat_en: 'Sports cooperation', cat_ar: 'التعاون الرياضي',
    title_en: 'Participation in the India sports and youth meetings', title_ar: 'المشاركة في اجتماعات الرياضة والشباب في الهند',
    body_en: 'The BIFA founder took part in the India meetings (21–23 August; the official ministerial meetings took place on 22–23 August). The Government of India release independently confirms the ministerial declaration and outcomes; it does not establish official delegate status for BIFA. The milestone connects BIFA’s institutional dialogue with broader sports cooperation priorities.',
    body_ar: 'شارك مؤسس بيفا في اجتماعات الهند (21–23 أغسطس، فيما عُقدت الاجتماعات الوزارية الرسمية يومي 22 و23 أغسطس). ويؤكد بيان حكومة الهند بشكل مستقل الإعلان الوزاري ونتائجه، لكنه لا يثبت صفة مندوب رسمي لبيفا. وتربط هذه المحطة الحوار المؤسسي لبيفا بأولويات التعاون الرياضي الأوسع.',
    sources: ['S11', 'S18'] },
  { id: 'N04', cc: 'IN', status: 'documented', event_date: '2026-09', coverage_date: '2026-09-13', place_en: 'New Delhi, India', place_ar: 'نيودلهي، الهند', cat_en: 'Expansion', cat_ar: 'التوسع',
    title_en: 'BIFA India launch announced in New Delhi', title_ar: 'الإعلان عن إطلاق بيفا الهند في نيودلهي',
    body_en: 'ANI coverage carried by The Tribune reported that BIFA announced its India chapter at an event on the sidelines of the 18th BRICS Summit. The launch was presented as an initiative to build connections and promote peace and integration through football.',
    body_ar: 'أفادت تغطية وكالة ANI التي نشرتها صحيفة ذا تريبيون بأن بيفا أعلنت فرعها في الهند خلال فعالية على هامش قمة بريكس الثامنة عشرة، وقُدّم الإطلاق بوصفه مبادرة لبناء الروابط وتعزيز السلام والتكامل عبر كرة القدم.',
    note_en: 'S13 and S22 carry the same ANI report – one reporting chain.', note_ar: 'المصدران S13 وS22 ينقلان تقرير ANI نفسه، أي سلسلة إبلاغ واحدة.',
    sources: ['S13', 'S22'] },
];

// External sector news – NOT BIFA activities
export const SECTOR_NEWS = [
  { title_en: 'Cooperation across sporting disciplines', title_ar: 'تعاون في مختلف التخصصات الرياضية',
    body_en: 'BRICS sport has seen cooperation in martial arts and other disciplines, alongside proposals for international competitions in 2027.',
    body_ar: 'شهدت الرياضة في بريكس تعاونًا في الفنون القتالية وتخصصات أخرى، إلى جانب مقترحات لمسابقات دولية في عام 2027.', sources: [] },
  { title_en: 'IFL BRICS – reference model', title_ar: 'دوري IFL BRICS – نموذج مرجعي',
    body_en: 'The BRICS futsal league model uses local qualifiers and a proposed international final in Moscow in 2026.',
    body_ar: 'يعتمد نموذج دوري بريكس لكرة الصالات على تصفيات محلية ونهائيًا دوليًا مقترحًا في موسكو عام 2026.', sources: [] },
  { title_en: 'COPA JUNIOR – reference model', title_ar: 'كوبا جونيور – نموذج مرجعي',
    body_en: 'A family football festival drew 207 teams in 2025, with a June 2026 edition announced in Krasnoyarsk.',
    body_ar: 'شارك 207 فرق في مهرجان عائلي لكرة القدم عام 2025، مع الإعلان عن نسخة في يونيو 2026 في كراسنويارسك.', sources: [] },
];

// ── Founder (§06 proposed bio; spelling variants kept searchable) ──
export const FOUNDER = {
  bio_en: 'The Founder & President of BIFA+ focuses on developing international cooperation through football, sport, cultural exchange and community participation. His institution-building activity includes international representation and developing relationships with sports, education and civil-society organisations.',
  bio_ar: 'يركّز مؤسس بيفا بلس ورئيسها على تطوير التعاون الدولي من خلال كرة القدم والرياضة والتبادل الثقافي والمشاركة المجتمعية، ويشمل نشاطه في بناء المؤسسات التمثيل الدولي وتطوير العلاقات مع المنظمات الرياضية والتعليمية ومنظمات المجتمع المدني.',
  variants: ['Salem Humaid Almzaini', 'Salim Humaid Almzaini', 'Salim Humaid Saif Humaid Almazaini'],
  roles: [
    { en: 'Founder & President, BIFA and BIFA+', ar: 'المؤسس والرئيس، بيفا وبيفا بلس', src: null },
    { en: 'Vice President of the IABRICS Sports Center in the UAE and official representative – as listed by the Sports Center (no appointment date stated)', ar: 'نائب رئيس المركز الرياضي للتحالف في الإمارات وممثل رسمي – وفق دليل المركز الرياضي (دون ذكر تاريخ التعيين)', src: null },
    { en: 'Executive Vice President – as listed on the IABRICS leadership page', ar: 'نائب الرئيس التنفيذي – وفق صفحة قيادة التحالف', src: 'S16' },
  ],
};

// ── §09 Programme portfolio (all proposed until funding, permissions and delivery are confirmed) ──
export const PORTFOLIO = [
  { code: 'football', icon: '⚽', en: 'BIFA Football', ar: 'بيفا لكرة القدم', d_en: 'Cross-border football exchanges and friendly competitions.', d_ar: 'تبادلات كروية عابرة للحدود ومنافسات ودية.' },
  { code: 'futsal', icon: '🏖️', en: 'BIFA Futsal & Beach Soccer', ar: 'بيفا لكرة الصالات والشاطئية', d_en: 'Accessible small-sided and beach formats; approved pilot events.', d_ar: 'أشكال لعب ميسّرة بفرق صغيرة وعلى الشاطئ، وفعاليات تجريبية معتمدة.' },
  { code: 'grassroots', icon: '🏘️', en: 'BIFA+ Grassroots & Community', ar: 'بيفا بلس للقاعدة الشعبية والمجتمع', d_en: 'Local football participation, community leagues and family festivals.', d_ar: 'المشاركة المحلية في كرة القدم والدوريات المجتمعية والمهرجانات العائلية.' },
  { code: 'youth', icon: '🎒', en: 'BIFA+ Youth & Schools', ar: 'بيفا بلس للشباب والمدارس', d_en: 'Age-appropriate sport, skills, safe participation and exchange.', d_ar: 'رياضة ومهارات تناسب الأعمار، ومشاركة آمنة وتبادل.' },
  { code: 'university', icon: '🎓', en: 'BIFA+ University Sports', ar: 'بيفا بلس للرياضة الجامعية', d_en: 'Student tournaments, campus networks and education exchanges.', d_ar: 'بطولات طلابية وشبكات جامعية وتبادلات تعليمية.' },
  { code: 'women', icon: '♀', en: 'BIFA+ Women & Inclusion', ar: 'بيفا بلس للمرأة والإدماج', d_en: 'Participation pathways for women and girls and accessible sport.', d_ar: 'مسارات مشاركة للنساء والفتيات ورياضة ميسّرة للجميع.' },
  { code: 'legends', icon: '🌟', en: 'BIFA+ Legends', ar: 'بيفا بلس للأساطير', d_en: 'Mentorship, intergenerational sport and community outreach.', d_ar: 'الإرشاد والرياضة بين الأجيال والتواصل المجتمعي.' },
  { code: 'heritage', icon: '🎭', en: 'BIFA+ Heritage & Culture', ar: 'بيفا بلس للتراث والثقافة', d_en: 'Cultural showcases, arts, traditional sports and heritage exchange.', d_ar: 'عروض ثقافية وفنون ورياضات تقليدية وتبادل تراثي.' },
  { code: 'diplomacy', icon: '🤝', en: 'BIFA+ Sports Diplomacy', ar: 'بيفا بلس للدبلوماسية الرياضية', d_en: 'Institutional dialogue, forums and cross-cultural cooperation.', d_ar: 'حوار مؤسسي ومنتديات وتعاون بين الثقافات.' },
  { code: 'volunteers', icon: '🙋', en: 'BIFA+ Volunteers', ar: 'بيفا بلس للمتطوعين', d_en: 'Training, event support and youth community service.', d_ar: 'التدريب ودعم الفعاليات وخدمة المجتمع للشباب.' },
  { code: 'innovation', icon: '🔬', en: 'BIFA+ Innovation', ar: 'بيفا بلس للابتكار', d_en: 'Sports science, data, responsible AI and technology pilots.', d_ar: 'علوم الرياضة والبيانات والذكاء الاصطناعي المسؤول وتجارب تقنية.' },
  { code: 'business', icon: '💼', en: 'BIFA+ Sports Business', ar: 'بيفا بلس لأعمال الرياضة', d_en: 'Industry dialogue, partnerships, sponsorship and trade opportunities.', d_ar: 'حوار القطاع والشراكات والرعاية والفرص التجارية.' },
  { code: 'esports', icon: '🎮', en: 'BIFA+ Esports', ar: 'بيفا بلس للرياضات الإلكترونية', d_en: 'Responsible digital football activity and youth engagement.', d_ar: 'نشاط مسؤول في كرة القدم الرقمية وإشراك الشباب.' },
  { code: 'cities', icon: '🏙️', en: 'BIFA+ Cities & Festivals', ar: 'بيفا بلس للمدن والمهرجانات', d_en: 'City-based cooperation and international cultural-sporting events.', d_ar: 'تعاون على مستوى المدن وفعاليات ثقافية رياضية دولية.' },
].map((p) => ({ ...p, status: 'proposed' }));
export const PORTFOLIO_NOTE = {
  en: 'All programmes are proposed until funding, permissions and delivery responsibility are confirmed. Before a programme opens, its page will show the target audience, delivery model, eligibility, partner status, safeguards, planned location, measurable objectives and current status.',
  ar: 'جميع البرامج مقترحة إلى حين تأكيد التمويل والتصاريح ومسؤولية التنفيذ. وقبل إطلاق أي برنامج ستعرض صفحته الفئة المستهدفة ونموذج التنفيذ وشروط الأهلية ووضع الشركاء وإجراءات الحماية والموقع المخطط والأهداف القابلة للقياس والحالة الراهنة.',
};

// ── §08 & §10 Cooperation: framework, partnership process, country network, roadmap, impact ──
export const COOPERATION = {
  intro_en: 'BIFA+ builds cooperation step by step – with cities, universities, sports organisations, community groups and private-sector partners. The IABRICS Sports Center describes its own purpose as diplomacy through sporting events, cultural exchange, heritage disciplines and wider access to sport; BIFA+ works with it within the documented scope of that relationship.',
  intro_ar: 'تبني بيفا بلس التعاون خطوة بخطوة مع المدن والجامعات والمنظمات الرياضية والمجموعات المجتمعية وشركاء القطاع الخاص. ويصف المركز الرياضي للتحالف الدولي لمشاريع بريكس الاستراتيجية هدفه بالدبلوماسية عبر الفعاليات الرياضية والتبادل الثقافي والرياضات التراثية وتوسيع إتاحة الرياضة، وتعمل بيفا بلس معه ضمن النطاق الموثّق لهذه العلاقة.',
  intro_sources: ['S16'],
  process: [
    { en: 'Enquiry', ar: 'الاستفسار', d_en: 'Tell us who you are and what you would like to build together.', d_ar: 'عرّفنا بجهتك وبما تودّ بناءه معنا.' },
    { en: 'Due diligence', ar: 'التحقق', d_en: 'We verify the legal entity and the people authorised to sign.', d_ar: 'نتحقق من الكيان القانوني ومن المخوّلين بالتوقيع.' },
    { en: 'Scope', ar: 'النطاق', d_en: 'We agree the scope, responsibilities, validity dates and safeguards.', d_ar: 'نتفق على النطاق والمسؤوليات ومدة السريان وإجراءات الحماية.' },
    { en: 'Agreement', ar: 'الاتفاق', d_en: 'The cooperation is signed or otherwise documented with consent.', d_ar: 'يُوقَّع التعاون أو يُوثَّق بموافقة الطرفين.' },
    { en: 'Publication', ar: 'النشر', d_en: 'Only then do we publish the partner, with logo permission and approved wording.', d_ar: 'عندها فقط ننشر اسم الشريك، بإذن استخدام الشعار وبصياغة معتمدة.' },
  ],
  countries: [
    { cc: 'AE', status: 'documented', en: 'Origin and proposed operating base. A Sharjah community pilot and a Dubai international event are proposed until permits and dates are confirmed.', ar: 'بلد المنشأ ومقر التشغيل المقترح. والبرنامج التجريبي المجتمعي في الشارقة والفعالية الدولية في دبي مقترحان إلى حين تأكيد التصاريح والمواعيد.' },
    { cc: 'CN', status: 'documented', en: 'Representation reported in April 2025 (Chongqing). Current projects will be listed once approved.', ar: 'أُعلن عن التمثيل في أبريل 2025 (تشونغتشينغ)، وستُدرج المشاريع الحالية فور اعتمادها.', sources: [] },
    { cc: 'IN', status: 'documented', en: 'Participation in the August 2026 meetings and the September 2026 India chapter announcement. Registration, team and programme status to be confirmed.', ar: 'مشاركة في اجتماعات أغسطس 2026 والإعلان عن فرع الهند في سبتمبر 2026، مع تأكيد التسجيل والفريق ووضع البرامج لاحقًا.', sources: ['S13'] },
    { cc: 'RU', status: 'documented', en: 'Relationship with the IABRICS Sports Center. December 2026 visits and signings are plans, not completed activities.', ar: 'علاقة مع المركز الرياضي للتحالف. وزيارات ديسمبر 2026 وتوقيعاته خطط وليست أنشطة منجزة.', sources: [] },
    { cc: 'BR', status: 'documented', en: 'Rio de Janeiro cooperation; original documents and local partner statements being compiled for publication.', ar: 'تعاون مع ريو دي جانيرو، ويجري تجميع الوثائق الأصلية وبيانات الشركاء المحليين لنشرها.' },
    { cc: 'ZA', status: 'documented', en: '2025 event records, participant data and partner confirmations being compiled for publication.', ar: 'يجري تجميع سجلات فعاليات 2025 وبيانات المشاركين وتأكيدات الشركاء لنشرها.' },
    { cc: null, status: 'intended', en: 'Mongolia, Indonesia and additional markets: listed only with verified representatives, or clearly labelled as exploratory.', ar: 'منغوليا وإندونيسيا وأسواق أخرى: تُدرج فقط مع ممثلين موثّقين، أو مع توضيح أنها استكشافية.' },
  ],
  stages: [
    { en: 'Establish', ar: 'التأسيس', d_en: 'Publish the source library, founder evidence, programme definitions, legal disclosures and partnership enquiry. Prepare a locally licensed pilot.', d_ar: 'نشر مكتبة المصادر وإثباتات المؤسس وتعريفات البرامج والإفصاحات القانونية ونموذج طلب الشراكة، والتحضير لبرنامج تجريبي مرخّص محليًا.' },
    { en: 'Activate', ar: 'التفعيل', d_en: 'Test community and university formats; collect participation and inclusion data; document approved international exchanges.', d_ar: 'اختبار أشكال اللعب المجتمعية والجامعية، وجمع بيانات المشاركة والإدماج، وتوثيق التبادلات الدولية المعتمدة.' },
    { en: 'Scale', ar: 'التوسع', d_en: 'Replicate proven programmes in cooperating cities and countries using approved partner agreements, safeguarding standards and consistent measurement.', d_ar: 'تكرار البرامج المثبتة في المدن والدول المتعاونة وفق اتفاقيات شراكة معتمدة ومعايير حماية وقياس موحّد.' },
  ],
  impact: [
    ['Unique participants', 'المشاركون الفريدون'], ['Returning participants', 'المشاركون العائدون'], ['Youth participation', 'مشاركة الشباب'], ['Women’s participation', 'مشاركة المرأة'],
    ['Accessibility provision', 'توفير الإتاحة'], ['Schools & universities', 'المدارس والجامعات'], ['Confirmed countries & cities', 'الدول والمدن المؤكدة'], ['Executed agreements', 'الاتفاقيات المنفّذة'],
    ['Volunteer hours', 'ساعات التطوع'], ['Events completed', 'الفعاليات المنجزة'], ['Incident reporting', 'الإبلاغ عن الحوادث'], ['Partner satisfaction', 'رضا الشركاء'],
  ],
  impact_note_en: 'We publish results only once they are validated, together with the period and methodology. Until then these measures show no figures.',
  impact_note_ar: 'لا ننشر النتائج إلا بعد التحقق منها، مع ذكر الفترة والمنهجية. وحتى ذلك الحين لا تعرض هذه المؤشرات أي أرقام.',
};

// ── Contact ──
Object.assign(CONTACT, {
  enquiries: [
    { key: 'general', en: 'General enquiries', ar: 'الاستفسارات العامة', subject: 'General enquiry', d_en: 'Questions about BIFA+ and our programmes.', d_ar: 'أسئلة حول بيفا بلس وبرامجنا.' },
    { key: 'media', en: 'Media enquiries', ar: 'الاستفسارات الإعلامية', subject: 'Media enquiry', d_en: 'Interviews, accreditation, photos and statements.', d_ar: 'المقابلات والاعتماد الإعلامي والصور والبيانات.' },
    { key: 'partnership', en: 'Partnership enquiries', ar: 'استفسارات الشراكة', subject: 'Partnership enquiry', d_en: 'Cities, universities, clubs and companies who want to cooperate.', d_ar: 'المدن والجامعات والأندية والشركات الراغبة في التعاون.' },
  ],
});

// ── Country zones: new items from the master (§07, §10) ──
ENGAGEMENT.IN.items.unshift({ date: '2026-08-21', status: 'documented', en: 'Visakhapatnam – the founder took part in the India sports and youth meetings (official ministerial meetings: 22–23 August). This does not establish official delegate status.', ar: 'فيساخاباتنام – شارك المؤسس في اجتماعات الرياضة والشباب في الهند (الاجتماعات الوزارية الرسمية: 22–23 أغسطس). ولا يثبت ذلك صفة مندوب رسمي.' });
ENGAGEMENT.RU.items.push({ date: '2026-12', status: 'development', en: 'Planned December 2026 visits and signings – plans, not completed activities.', ar: 'زيارات وتوقيعات مخطط لها في ديسمبر 2026 – خطط وليست أنشطة منجزة.' });

// ── V3 master (14 Dec 2026): additional sources, clause maps, heritage, global need, identity ──
Object.assign(SOURCES, {
  S24: { cls: 'gov', title: 'Kazan Declaration – Brazilian presidency PDF, paras. 121–125, 128', url: 'https://brics.br/pt-br/documentos/acervo-de-presidencias-anteriores/leaders-declarations/2024-xvi-brics-summit-kazan-declaration.pdf/@@download/file' },
  S25: { cls: 'gov', title: 'Rio Declaration – Brazilian presidency PDF, paras. 112–115', url: 'https://brics.br/en/documents/presidency-documents/250705-brics-leaders-declaration-en.pdf/@@download/file' },
  S26: { cls: 'repo', title: 'Sports Ministers Joint Statement, 23 August 2026, I–XV (repository copy)', url: 'https://infobrics.org/files/country/russia/documents/2026/sport/2026_08_23_Joint_Statement_by_BRICS_Sports_Ministers.pdf' },
  S27: { cls: 'gov', title: 'Ahmedabad Traditional and Indigenous Demonstration Games – PIB, 12 October 2026', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2322256&lang=1&reg=3' },
  S28: { cls: 'un', title: 'WHO physical activity fact sheet, 4 November 2026', url: 'https://www.who.int/en/news-room/fact-sheets/detail/physical-activity' },
  S29: { cls: 'un', title: 'UNESCO Kazan Action Plan, 2017 (distinct from BRICS 2024)', url: 'https://www.unesco.org/en/kazan-action-plan' },
  S30: { cls: 'repo', title: 'Sport and development model indicators', url: 'https://www.sportanddev.org/sport-and-development/sustainable-development-goals/model-indicators' },
  S33: { cls: 'gov', title: 'Brazil presidency English announcement, 5 June 2025', url: 'https://brics.br/en/news/brics-signs-landmark-sports-agreement-to-tackle-inequality-and-advance-social-inclusion' },
  S34: { cls: 'un', title: 'WHO adult inactivity study release, 26 June 2024', url: 'https://www.who.int/news/item/26-06-2024-nearly-1.8-billion-adults-at-risk-of-disease-from-not-doing-enough-physical-activity/' },
  S35: { cls: 'media', title: 'ANI India chapter report, 13 September 2026', url: 'https://www.indiagazette.com/news/279304588/bifa-launches-india-chapter-to-strengthen-brics-ties-through-football' },
  S36: { cls: 'inst', title: 'International Alliance of BRICS Strategic Projects – official About page', url: 'https://iabrics.org/en/about' },
});
SOURCE_NOTES.push(
  { en: 'S36 is the Alliance\'s own description of itself as an autonomous non-commercial organization; independent registry verification is outstanding.', ar: 'المصدر S36 هو وصف التحالف لنفسه بأنه منظمة مستقلة غير تجارية، ولم يُستكمل بعد التحقق المستقل من السجل الرسمي.' },
  { en: 'S28 and S34 are global figures – not BRICS-only estimates and not BIFA participant data.', ar: 'المصدران S28 وS34 يقدّمان أرقامًا عالمية، وليست تقديرات خاصة ببريكس ولا بيانات عن المشاركين في بيفا.' },
);
{
  const P = (id) => POLICY.find((p) => p.id === id);
  P('kazan')?.sources.push('S24');
  P('rio')?.sources.push('S25');
  const mou = P('mou');
  mou.sources.push('S33');
  mou.clauses_head = ['Clause / theme', 'البند / الموضوع', 'BIFA+ action – proposed, not delegated', 'إجراء بيفا بلس – مقترح وليس تفويضًا'];
  mou.clauses = [
    ['1–2 · Cooperation', '1–2 · التعاون', 'Community inclusion, bilateral sporting exchanges and shared project proposals.', 'الإدماج المجتمعي والتبادلات الرياضية الثنائية ومقترحات المشاريع المشتركة.'],
    ['2(a), (f), (g)', '2(أ)، (و)، (ز)', 'Inclusive sport, recreation and traditional disciplines – develop accessible local formats.', 'الرياضة الدامجة والأنشطة الترفيهية والرياضات التقليدية – تطوير صيغ محلية ميسّرة.'],
    ['2(b)–(e)', '2(ب)–(هـ)', 'Joint events and training with licensed organisers. Hosting official BRICS Games is a separate consensus process.', 'فعاليات وتدريب مشترك مع منظمين مرخّصين. واستضافة ألعاب بريكس الرسمية عملية توافقية منفصلة.'],
    ['2(h)–(l)', '2(ح)–(ل)', 'Workshops, research, anti-doping education, venue operations and exchange of expertise.', 'ورش العمل والبحث والتوعية بمكافحة المنشطات وتشغيل المنشآت وتبادل الخبرات.'],
    ['2(m), 3', '2(م)، 3', 'New activities need agreement; project-level funding and compliance come first.', 'تتطلب الأنشطة الجديدة اتفاقًا، مع تأمين التمويل والامتثال على مستوى كل مشروع أولًا.'],
    ['6 · Term', '6 · المدة', 'Five-year term with renewal provisions; non-treaty nature. BIFA+ is not listed among the parties.', 'مدة خمس سنوات قابلة للتجديد، وطبيعتها ليست معاهدة. ولا تَرِد بيفا بلس ضمن الأطراف.'],
  ];
  mou.clauses_note_en = 'The public text names the UAE Ministry of Sports among the participating authorities. The memorandum gives BIFA+ no authority, trademark rights or funding, and does not permit it to organise official BRICS Games. Text reviewed; the executed original has not been authenticated.';
  mou.clauses_note_ar = 'يذكر النص المنشور وزارة الرياضة الإماراتية ضمن الجهات المشاركة. ولا تمنح المذكرة بيفا بلس أي سلطة أو حقوق علامة تجارية أو تمويل، ولا تخوّلها تنظيم ألعاب بريكس الرسمية. رُوجع النص، ولم يُوثَّق الأصل الموقّع.';
  const vz = P('vizag');
  vz.sources.push('S26');
  const ahm = vz.table.find((r) => /Ahmedabad/.test(r.i_en));
  if (ahm) { ahm.i_en = 'Traditional and indigenous sports demonstration games – held in Ahmedabad on 12 October 2026 (one day)'; ahm.i_ar = 'ألعاب استعراضية للرياضات التقليدية والأصلية – أُقيمت في أحمد آباد يوم 12 أكتوبر 2026 (يوم واحد)'; }
  const udp = vz.table.find((r) => /Udaipur/.test(r.i_en));
  if (udp) { udp.i_en += ' – completion not yet established'; udp.i_ar += ' – لم يُتحقق بعد من انعقاده'; }
  vz.clauses_head = ['Clauses of the joint statement', 'بنود البيان المشترك', 'What it means for BIFA+ (proposal)', 'ما يعنيه لبيفا بلس (مقترح)'];
  vz.clauses = [
    ['I–II', 'I–II', 'Continued cooperation; grassroots and youth pathways, governance and accessibility → community programme pages.', 'استمرار التعاون؛ مسارات القاعدة والشباب والحوكمة وإتاحة الوصول ← صفحات البرامج المجتمعية.'],
    ['III–VI', 'III–VI', 'Women, girls, disability inclusion and professional exchanges → accessibility and coach-training modules.', 'المرأة والفتيات ودمج ذوي الإعاقة والتبادل المهني ← وحدات لإتاحة الوصول وتدريب المدربين.'],
    ['VII–VIII', 'VII–VIII', 'Heritage demonstration and documentation → an independent, consent-led traditional sports library.', 'عرض التراث وتوثيقه ← مكتبة مستقلة للرياضات التقليدية قائمة على الموافقة.'],
    ['IX', 'IX', 'Technology working group agreed, terms still need consensus → research-partner enquiries; no claim of membership.', 'الاتفاق على فريق عمل للتقنية مع بقاء شروطه رهن التوافق ← استقبال طلبات الشراكة البحثية دون ادعاء العضوية.'],
    ['X', 'X', 'Manufacturing conclave proposal → supplier, university and SME engagement.', 'مقترح ملتقى الصناعات ← التواصل مع المورّدين والجامعات والشركات الصغيرة والمتوسطة.'],
    ['XI–XII', 'XI–XII', 'Events, legacy, tourism and responsible technology → event safety and privacy gates.', 'الفعاليات والإرث والسياحة والتقنية المسؤولة ← ضوابط للسلامة والخصوصية في الفعاليات.'],
    ['XIII', 'XIII', 'The Cooperation Framework is still in consultation → tracked, not treated as a final mandate.', 'إطار التعاون لا يزال قيد التشاور ← تتم متابعته دون اعتباره تفويضًا نهائيًا.'],
    ['XIV–XV', 'XIV–XV', 'Integrity education and future cooperation, including China\'s 2027 chairship → a research and education workstream.', 'التوعية بالنزاهة والتعاون المستقبلي بما في ذلك رئاسة الصين لعام 2027 ← مسار للبحث والتعليم.'],
  ];
  vz.clauses_note_en = 'Fifteen clauses; adoption confirmed by the Government of India. Read with the New Delhi Declaration, which calls for further consultation on the framework.';
  vz.clauses_note_ar = 'خمسة عشر بندًا، وأكدت حكومة الهند اعتمادها. ويُقرأ مع إعلان نيودلهي الذي يدعو إلى مزيد من التشاور بشأن الإطار.';

  POLICY.push({ id: 'ahmedabad', date: '2026-10-12', place_en: 'Veer Savarkar Sports Complex, Ahmedabad, India', place_ar: 'مجمع فير سافاركار الرياضي، أحمد آباد، الهند',
    title_en: 'BRICS Traditional and Indigenous Demonstration Games', title_ar: 'ألعاب بريكس الاستعراضية للرياضات التقليدية والأصلية',
    summary_en: 'India\'s Ministry of Youth Affairs and Sports reported a one-day event on 12 October 2026 at which delegations from ten nations demonstrated their sporting heritage – including the UAE\'s Al Tabbah. The minister proposed a BRICS repository of traditional sports, expert exchanges and recurring demonstrations.',
    summary_ar: 'أفادت وزارة الشباب والرياضة الهندية بإقامة فعالية ليوم واحد في 12 أكتوبر 2026 استعرضت فيها وفود عشر دول تراثها الرياضي، ومنها لعبة "الطبّة" الإماراتية. واقترح الوزير إنشاء مستودع لرياضات بريكس التقليدية وتبادل الخبراء وتنظيم عروض دورية.',
    showcase: [
      ['AE', 'Al Tabbah', 'الطبّة'], ['BY', 'Gorodki', 'غورودكي'], ['BO', 'Lucha de Cholitas, Tinku, Rayuela', 'لوتشا دي تشوليتاس وتينكو ورايويلا'],
      ['BR', 'Capoeira, log race, blowpipe, para-jiu-jitsu', 'الكابويرا وسباق الجذوع وأنبوب النفخ والجوجيتسو البارالمبي'], ['CN', 'Wushu, lion dance, Health Qigong', 'الووشو ورقصة الأسد والتشي غونغ الصحي'],
      ['IN', 'Mallakhamb, Yogasana, Kalaripayattu', 'مالاخامب واليوغاسانا وكالاريبايتو'], ['IR', 'Zoorkhaneh, Haft Sang, Ghanieh', 'زورخانه وهفت سنغ وغانيه'],
      ['KZ', 'Asyk Atu, Togyzkumalak, Qazaq Kuresi', 'أسيك أتو وتوغيزكومالاك وقازاق كوريسي'], ['RU', 'Gorodki, Sambo', 'غورودكي والسامبو'], ['ZA', 'Kgati, Iintonga', 'كغاتي وإينتونغا'],
    ],
    apply_en: 'An independent heritage-sports catalogue and cultural exchange programme bringing together community practitioners, universities and cultural institutions – with community consent, approved captions and supervised, non-competitive formats. This is a BIFA+ proposal; BIFA did not take part in the Ahmedabad event.',
    apply_ar: 'كتالوج مستقل للرياضات التراثية وبرنامج للتبادل الثقافي يجمع ممارسي المجتمع والجامعات والمؤسسات الثقافية، بموافقة المجتمعات وتعليقات معتمدة وصيغ استعراضية غير تنافسية تحت الإشراف. وهذا مقترح من بيفا بلس، ولم تشارك بيفا في فعالية أحمد آباد.',
    sources: ['S27'] });
}

export const GLOBAL_NEED = {
  bars: [['Adults', 'البالغون', 31], ['Adolescents', 'المراهقون', 86]],
  headline_en: 'Nearly one in three adults worldwide – about 1.8 billion people – and 86% of adolescents do not meet recommended physical-activity levels.',
  headline_ar: 'لا يبلغ نحو ثلث البالغين في العالم – قرابة 1.8 مليار شخص – و86% من المراهقين المستويات الموصى بها من النشاط البدني.',
  body_en: 'That is why BIFA+ puts repeat participation ahead of one-off attendance, offers age-appropriate access and options for women and girls, and designs programmes around UNESCO\'s Kazan Action Plan and sport-for-development indicators. We will not claim health or peace outcomes without proper evaluation.',
  body_ar: 'لذلك تقدّم بيفا بلس المشاركة المتكررة على الحضور لمرة واحدة، وتوفّر وصولًا مناسبًا لكل فئة عمرية وخيارات للنساء والفتيات، وتصمّم برامجها وفق خطة عمل قازان لليونسكو ومؤشرات الرياضة من أجل التنمية. ولن ندّعي نتائج صحية أو مجتمعية دون تقييم مناسب.',
  note_en: 'Global WHO figures (adults: 2022 data) – not BRICS-only estimates and not BIFA results.', note_ar: 'أرقام عالمية لمنظمة الصحة العالمية (البالغون: بيانات 2022)، وليست تقديرات خاصة ببريكس ولا نتائج لبيفا.',
  sources: ['S28', 'S34', 'S29', 'S30'],
};

export const IDENTITY = {
  statement_en: 'BIFA+ is an independent international sports and cultural platform originating in the United Arab Emirates. Rooted in football, it promotes community sport, youth and university engagement, cultural exchange and sports diplomacy. BIFA+ pursues institutional cooperation with the International Alliance of BRICS Strategic Projects, an autonomous non-commercial organization, and its Sports Center, while maintaining its independent governance, brand management and operational identity. Activities are delivered through appropriately authorized entities and partners in accordance with applicable laws and documented agreements.',
  statement_ar: 'بيفا+ منصة دولية مستقلة للرياضة والثقافة تنطلق من دولة الإمارات العربية المتحدة، وتتخذ من كرة القدم أساسًا لتعزيز الرياضة المجتمعية والشبابية والجامعية والتبادل الثقافي والدبلوماسية الرياضية. وتسعى إلى التعاون المؤسسي مع التحالف الدولي للمشاريع الاستراتيجية لدول بريكس، الذي يعرّف نفسه بأنه منظمة مستقلة غير تجارية، ومركزه الرياضي، مع احتفاظ بيفا+ باستقلالها الإداري والتشغيلي وهويتها وحقوقها وفق الوثائق القانونية المعتمدة. وتنفذ الأنشطة عبر الجهات المخولة والشركاء وفق التشريعات والاتفاقيات ذات الصلة.',
  layers: [
    { en: 'BRICS intergovernmental policy references', ar: 'المرجعيات السياساتية الحكومية لبريكس', d_en: 'Strategic alignment only – no delegation of authority', d_ar: 'مواءمة استراتيجية فقط – دون أي تفويض للسلطة' },
    { en: 'International Alliance of BRICS Strategic Projects + Sports Center', ar: 'التحالف الدولي لمشاريع بريكس الاستراتيجية ومركزه الرياضي', d_en: 'Non-commercial institutional cooperation – written scope required', d_ar: 'تعاون مؤسسي غير تجاري – يتطلب نطاقًا مكتوبًا', dark: true },
    { en: 'BIFA / BIFA+ – independent platform', ar: 'بيفا / بيفا بلس – منصة مستقلة', d_en: 'Founder-led governance · own brand rights · independent operations', d_ar: 'حوكمة بقيادة المؤسس · حقوق علامة خاصة · تشغيل مستقل', dark: true },
  ],
  delivery: [['UAE operator', 'المشغّل في الإمارات', 'Licensed delivery', 'تنفيذ مرخّص'], ['Non-profit partners', 'شركاء غير ربحيين', 'Approved public-benefit projects', 'مشاريع نفع عام معتمدة'], ['Country partners', 'شركاء الدول', 'Local permits & agreements', 'تصاريح واتفاقيات محلية']],
  diagram_note_en: 'Functional relationships, not legal subordination. No shareholding, agency, government sponsorship, territorial exclusivity or delegated regulatory power is implied.',
  diagram_note_ar: 'علاقات وظيفية وليست تبعية قانونية، ولا تعني أي ملكية أو وكالة أو رعاية حكومية أو حصرية جغرافية أو صلاحيات تنظيمية مفوّضة.',
  brands: [['BIFA', 'بيفا', 'Football-focused identity', 'الهوية المتخصصة في كرة القدم'], ['BIFA+', 'بيفا بلس', 'Independent multidisciplinary sports and culture platform', 'منصة مستقلة متعددة التخصصات للرياضة والثقافة'], ['BIFA.ai', 'BIFA.ai', 'Digital channel', 'القناة الرقمية']],
  footer_en: 'BIFA+ is independent and is not an intergovernmental BRICS body or an official sports regulator. Specific partnerships, events and institutional roles are subject to documented scope and approvals.',
  footer_ar: 'بيفا بلس جهة مستقلة، وليست هيئة حكومية دولية تابعة لبريكس ولا جهة تنظيمية رياضية رسمية. وتخضع الشراكات والفعاليات والأدوار المؤسسية المحددة لنطاق موثّق وموافقات معتمدة.',
};
