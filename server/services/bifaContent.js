// BIFA+ public content aligned with "BIFA+ Global Master Content 3.0" (developer handover, 10 Dec 2026),
// plus the BIFA+ campaign posters, iabrics.org leadership page, 
// the BRICS Africa Festival brochure, the WSA Football Cup flyer and the BRICS League / IFL BRICS decks.
//
// Every activity carries a status, as the master content requires:
//   documented  – supported by a released article, organisational document or public record
//   announced   – publicly announced; delivery not independently established
//   development – proposal, draft or planned concept; never described as completed
import { ABOUT, AFFILIATIONS } from './allianceData.js';

export const STATUS = {
  documented: ['Documented', 'موثّق'],
  announced: ['Announced', 'مُعلن'],
  development: ['In development', 'قيد التطوير'],
};

// ── Identity (master content §01, §12) ──
Object.assign(ABOUT, {
  slogan_en: 'Play with Spirit.', slogan_ar: 'العب بروح.',
  intro_en: 'The BRICS International Football Alliance (BIFA) is an independent international football cooperation platform based in the United Arab Emirates. Established in 2024, it brings together sporting institutions, cities, communities, educational organisations and international partners to create football-led opportunities across BRICS and the Global South. BIFA+ is the programme and operating brand through which the Alliance delivers its football, cultural, educational and innovation projects.',
  intro_ar: 'التحالف الدولي لكرة القدم لدول بريكس (بيفا) منصة دولية مستقلة للتعاون الكروي مقرها دولة الإمارات العربية المتحدة. تأسس عام 2024، ويجمع المؤسسات الرياضية والمدن والمجتمعات والجهات التعليمية والشركاء الدوليين لخلق فرص تقودها كرة القدم في دول بريكس والجنوب العالمي. أما بيفا بلس فهي العلامة البرامجية والتشغيلية التي ينفّذ التحالف من خلالها مشاريعه الكروية والثقافية والتعليمية والابتكارية.',
  hq_en: 'International coordination base: Dubai, United Arab Emirates · info@bifa.ai', hq_ar: 'مركز التنسيق الدولي: دبي، الإمارات العربية المتحدة · info@bifa.ai',
  figures: [
    { v: '2024', en: 'Established', ar: 'سنة التأسيس' }, { v: '11', en: 'Network markets', ar: 'سوقًا في الشبكة' },
    { v: '6', en: 'Countries with documented activity', ar: 'دول ذات نشاط موثّق' }, { v: 'Dubai', en: 'Coordination base', ar: 'مركز التنسيق' },
  ],
  mission_en: 'To build bridges between nations through football – creating meaningful opportunities for young people and communities, fostering cultural understanding and enabling practical international cooperation.',
  mission_ar: 'بناء الجسور بين الأمم عبر كرة القدم، وخلق فرص حقيقية للشباب والمجتمعات، وتعزيز التفاهم الثقافي، وتمكين التعاون الدولي العملي.',
  vision_en: 'To become a trusted international platform for football-led development and people-to-people cooperation across the Global South – where sport creates opportunities, strengthens relationships and supports peaceful, inclusive and sustainable progress.',
  vision_ar: 'أن نصبح منصة دولية موثوقة للتنمية القائمة على كرة القدم والتعاون بين الشعوب في دول الجنوب العالمي، حيث تخلق الرياضة الفرص وتعزّز العلاقات وتدعم تقدّمًا سلميًا وشاملًا ومستدامًا.',
  philosophy_en: 'Football as a bridge, culture as a bond and youth as the future.', philosophy_ar: 'كرة القدم جسر، والثقافة رابط، والشباب هم المستقبل.',
  role_en: 'BIFA+ works alongside existing sporting and community institutions. Its purpose is to complement recognised structures – not to regulate football or replace national or international federations – connecting local participation with international exchange.',
  role_ar: 'تعمل بيفا بلس جنبًا إلى جنب مع المؤسسات الرياضية والمجتمعية القائمة، وهدفها أن تكمّل الهياكل المعترف بها لا أن تنظّم كرة القدم أو تحلّ محل الاتحادات الوطنية والدولية، رابطةً المشاركة المحلية بالتبادل الدولي.',
  origin_en: "BIFA's formal establishment was reported at the 2024 BRICS+ Forum on New Economy and Laws in Moscow, with support from the International Alliance of BRICS Strategic Projects. The UAE then became the Alliance's international coordination base.",
  origin_ar: 'أُعلن عن التأسيس الرسمي لبيفا خلال منتدى بريكس+ للاقتصاد الجديد والقوانين في موسكو عام 2024 بدعم من التحالف الدولي لمشاريع بريكس الاستراتيجية، ثم أصبحت الإمارات مركز التنسيق الدولي للتحالف.',
});
Object.assign(ABOUT.founder, {
  name_en: 'Dr. Salem Humaid Saif Al Mazini', name_ar: 'الدكتور سالم حميد سيف المزيني', title_en: 'Founder & President, BIFA and BIFA+', title_ar: 'المؤسس والرئيس، بيفا وبيفا بلس',
  bio_en: "Based in the UAE, the founder has led the Alliance's institutional development and international engagement, using football to advance youth development, cultural exchange and sports diplomacy – from the Rio de Janeiro cooperation agreement and the China programme to the launch of BIFA's India chapter. In November 2026 the organiser of the Dubai BRICS Investment Forum listed him among those recognised as BRICS Sports Diplomacy Ambassador.",
  bio_ar: 'يقود المؤسس، المقيم في الإمارات، التطوير المؤسسي للتحالف وعلاقاته الدولية، موظّفًا كرة القدم في تنمية الشباب والتبادل الثقافي والدبلوماسية الرياضية، من اتفاقية التعاون مع ريو دي جانيرو وبرنامج الصين إلى إطلاق فرع بيفا في الهند. وفي نوفمبر 2026 أدرجته الجهة المنظمة لمنتدى دبي للاستثمار في بريكس ضمن من كُرّموا بلقب سفير الدبلوماسية الرياضية لبريكس.',
});

// Milestones with status (master content §03)
ABOUT.milestones = [
  { date: '2024', status: 'documented', en: 'Formal establishment reported at the BRICS+ Forum on New Economy and Laws, Moscow', ar: 'الإعلان عن التأسيس الرسمي خلال منتدى بريكس+ للاقتصاد الجديد والقوانين في موسكو' },
  { date: '2024-10-18', status: 'documented', en: 'Three MoUs signed with the International Alliance of BRICS Strategic Projects, the BRICS International Sports Center and the BRICS intellectual games federation', ar: 'توقيع ثلاث مذكرات تفاهم مع التحالف الدولي لمشاريع بريكس الاستراتيجية ومركز بريكس الرياضي الدولي واتحاد الألعاب الذهنية لدول بريكس' },
  { date: '2025-04-30', status: 'documented', en: 'Chongqing, China – Wang Min appointed official BIFA representative in China', ar: 'تشونغتشينغ، الصين – تعيين وانغ مين ممثلةً رسمية لبيفا في الصين' },
  { date: '2025-07-07', status: 'documented', en: 'Rio de Janeiro, Brazil – cooperation agreement signed with the Municipality of Rio de Janeiro', ar: 'ريو دي جانيرو، البرازيل – توقيع اتفاقية تعاون مع بلدية ريو دي جانيرو' },
  { date: '2025-11', status: 'documented', en: 'Dubai, UAE – inaugural Council Meeting; 2026–2027 roadmap announced', ar: 'دبي، الإمارات – أول اجتماع للمجلس والإعلان عن خارطة طريق 2026–2027' },
  { date: '2026-06-10', status: 'documented', en: 'Beijing, China – meeting with the China Arts Festival Foundation; inaugural culture & art festival announced for Hainan', ar: 'بكين، الصين – لقاء مع مؤسسة مهرجان الفنون الصيني والإعلان عن أول مهرجان للثقافة والفنون في هاينان' },
  { date: '2026-06', status: 'documented', en: 'Guangzhou, China – delegation visit to Guangzhou Football Park and GDI Holdings Group', ar: 'قوانغتشو، الصين – زيارة وفد إلى حديقة قوانغتشو لكرة القدم ومجموعة GDI القابضة' },
  { date: '2026-09', status: 'documented', en: "New Delhi, India – launch of BIFA's India chapter", ar: 'نيودلهي، الهند – إطلاق فرع بيفا في الهند' },
  { date: '2026-11-12', status: 'documented', en: 'Dubai, UAE – second Dubai BRICS Investment Forum; founder recognised as BRICS Sports Diplomacy Ambassador (per organiser)', ar: 'دبي، الإمارات – منتدى دبي الثاني للاستثمار في بريكس؛ تكريم المؤسس سفيرًا للدبلوماسية الرياضية لبريكس (وفق الجهة المنظمة)' },
  { date: '2026-12', status: 'development', en: 'Phase II – turning institutional relationships into funded, measurable programmes', ar: 'المرحلة الثانية – تحويل العلاقات المؤسسية إلى برامج ممولة وقابلة للقياس' },
];

// ── Leadership & key people (master §02; iabrics.org) ──
export const LEADERSHIP = [
  { name_en: 'Dr. Salem Humaid Saif Al Mazini', name_ar: 'الدكتور سالم حميد سيف المزيني', role_en: 'Founder & President, BIFA and BIFA+', role_ar: 'المؤسس والرئيس، بيفا وبيفا بلس', cc: 'AE',
    note_en: 'Also listed by iabrics.org as Executive Vice President of the International Alliance of BRICS Strategic Projects.', note_ar: 'ويُدرجه موقع iabrics.org أيضًا نائبًا تنفيذيًا لرئيس التحالف الدولي لمشاريع بريكس الاستراتيجية.' },
  { name_en: 'Wang Min', name_ar: 'وانغ مين', role_en: 'Official representative in China (Chair, BIFA China)', role_ar: 'الممثلة الرسمية في الصين (رئيسة بيفا الصين)', cc: 'CN',
    note_en: 'Appointed 30 April 2025. Chairwoman of Chongqing Foreign Economic and Trade (Group) Co., Ltd.; also heads the Chongqing MBA entrepreneurs association and the Chongqing University alumni association.', note_ar: 'عُيّنت في 30 أبريل 2025، وهي رئيسة مجلس إدارة مجموعة تشونغتشينغ للتجارة والاقتصاد الخارجي، كما ترأس جمعية رواد الأعمال من حملة الماجستير في إدارة الأعمال بتشونغتشينغ ورابطة خريجي جامعة تشونغتشينغ.' },
  { name_en: 'Larisa Zelentsova', name_ar: 'لاريسا زيلينتسوفا', role_en: 'President, International Alliance of BRICS Strategic Projects', role_ar: 'رئيسة التحالف الدولي لمشاريع بريكس الاستراتيجية', cc: 'RU',
    note_en: "Acknowledged in BIFA's releases for guidance and support in the Alliance's development (not a BIFA board role).", note_ar: 'تشيد بيانات بيفا بتوجيهها ودعمها لتطوير التحالف (دون أن تشغل منصبًا في مجلس بيفا).' },
];

// ── Global network status (master §09): six with documented activity, five intended markets ──
export const NETWORK_STATUS = { AE: 'documented', BR: 'documented', CN: 'documented', IN: 'documented', RU: 'documented', ZA: 'documented', SA: 'intended', EG: 'intended', ET: 'intended', IR: 'intended', ID: 'intended' };

// ── BIFA activity by country (master §04–§09) ──
export const ENGAGEMENT = {
  AE: {
    summary_en: "The UAE is BIFA's international coordination base. From Dubai the Alliance builds cross-border partnerships and coordinates its international programmes and communications.",
    summary_ar: 'الإمارات هي مركز التنسيق الدولي لبيفا، ومن دبي يبني التحالف شراكاته العابرة للحدود وينسّق برامجه واتصالاته الدولية.',
    items: [
      { date: '2025-11', status: 'documented', en: 'Inaugural Council Meeting at the BIFA+ Global Headquarters, with participation from China, under the theme "Deepening Sports Synergy and Promoting Diversified Development". It set out the 2026–2027 roadmap, including the International Village concept.', ar: 'أول اجتماع لمجلس بيفا في المقر العالمي بمشاركة من الصين تحت شعار "تعميق التآزر الرياضي وتعزيز التنمية المتنوعة"، ووضع خارطة طريق 2026–2027 بما فيها مفهوم القرية الدولية.' },
      { date: '2026-11-12', status: 'documented', en: 'Second Dubai BRICS Investment Forum (12–13 November): the organiser lists the founder among those recognised as BRICS Sports Diplomacy Ambassador.', ar: 'منتدى دبي الثاني للاستثمار في بريكس (12–13 نوفمبر): أدرجت الجهة المنظمة المؤسس ضمن المكرّمين بلقب سفير الدبلوماسية الرياضية لبريكس.' },
      { date: '', status: 'announced', en: 'BRICS Football International Village – a proposed flagship gathering combining football exhibitions and invitational matches with cultural exhibitions, economic dialogue, wellness and sports-technology forums. New date to be confirmed.', ar: 'قرية بريكس الدولية لكرة القدم – تجمّع رئيسي مقترح يجمع عروض كرة القدم والمباريات الودية مع المعارض الثقافية والحوار الاقتصادي ومنتديات الصحة والتقنية الرياضية. الموعد الجديد قيد التأكيد.' },
      { date: '', status: 'development', en: 'Grassroots plans: a community pilot in Sharjah first, then an international event in Dubai. "Four Cities, One Spirit" would connect Sharjah, Dubai, Abu Dhabi and Al Ain, subject to local approvals.', ar: 'خطط القاعدة الشعبية: برنامج تجريبي مجتمعي في الشارقة أولًا ثم فعالية دولية في دبي. ويربط مفهوم "أربع مدن، روح واحدة" الشارقة ودبي وأبوظبي والعين، رهنًا بالموافقات المحلية.' },
    ],
  },
  BR: {
    summary_en: "Brazil's football heritage makes it central to BIFA's story. Engagement has focused on connecting young people, municipal institutions and international partners, starting in Rio de Janeiro.",
    summary_ar: 'يجعل الإرث الكروي للبرازيل منها محورًا في قصة بيفا، وقد تركّز التعاون على ربط الشباب والمؤسسات البلدية والشركاء الدوليين انطلاقًا من ريو دي جانيرو.',
    items: [
      { date: '2025-07-07', status: 'documented', en: "Cooperation agreement signed with the Municipality of Rio de Janeiro, through its Municipal Secretariat of Sports (SMEL), at Palácio da Cidade in Botafogo during the 2025 BRICS Summit period. Brazilian football legend Bebeto took part alongside municipal representatives and young local athletes. The agreement aims at youth exchanges, grassroots and social football, shared expertise, cultural dialogue and possible tournaments, camps and reciprocal visits.", ar: 'توقيع اتفاقية تعاون مع بلدية ريو دي جانيرو عبر أمانتها البلدية للرياضة في قصر المدينة ببوتافوغو خلال فترة قمة بريكس 2025، بمشاركة أسطورة الكرة البرازيلية بيبيتو وممثلي البلدية ورياضيين شباب. وتهدف الاتفاقية إلى تبادل الشباب وكرة القدم المجتمعية والاجتماعية وتبادل الخبرات والحوار الثقافي وإمكانية تنظيم بطولات ومعسكرات وزيارات متبادلة.' },
    ],
  },
  CN: {
    summary_en: 'China is a major development market for BIFA, with work spanning representative appointments, football infrastructure, cultural institutions, youth exchanges and new programme concepts.',
    summary_ar: 'الصين سوق تطوير رئيسي لبيفا، ويشمل العمل فيها تعيين الممثلين والبنية التحتية الكروية والمؤسسات الثقافية وتبادل الشباب ومفاهيم برامج جديدة.',
    items: [
      { date: '2025-04-30', status: 'documented', en: 'Authorisation signing ceremony at Chongqing Foreign Economic and Trade (Group) Co., Ltd. (17:00 Beijing time), held online with international guests from BRICS countries. The founder appointed Wang Min, the group\'s chairwoman, as BIFA\'s official representative in China.', ar: 'حفل توقيع التفويض في مجموعة تشونغتشينغ للتجارة والاقتصاد الخارجي (الساعة 17:00 بتوقيت بكين) عبر الإنترنت بمشاركة ضيوف دوليين من دول بريكس، وعيّن المؤسس رئيسة المجموعة وانغ مين ممثلةً رسمية لبيفا في الصين.' },
      { date: '2026-06-10', status: 'documented', en: 'A BIFA delegation led by the founder and Wang Min met the China Arts Festival Foundation in Beijing to discuss sports and cultural cooperation, events and youth exchange.', ar: 'التقى وفد بيفا برئاسة المؤسس ووانغ مين مؤسسة مهرجان الفنون الصيني في بكين لبحث التعاون الرياضي والثقافي والفعاليات وتبادل الشباب.' },
      { date: '2026-06', status: 'documented', en: 'Delegation visit to Guangzhou Football Park and talks with Guangdong Light Industry Holdings Group (GDI) on internationalising the Guangdong Super League and sports-culture cooperation.', ar: 'زيارة وفد إلى حديقة قوانغتشو لكرة القدم ومحادثات مع مجموعة قوانغدونغ للصناعات الخفيفة القابضة (GDI) حول تدويل دوري قوانغدونغ الممتاز والتعاون الرياضي الثقافي.' },
      { date: '', status: 'development', en: 'Cup of Civilizations – a flagship concept linking tournaments, art and culture exhibitions, education and youth participation; plus a proposed BIFA China Carnival in Guangzhou.', ar: 'كأس الحضارات – مفهوم رئيسي يربط البطولات بالمعارض الفنية والثقافية والتعليم ومشاركة الشباب، إضافة إلى كرنفال بيفا الصين المقترح في قوانغتشو.' },
    ],
  },
  IN: {
    summary_en: "India is a priority market for BIFA's grassroots strategy, with a large youth population, strong education institutions and a growing sports ecosystem.",
    summary_ar: 'الهند سوق ذات أولوية لاستراتيجية بيفا المجتمعية بفضل عدد شبابها الكبير ومؤسساتها التعليمية القوية ومنظومتها الرياضية المتنامية.',
    items: [
      { date: '2026-09', status: 'documented', en: "Launch of BIFA's India chapter in New Delhi with a grassroots BIFA vs BIFA+ match and an evening gala at Eros Hotel, Nehru Place – the start of a long-term implementation programme.", ar: 'إطلاق فرع بيفا في الهند من نيودلهي بمباراة مجتمعية بين فريقي بيفا وبيفا بلس وحفل مسائي في فندق إيروس بنهرو بليس، إيذانًا ببدء برنامج تنفيذ طويل الأمد.' },
      { date: '', status: 'development', en: "Roadmap: schools and district youth football, university festivals, women's and girls' football, academy partnerships, coach development and youth exchanges with state and local partners.", ar: 'خارطة الطريق: كرة القدم المدرسية والشبابية على مستوى المقاطعات، ومهرجانات الجامعات، وكرة القدم للنساء والفتيات، وشراكات الأكاديميات، وتطوير المدربين وتبادل الشباب مع شركاء محليين.' },
    ],
  },
  RU: {
    summary_en: "Russia is where BIFA's formal establishment was reported, and where its relationship with the International Alliance of BRICS Strategic Projects supports cross-border dialogue.",
    summary_ar: 'في روسيا أُعلن عن التأسيس الرسمي لبيفا، ومنها تدعم علاقتها بالتحالف الدولي لمشاريع بريكس الاستراتيجية الحوار العابر للحدود.',
    items: [
      { date: '2024', status: 'documented', en: 'Formal establishment reported at the BRICS+ Forum on New Economy and Laws in Moscow.', ar: 'الإعلان عن التأسيس الرسمي خلال منتدى بريكس+ للاقتصاد الجديد والقوانين في موسكو.' },
      { date: '', status: 'development', en: 'Proposed 2026 Queens & Legends Unity Cup, with Saransk (Mordovia) and St Petersburg discussed as possible hosts – under discussion, not yet hosted.', ar: 'كأس الوحدة المقترحة للملكات والأساطير 2026، مع بحث سارانسك (موردوفيا) وسانت بطرسبرغ كمضيفتين محتملتين – قيد النقاش ولم تُنظَّم بعد.' },
    ],
  },
  ZA: {
    summary_en: 'BIFA engages with the wider BRICS Africa sports and culture network in South Africa, alongside the International Alliance of BRICS Strategic Projects, WORLDBRICS and Durban-based partners.',
    summary_ar: 'تتعاون بيفا مع شبكة بريكس أفريقيا الرياضية والثقافية في جنوب أفريقيا إلى جانب التحالف الدولي لمشاريع بريكس الاستراتيجية وWORLDBRICS وشركاء في ديربان.',
    items: [],
  },
};
export const INTENDED_NOTE = {
  en: 'Part of BIFA\'s intended eleven-market network. Country activity will be listed here once local mandates and programmes are confirmed.',
  ar: 'جزء من شبكة بيفا المقصودة المؤلفة من إحدى عشرة سوقًا، وسيُدرج النشاط هنا فور تأكيد التفويضات والبرامج المحلية.',
};

// ── Events & competitions (BIFA and partner events), linked to countries ──
export const EVENTS = [
  { code: 'durban-2024', cc: 'ZA', date: '2024-09-24', end: '2024-09-27', status: 'documented', sport: 'football', city_en: 'Durban, South Africa', city_ar: 'ديربان، جنوب أفريقيا',
    title_en: 'BRICS Soccer Tournament', title_ar: 'بطولة بريكس لكرة القدم',
    body_en: 'An eight-team tournament hosted by Spartak Durban FC and Khuphuka Airways. Spartak Durban FC beat Mofu FC in the final on 27 September; both finalists earned a sponsored trip to compete in Russia.', body_ar: 'بطولة من ثمانية فرق استضافها نادي سبارتاك ديربان وخطوط خوبوكا الجوية، وفاز سبارتاك ديربان على موفو في النهائي يوم 27 سبتمبر، وحصل الفريقان على رحلة ممولة للمنافسة في روسيا.',
    source: 'BRICS Africa Festival brochure' },
  { code: 'ifl-cup-2025', cc: 'RU', date: '2025-06-01', end: '2025-06-05', status: 'announced', sport: 'football', city_en: 'Kazan & Yekaterinburg, Russia', city_ar: 'قازان ويكاترينبورغ، روسيا',
    title_en: 'BRICS Football Cup – Open Cup for youth club teams', title_ar: 'كأس بريكس لكرة القدم – الكأس المفتوحة لفرق الأندية الشابة',
    body_en: 'Planned by the BRICS International Sports Development Center as part of the BRICS International Football League (IFL BRICS) programme, with youth teams born 2005–2009 and matches at the FC Rubin and FC Ural stadiums. The BIFA logo appears on the programme materials.', body_ar: 'خطّط لها مركز بريكس الدولي لتطوير الرياضة ضمن برنامج دوري بريكس الدولي لكرة القدم (IFL BRICS)، بمشاركة فرق شابة من مواليد 2005–2009 ومباريات في ملعبي روبين وأورال. ويظهر شعار بيفا على مواد البرنامج.',
    source: 'BRICS Football League 2025 deck' },
  { code: 'ifl-cl-2025', cc: 'RU', date: '2025-08-10', status: 'announced', sport: 'football', city_en: 'Home and away', city_ar: 'ذهابًا وإيابًا',
    title_en: 'BRICS Champions League (IFL BRICS) – planned season start', title_ar: 'دوري أبطال بريكس (IFL BRICS) – موعد الانطلاق المخطط',
    body_en: 'Format for U19 and U21 club teams: 20 teams (two per country) in two groups of ten, each pair meeting twice; the top four of each group go on to quarter-finals, semi-finals, a third-place match and the final.', body_ar: 'النظام لفرق الأندية تحت 19 و21 عامًا: 20 فريقًا (فريقان لكل دولة) في مجموعتين من عشرة فرق، تلتقي كل الفرق مرتين، ويتأهل الأربعة الأوائل من كل مجموعة إلى ربع النهائي ثم نصف النهائي ومباراة المركز الثالث والنهائي.',
    countries: ['RU', 'BR', 'IN', 'CN', 'AE', 'SA', 'ZA', 'BH', 'RS', 'KZ'], source: 'BRICS Football League 2025 deck' },
  { code: 'durban-fest-2025', cc: 'ZA', date: '2025-10-27', end: '2025-11-01', status: 'announced', sport: 'football', city_en: 'Durban, South Africa', city_ar: 'ديربان، جنوب أفريقيا',
    title_en: 'International festival presented by IABRICS', title_ar: 'مهرجان دولي يقدّمه التحالف الدولي لمشاريع بريكس',
    body_en: 'A Durban festival combining sporting, cultural and business activities, announced on the BIFA website in October 2025.', body_ar: 'مهرجان في ديربان يجمع الأنشطة الرياضية والثقافية والتجارية، أُعلن عنه على موقع بيفا في أكتوبر 2025.', source: 'BIFA Global Master Content' },
  { code: 'queens-legends-2025', cc: 'ZA', date: '2025', status: 'announced', sport: 'football', city_en: 'Olympia Park Stadium, Rustenburg', city_ar: 'ملعب أولمبيا بارك، روستنبرغ',
    title_en: 'BIFA Queens & Legends Charity Cup', title_ar: 'كأس بيفا الخيرية للملكات والأساطير',
    body_en: "A women's football and legends-led charity and cultural initiative, announced with the BRICS Women's Business Alliance.", body_ar: 'مبادرة خيرية وثقافية لكرة القدم النسائية بمشاركة الأساطير، أُعلن عنها مع تحالف بريكس لسيدات الأعمال.', source: 'BIFA Global Master Content' },
  { code: 'youth-cup-2025', cc: 'ZA', date: '2025-11-27', end: '2025-12-01', status: 'announced', sport: 'football', city_en: 'Camp Discovery, South Africa', city_ar: 'كامب ديسكفري، جنوب أفريقيا',
    title_en: 'BIFA Youth Cup', title_ar: 'كأس بيفا للشباب', body_en: 'A youth tournament planned for more than 15 youth teams.', body_ar: 'بطولة شبابية مخطط لها بمشاركة أكثر من 15 فريقًا.', source: 'BIFA Global Master Content' },
  { code: 'china-festival', cc: 'CN', date: '2026-06-10', status: 'announced', sport: 'football', city_en: 'Longmu Bay, Hainan, China', city_ar: 'خليج لونغمو، هاينان، الصين',
    title_en: 'Inaugural BIFA China Culture & Art Festival', title_ar: 'أول مهرجان لبيفا للثقافة والفنون في الصين',
    body_en: 'A festival bringing together football, art exhibitions, performances, youth interaction and international cultural dialogue. Announced on 10 June 2026; dates to be confirmed.', body_ar: 'مهرجان يجمع كرة القدم والمعارض الفنية والعروض وتفاعل الشباب والحوار الثقافي الدولي. أُعلن عنه في 10 يونيو 2026، والمواعيد قيد التأكيد.', source: 'BIFA Global Master Content' },
  { code: 'africa-fest-2026', cc: 'ZA', date: '2026-08-10', end: '2026-08-15', status: 'announced', sport: 'football', city_en: 'South Africa (city and venue to be confirmed)', city_ar: 'جنوب أفريقيا (المدينة والموقع قيد التأكيد)',
    title_en: 'BRICS Africa Festival 2026', title_ar: 'مهرجان بريكس أفريقيا 2026',
    body_en: 'A business, sport and culture festival with football (men and women), futsal, beach soccer, a rugby clinic, touch rugby, golf and chess, plus a BRICS–Africa business seminar. The organising committee, chaired by Dr Musa Mdluli of WORLDBRICS, includes Larisa Zelentsova, the BIFA founder and football legend Jomo Sono. Presented with IABRICS, WORLDBRICS, BIFA+, Khuphuka Airways, Khuphuka Finance, UNECO and Spartak Durban FC.', body_ar: 'مهرجان للأعمال والرياضة والثقافة يضم كرة القدم للرجال والسيدات وكرة الصالات وكرة القدم الشاطئية وعيادة للرغبي والرغبي باللمس والغولف والشطرنج، إضافة إلى ندوة أعمال بين بريكس وأفريقيا. وتضم اللجنة المنظمة برئاسة الدكتور موسى مدلولي من WORLDBRICS كلًا من لاريسا زيلينتسوفا ومؤسس بيفا وأسطورة الكرة جومو سونو، بالتعاون مع التحالف الدولي لمشاريع بريكس وWORLDBRICS وبيفا بلس وخطوط خوبوكا الجوية وخوبوكا للتمويل وUNECO ونادي سبارتاك ديربان.',
    source: 'BRICS Africa Festival brochure' },
  { code: 'hapkido-2026', cc: 'KG', date: '2026-09-21', end: '2026-09-24', status: 'documented', sport: 'hapkido', city_en: 'Gazprom Sports Arena, Cholpon-Ata, Kyrgyzstan', city_ar: 'صالة غازبروم الرياضية، تشولبون آتا، قيرغيزستان',
    title_en: 'World Hapkido Championship 2026', title_ar: 'بطولة العالم للهابكيدو 2026',
    body_en: 'Nearly 400 athletes from 20 countries over four days, hosted by the National Hapkido Federation of Kyrgyzstan with support from BRICS Sport and WSA.', body_ar: 'نحو 400 رياضي من 20 دولة على مدى أربعة أيام، باستضافة الاتحاد الوطني للهابكيدو في قيرغيزستان وبدعم من بريكس سبورت والتحالف الرياضي العالمي.' },
  { code: 'wsa-cup-2027', cc: 'AE', date: '2027-02-10', end: '2027-02-14', status: 'announced', sport: 'football', city_en: 'Zayed Sports City, Abu Dhabi, UAE', city_ar: 'مدينة زايد الرياضية، أبوظبي، الإمارات',
    title_en: 'WSA Football Cup 2027', title_ar: 'كأس التحالف الرياضي العالمي لكرة القدم 2027',
    body_en: 'An international club tournament organised by the World Sports Alliance and BRICS Sport. Clubs announced to take part:', body_ar: 'بطولة دولية للأندية ينظمها التحالف الرياضي العالمي وبريكس سبورت. الأندية المعلن مشاركتها:',
    clubs: [['Al Ain FC', 'العين', 'AE'], ['FC Ural', 'أورال', 'RU'], ['FC Zenit', 'زينيت', 'RU'], ['Al Hilal', 'الهلال', 'SA'], ['Al-Nassr', 'النصر', 'SA'], ['Al-Duhail', 'الدحيل', 'QA'], ['Al-Sadd', 'السد', 'QA'], ['Persepolis', 'برسبوليس', 'IR'], ['Esteghlal', 'استقلال', 'IR'], ['Ulsan Hyundai', 'أولسان هيونداي', 'KR']],
    source: 'WSA Football Cup flyer' },
];
export const eventCountries = (e) => [...new Set([e.cc, ...(e.countries || []), ...(e.clubs || []).map((c) => c[2])])];

// ── Campaign posters (BIFA+ "The world watches football") ──
export const CAMPAIGN = {
  headline_en: 'The world watches football', headline_ar: 'العالم يراقب كرة القدم',
  sub_en: 'BIFA connects humanity', sub_ar: 'بيفا تربط الإنسانية',
  values: [['One ball', 'كرة واحدة'], ['Many cultures', 'ثقافات متعددة'], ['Shared future', 'مستقبل مشترك']],
  line_en: 'International cooperation through football', line_ar: 'التعاون الدولي من خلال كرة القدم',
  posters: { en: '/img/campaign/poster-en.jpg', zh: '/img/campaign/poster-zh.jpg', ar: '/img/campaign/poster-ar.jpg' },
};

// ── IABRICS leadership highlights (iabrics.org/en/agency/leaders) ──
export const IABRICS_LEADERS = {
  full_name: "The Autonomous Non-Commercial Organization 'International Alliance of BRICS Strategic Projects'",
  url: 'https://iabrics.org/en/agency/leaders', count: 43,
  people: [
    ['Larisa Zelentsova', 'لاريسا زيلينتسوفا', 'President', 'الرئيسة'],
    ['Dr. Salim Humaid Saif Humaid Almazaini', 'الدكتور سالم حميد سيف حميد المزيني', 'Executive Vice President (BIFA founder)', 'نائب الرئيس التنفيذي (مؤسس بيفا)'],
    ['Li Shenggeng', 'لي شنغ قنغ', 'Executive Vice President', 'نائب الرئيس التنفيذي'],
    ['Victor Lisin', 'فيكتور ليسين', 'Vice President for Strategic Sports Projects (also WSA President)', 'نائب الرئيس للمشاريع الرياضية الاستراتيجية (ورئيس التحالف الرياضي العالمي)'],
    ['Alexander Savoysky', 'ألكسندر سافويسكي', 'Vice President for China (President of the BRICS intellectual games federation)', 'نائب الرئيس لشؤون الصين (رئيس اتحاد الألعاب الذهنية لدول بريكس)'],
    ['Pavel Nefedov', 'بافل نيفيدوف', 'General Director, "Planet BRICS" media holding (Dubai)', 'المدير العام لمجموعة "كوكب بريكس" الإعلامية (دبي)'],
    ['Anna Egorchenkova', 'آنا إيغورتشينكوفا', 'Representative in Bahrain and Saudi Arabia', 'الممثلة في البحرين والسعودية'],
  ],
};

// ── Partners & affiliations: refresh with documented relationships (master §12) ──
const bisc = AFFILIATIONS.find((a) => a.code === 'bisc');
if (bisc) Object.assign(bisc, {
  name_en: 'BRICS International Sports (Development) Center – BRICS Sport', name_ar: 'مركز بريكس الدولي لتطوير الرياضة – بريكس سبورت', url: 'https://brics-sport.ru/',
  d_en: 'The sports centre of the International Alliance of BRICS Strategic Projects, regional branch of the World Sports Alliance. MoU with BIFA signed on 18 October 2024. See the BRICS Sport profile below.',
  d_ar: 'المركز الرياضي للتحالف الدولي لمشاريع بريكس الاستراتيجية والفرع الإقليمي للتحالف الرياضي العالمي. وقّع مذكرة تفاهم مع بيفا في 18 أكتوبر 2024. انظر ملف بريكس سبورت أدناه.',
});
const iab = AFFILIATIONS.find((a) => a.code === 'iabsp');
if (iab) Object.assign(iab, {
  url: 'https://iabrics.org/en/agency/leaders',
  d_en: 'Supported BIFA\'s historical development in Moscow in 2024; MoU signed 18 October 2024. President: Larisa Zelentsova. Its leadership page lists 43 officials, including the BIFA founder as Executive Vice President.',
  d_ar: 'دعم التطوير التاريخي لبيفا في موسكو عام 2024، ووقّع معها مذكرة تفاهم في 18 أكتوبر 2024. الرئيسة: لاريسا زيلينتسوفا. وتضم صفحة قيادته 43 مسؤولًا، منهم مؤسس بيفا نائبًا تنفيذيًا للرئيس.',
});
AFFILIATIONS.push(
  { code: 'rio', cc: 'BR', status: 'documented', name_en: 'Municipality of Rio de Janeiro – Municipal Secretariat of Sports (SMEL)', name_ar: 'بلدية ريو دي جانيرو – الأمانة البلدية للرياضة', d_en: 'Cooperation agreement signed 7 July 2025.', d_ar: 'اتفاقية تعاون موقّعة في 7 يوليو 2025.' },
  { code: 'cqfet', cc: 'CN', status: 'documented', name_en: 'Chongqing Foreign Economic and Trade (Group) Co., Ltd.', name_ar: 'مجموعة تشونغتشينغ للتجارة والاقتصاد الخارجي', d_en: 'Venue of the 30 April 2025 China appointment; its chairwoman Wang Min is BIFA\'s China representative.', d_ar: 'مكان حفل تعيين ممثلة الصين في 30 أبريل 2025، ورئيسة مجلس إدارتها وانغ مين هي ممثلة بيفا في الصين.' },
  { code: 'cafef', cc: 'CN', status: 'announced', name_en: 'China Arts Festival Foundation', name_ar: 'مؤسسة مهرجان الفنون الصيني', d_en: 'Meeting in Beijing on 10 June 2026 and announced cooperation on the China Culture & Art Festival.', d_ar: 'لقاء في بكين في 10 يونيو 2026 وتعاون معلن بشأن مهرجان الصين للثقافة والفنون.' },
  { code: 'gdi', cc: 'CN', status: 'documented', name_en: 'Guangdong Light Industry Holdings Group (GDI)', name_ar: 'مجموعة قوانغدونغ للصناعات الخفيفة القابضة (GDI)', d_en: 'Delegation talks in Guangzhou, June 2026.', d_ar: 'محادثات مع الوفد في قوانغتشو، يونيو 2026.' },
  { code: 'worldbrics', cc: 'ZA', status: 'announced', name_en: 'WORLDBRICS and Spartak Durban FC', name_ar: 'WORLDBRICS ونادي سبارتاك ديربان', d_en: 'Co-presenters with BIFA+ of the BRICS Africa Festival 2026; Spartak Durban FC hosted the 2024 BRICS Soccer Tournament.', d_ar: 'شريكان مع بيفا بلس في تقديم مهرجان بريكس أفريقيا 2026، واستضاف سبارتاك ديربان بطولة بريكس لكرة القدم 2024.' },
  { code: 'bwba', cc: 'ZA', status: 'announced', name_en: "BRICS Women's Business Alliance (South Africa)", name_ar: 'تحالف بريكس لسيدات الأعمال (جنوب أفريقيا)', d_en: 'Planning partner for the BIFA Queens & Legends Charity Cup.', d_ar: 'شريك تخطيط لكأس بيفا الخيرية للملكات والأساطير.' },
);

export const CONTACT = { email: 'info@bifa.ai', city_en: 'Dubai, UAE', city_ar: 'دبي، الإمارات', web: 'https://bifa.ai' };

// ── People by country, with photos and their own words ──
// Quotes are verbatim from the cited source; Arabic is our translation (marked as such on the site).
// Photos come from BIFA's own materials (bifa.ai, BRICS Africa Festival brochure) and the BRICS League deck.
// Government officials and political statements are deliberately not included.
export const PEOPLE = [
  { id: 'salem-al-mazini', cc: 'AE', photo: '/img/people/salem-al-mazini.jpg', photo_source: 'BRICS Africa Festival brochure',
    name_en: 'Dr. Salem Humaid Saif Al Mazini', name_ar: 'الدكتور سالم حميد سيف المزيني', role_en: 'Founder & President, BIFA and BIFA+', role_ar: 'المؤسس والرئيس، بيفا وبيفا بلس',
    quotes: [
      { en: "We're not just playing a game. We're building the future.", ar: 'نحن لا نلعب مباراة فحسب، بل نبني المستقبل.', source: 'bifa.ai – About' },
      { en: 'Football is a "universal language that transcends national borders".', ar: 'كرة القدم "لغة عالمية تتجاوز الحدود الوطنية".', source: 'BIFA press article, 2025' },
    ] },
  { id: 'wang-min', cc: 'CN', photo: '/img/people/wang-min.jpg', photo_source: 'bifa.ai – China appointment, 30 April 2025',
    name_en: 'Wang Min', name_ar: 'وانغ مين', role_en: 'Official BIFA representative in China (Chair, BIFA China)', role_ar: 'الممثلة الرسمية لبيفا في الصين (رئيسة بيفا الصين)',
    quotes: [
      { en: '…football, as a global sport, has deep historical heritage and broad influence.', ar: '…كرة القدم، بوصفها رياضة عالمية، تمتلك إرثًا تاريخيًا عميقًا وتأثيرًا واسعًا.', source: 'bifa.ai – appointment ceremony speech, 30 April 2025' },
    ] },
  { id: 'larisa-zelentsova', cc: 'RU', photo: '/img/people/larisa-zelentsova.jpg', photo_source: 'BRICS Africa Festival brochure',
    name_en: 'Larisa Zelentsova', name_ar: 'لاريسا زيلينتسوفا', role_en: 'President, International Alliance of BRICS Strategic Projects; member of the BRICS Africa Festival organising committee', role_ar: 'رئيسة التحالف الدولي لمشاريع بريكس الاستراتيجية؛ عضوة اللجنة المنظمة لمهرجان بريكس أفريقيا',
    quotes: [] },
  { id: 'victor-lisin', cc: 'RU', photo: '/img/people/victor-lisin.jpg', photo_source: 'BRICS League deck',
    name_en: 'Victor Lisin', name_ar: 'فيكتور ليسين', role_en: 'President, World Sports Alliance (WSA) and BRICS Sport development centre; Vice President for Strategic Sports Projects, IABRICS', role_ar: 'رئيس التحالف الرياضي العالمي ومركز بريكس سبورت للتطوير؛ نائب رئيس التحالف الدولي لمشاريع بريكس للمشاريع الرياضية الاستراتيجية',
    quotes: [
      { en: 'BRICS SPORT is not just another sports project, it is an entire ecosystem in which everyone can find their place. Whether you are a beginner athlete, an experienced professional or just a fan of an active lifestyle, we offer you new opportunities for development and achievement.', ar: 'بريكس سبورت ليس مجرد مشروع رياضي آخر، بل منظومة متكاملة يجد فيها كل شخص مكانه. سواء كنت رياضيًا مبتدئًا أو محترفًا متمرسًا أو مجرد محب لنمط الحياة النشط، نقدّم لك فرصًا جديدة للتطور والإنجاز.', source: 'BRICS League deck' },
    ] },
  { id: 'igor-telegin', cc: 'RU', photo: '/img/people/igor-telegin.jpg', photo_source: 'BRICS League deck',
    name_en: 'Igor Telegin', name_ar: 'إيغور تيليغين', role_en: 'Vice President, BRICS Sport development centre; President, National Mini-Football League', role_ar: 'نائب رئيس مركز بريكس سبورت للتطوير؛ رئيس الدوري الوطني لكرة القدم المصغّرة',
    quotes: [
      { en: 'BRICS Leagues are not just tournaments and championships in the most popular sports, they are the embodiment of the idea of developing and strengthening ties between the leading economies of the planet.', ar: 'دوريات بريكس ليست مجرد بطولات في أكثر الرياضات شعبية، بل هي تجسيد لفكرة تطوير الروابط وتعزيزها بين الاقتصادات الرائدة في العالم.', source: 'BRICS League deck' },
    ] },
  { id: 'n-osipov', cc: 'RU', photo: '/img/people/n-osipov.jpg', photo_source: 'BRICS League deck',
    name_en: 'N. A. Osipov', name_ar: 'ن. أ. أوسيبوف', role_en: 'President, Media Football League (MFL)', role_ar: 'رئيس دوري كرة القدم الإعلامي',
    quotes: [
      { en: 'BRICS Football is not just a game, it is a platform that opens up new opportunities for the development of media football.', ar: 'كرة قدم بريكس ليست مجرد لعبة، بل منصة تفتح آفاقًا جديدة لتطوير كرة القدم الإعلامية.', source: 'BRICS League deck' },
    ] },
  { id: 'musa-mdluli', cc: 'ZA', photo: '/img/people/musa-mdluli.jpg', photo_source: 'BRICS Africa Festival brochure',
    name_en: 'Dr Musa Mdluli', name_ar: 'د. موسى مدلولي', role_en: 'Chairman, WORLDBRICS; chairs the BRICS Africa Festival organising committee', role_ar: 'رئيس WORLDBRICS؛ يرأس اللجنة المنظمة لمهرجان بريكس أفريقيا',
    quotes: [] },
  { id: 'jomo-sono', cc: 'ZA', photo: '/img/people/jomo-sono.jpg', photo_source: 'BRICS Africa Festival brochure',
    name_en: 'Jomo Sono', name_ar: 'جومو سونو', role_en: 'Football legend; member of the BRICS Africa Festival organising committee', role_ar: 'أسطورة كرة القدم؛ عضو اللجنة المنظمة لمهرجان بريكس أفريقيا',
    quotes: [] },
];

// Brochure headers give 29 Aug – 5 Sept 2026 in Durban (its body text gives an earlier 10–15 August plan).
{
  const af = EVENTS.find((e) => e.code === 'africa-fest-2026');
  Object.assign(af, { date: '2026-08-29', end: '2026-09-05', city_en: 'Durban, South Africa', city_ar: 'ديربان، جنوب أفريقيا' });
  af.body_en += ' (The brochure header gives 29 August – 5 September in Durban; its text mentions an earlier 10–15 August plan.)';
  af.body_ar += ' (يذكر عنوان الكتيّب الفترة من 29 أغسطس إلى 5 سبتمبر في ديربان، بينما يشير نصه إلى خطة سابقة من 10 إلى 15 أغسطس.)';
}
