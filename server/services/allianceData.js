// BIFA+ alliance reference data: member nations, real venues and the real world calendar
// (from the BIFA+ concept site's master data; that site's fixtures, scores and seat data were sample data and are NOT included).
export const NATIONS = [
 {
  "code": "BR",
  "name_en": "Brazil",
  "name_ar": "البرازيل",
  "flag": "🇧🇷",
  "color": "#1E9E4A",
  "region": "south_america"
 },
 {
  "code": "RU",
  "name_en": "Russia",
  "name_ar": "روسيا",
  "flag": "🇷🇺",
  "color": "#2456C7",
  "region": "europe"
 },
 {
  "code": "IN",
  "name_en": "India",
  "name_ar": "الهند",
  "flag": "🇮🇳",
  "color": "#F58A1F",
  "region": "asia"
 },
 {
  "code": "CN",
  "name_en": "China",
  "name_ar": "الصين",
  "flag": "🇨🇳",
  "color": "#D92B1F",
  "region": "asia"
 },
 {
  "code": "ZA",
  "name_en": "South Africa",
  "name_ar": "جنوب أفريقيا",
  "flag": "🇿🇦",
  "color": "#E0A100",
  "region": "africa"
 },
 {
  "code": "AE",
  "name_en": "United Arab Emirates",
  "name_ar": "الإمارات",
  "flag": "🇦🇪",
  "color": "#B01E5C",
  "region": "middle_east"
 },
 {
  "code": "IR",
  "name_en": "Iran",
  "name_ar": "إيران",
  "flag": "🇮🇷",
  "color": "#12988A",
  "region": "middle_east"
 },
 {
  "code": "ET",
  "name_en": "Ethiopia",
  "name_ar": "إثيوبيا",
  "flag": "🇪🇹",
  "color": "#6FA800",
  "region": "africa"
 },
 {
  "code": "EG",
  "name_en": "Egypt",
  "name_ar": "مصر",
  "flag": "🇪🇬",
  "color": "#9C6B2F",
  "region": "africa"
 },
 {
  "code": "ID",
  "name_en": "Indonesia",
  "name_ar": "إندونيسيا",
  "flag": "🇮🇩",
  "color": "#7B3FE4",
  "region": "asia"
 },
 {
  "code": "SA",
  "name_en": "Saudi Arabia",
  "name_ar": "السعودية",
  "flag": "🇸🇦",
  "color": "#0B6B3A",
  "region": "middle_east"
 }
];

export const REGIONS = { south_america: ['South America', 'أمريكا الجنوبية'], europe: ['Europe', 'أوروبا'], africa: ['Africa', 'أفريقيا'], middle_east: ['Middle East', 'الشرق الأوسط'], asia: ['Asia', 'آسيا'] };

export const FACILITIES = [{"country": "BR", "name": "Maracanã Stadium", "city": "Rio de Janeiro", "sport": "football", "capacity": 73139, "kind": "Stadium"}, {"country": "BR", "name": "Arena BRB Mané Garrincha", "city": "Brasília", "sport": "football", "capacity": 72788, "kind": "Stadium"}, {"country": "BR", "name": "Estádio do Morumbi", "city": "São Paulo", "sport": "football", "capacity": 66000, "kind": "Stadium"}, {"country": "BR", "name": "Mineirão", "city": "Belo Horizonte", "sport": "football", "capacity": 62000, "kind": "Stadium"}, {"country": "BR", "name": "Neo Química Arena", "city": "São Paulo", "sport": "football", "capacity": 49000, "kind": "Stadium"}, {"country": "BR", "name": "Estádio Olímpico Nilton Santos", "city": "Rio de Janeiro", "sport": "football", "capacity": 45000, "kind": "Stadium"}, {"country": "BR", "name": "Ginásio do Maracanãzinho", "city": "Rio de Janeiro", "sport": "efootball", "capacity": 13613, "kind": "Indoor arena"}, {"country": "RU", "name": "Luzhniki Stadium", "city": "Moscow", "sport": "football", "capacity": 81000, "kind": "Stadium"}, {"country": "RU", "name": "Gazprom Arena", "city": "Saint Petersburg", "sport": "football", "capacity": 68000, "kind": "Stadium"}, {"country": "RU", "name": "Kazan Arena", "city": "Kazan", "sport": "football", "capacity": 45000, "kind": "Stadium"}, {"country": "RU", "name": "Fisht Olympic Stadium", "city": "Sochi", "sport": "football", "capacity": 44000, "kind": "Stadium"}, {"country": "RU", "name": "VTB Arena", "city": "Moscow", "sport": "football", "capacity": 26319, "kind": "Stadium"}, {"country": "RU", "name": "CSKA Arena", "city": "Moscow", "sport": "efootball", "capacity": 14000, "kind": "Indoor arena"}, {"country": "IN", "name": "Salt Lake Stadium (VYBK)", "city": "Kolkata", "sport": "football", "capacity": 85000, "kind": "Stadium"}, {"country": "IN", "name": "Jawaharlal Nehru Stadium", "city": "New Delhi", "sport": "football", "capacity": 60000, "kind": "Stadium"}, {"country": "IN", "name": "DY Patil Stadium", "city": "Navi Mumbai", "sport": "football", "capacity": 45300, "kind": "Stadium"}, {"country": "IN", "name": "Kalinga Stadium", "city": "Bhubaneswar", "sport": "football", "capacity": 15000, "kind": "Stadium"}, {"country": "IN", "name": "Indira Gandhi Arena", "city": "New Delhi", "sport": "efootball", "capacity": 14000, "kind": "Indoor arena"}, {"country": "CN", "name": "Guangdong Olympic Sports Centre Stadium", "city": "Guangzhou", "sport": "football", "capacity": 80012, "kind": "Stadium"}, {"country": "CN", "name": "National Stadium (Bird's Nest)", "city": "Beijing", "sport": "football", "capacity": 80000, "kind": "Stadium"}, {"country": "CN", "name": "Hangzhou Olympic Sports Centre", "city": "Hangzhou", "sport": "football", "capacity": 80000, "kind": "Stadium"}, {"country": "CN", "name": "Shanghai Stadium", "city": "Shanghai", "sport": "football", "capacity": 72000, "kind": "Stadium"}, {"country": "CN", "name": "Xi'an International Football Centre", "city": "Xi'an", "sport": "football", "capacity": 60235, "kind": "Stadium"}, {"country": "CN", "name": "Wukesong Arena", "city": "Beijing", "sport": "efootball", "capacity": 18000, "kind": "Indoor arena"}, {"country": "ZA", "name": "FNB Stadium", "city": "Johannesburg", "sport": "football", "capacity": 94736, "kind": "Stadium"}, {"country": "ZA", "name": "Ellis Park Stadium", "city": "Johannesburg", "sport": "football", "capacity": 62567, "kind": "Stadium"}, {"country": "ZA", "name": "Cape Town Stadium", "city": "Cape Town", "sport": "football", "capacity": 58310, "kind": "Stadium"}, {"country": "ZA", "name": "Moses Mabhida Stadium", "city": "Durban", "sport": "football", "capacity": 56000, "kind": "Stadium"}, {"country": "ZA", "name": "Loftus Versfeld Stadium", "city": "Pretoria", "sport": "football", "capacity": 51000, "kind": "Stadium"}, {"country": "AE", "name": "Zayed Sports City Stadium", "city": "Abu Dhabi", "sport": "football", "capacity": 43000, "kind": "Stadium"}, {"country": "AE", "name": "Hazza bin Zayed Stadium", "city": "Al Ain", "sport": "football", "capacity": 22700, "kind": "Stadium"}, {"country": "AE", "name": "Etihad Arena", "city": "Abu Dhabi", "sport": "efootball", "capacity": 18000, "kind": "Indoor arena"}, {"country": "AE", "name": "Coca-Cola Arena", "city": "Dubai", "sport": "efootball", "capacity": 17000, "kind": "Indoor arena"}, {"country": "AE", "name": "Zabeel Stadium (Al Wasl)", "city": "Dubai", "sport": "football", "capacity": 8400, "kind": "Stadium"}, {"country": "IR", "name": "Azadi Stadium", "city": "Tehran", "sport": "football", "capacity": 78116, "kind": "Stadium"}, {"country": "IR", "name": "Naghsh-e Jahan Stadium", "city": "Isfahan", "sport": "football", "capacity": 75000, "kind": "Stadium"}, {"country": "IR", "name": "Imam Reza Stadium", "city": "Mashhad", "sport": "football", "capacity": 27700, "kind": "Stadium"}, {"country": "IR", "name": "Foolad Arena", "city": "Ahvaz", "sport": "football", "capacity": 27501, "kind": "Stadium"}, {"country": "IR", "name": "Shahid Shiroudi Stadium", "city": "Tehran", "sport": "football", "capacity": 25000, "kind": "Stadium"}, {"country": "IR", "name": "Azadi Indoor Stadium", "city": "Tehran", "sport": "efootball", "capacity": 12000, "kind": "Indoor arena"}, {"country": "ET", "name": "Adey Abeba National Stadium", "city": "Addis Ababa", "sport": "football", "capacity": 62000, "kind": "Stadium"}, {"country": "ET", "name": "Bahir Dar Stadium", "city": "Bahir Dar", "sport": "football", "capacity": 52000, "kind": "Stadium"}, {"country": "ET", "name": "Hawassa International Stadium", "city": "Hawassa", "sport": "football", "capacity": 40000, "kind": "Stadium"}, {"country": "ET", "name": "Addis Ababa Stadium", "city": "Addis Ababa", "sport": "football", "capacity": 35000, "kind": "Stadium"}, {"country": "ET", "name": "Wolaita Sodo Stadium", "city": "Sodo", "sport": "football", "capacity": 30000, "kind": "Stadium"}, {"country": "ET", "name": "Abebe Bikila Stadium", "city": "Addis Ababa", "sport": "football", "capacity": 30000, "kind": "Stadium"}, {"country": "EG", "name": "Misr Stadium", "city": "New Administrative Capital", "sport": "football", "capacity": 93940, "kind": "Stadium"}, {"country": "EG", "name": "Borg El Arab Stadium", "city": "Alexandria", "sport": "football", "capacity": 86000, "kind": "Stadium"}, {"country": "EG", "name": "Cairo International Stadium", "city": "Cairo", "sport": "football", "capacity": 75000, "kind": "Stadium"}, {"country": "EG", "name": "Cairo Stadium Indoor Halls Complex", "city": "Cairo", "sport": "efootball", "capacity": 17000, "kind": "Indoor arena"}, {"country": "EG", "name": "Alexandria Stadium", "city": "Alexandria", "sport": "football", "capacity": 13660, "kind": "Stadium"}, {"country": "ID", "name": "Jakarta International Stadium", "city": "Jakarta", "sport": "football", "capacity": 82000, "kind": "Stadium"}, {"country": "ID", "name": "Gelora Bung Karno Stadium", "city": "Jakarta", "sport": "football", "capacity": 77193, "kind": "Stadium"}, {"country": "ID", "name": "Gelora Bung Tomo Stadium", "city": "Surabaya", "sport": "football", "capacity": 45000, "kind": "Stadium"}, {"country": "ID", "name": "Si Jalak Harupat Stadium", "city": "Bandung", "sport": "football", "capacity": 27000, "kind": "Stadium"}, {"country": "ID", "name": "Manahan Stadium", "city": "Surakarta", "sport": "football", "capacity": 20000, "kind": "Stadium"}, {"country": "ID", "name": "Kapten I Wayan Dipta Stadium", "city": "Gianyar, Bali", "sport": "football", "capacity": 18000, "kind": "Stadium"}, {"country": "ID", "name": "Indonesia Arena", "city": "Jakarta", "sport": "efootball", "capacity": 16500, "kind": "Indoor arena"}, {"country": "SA", "name": "King Fahd Sports City Stadium", "city": "Riyadh", "sport": "football", "capacity": 70200, "kind": "Stadium"}, {"country": "SA", "name": "King Abdullah Sports City Stadium", "city": "Jeddah", "sport": "football", "capacity": 60241, "kind": "Stadium"}, {"country": "SA", "name": "Aramco Stadium", "city": "Dammam", "sport": "football", "capacity": 46096, "kind": "Stadium"}, {"country": "SA", "name": "Kingdom Arena", "city": "Riyadh", "sport": "football", "capacity": 27000, "kind": "Stadium"}, {"country": "SA", "name": "Prince Mohammed bin Fahd Stadium", "city": "Dammam", "sport": "football", "capacity": 25226, "kind": "Stadium"}, {"country": "SA", "name": "King Saud University Stadium", "city": "Riyadh", "sport": "football", "capacity": 25000, "kind": "Stadium"}, {"country": "SA", "name": "Kingdom Arena esports hall", "city": "Riyadh", "sport": "efootball", "capacity": 5000, "kind": "Indoor arena"}];

export const CALENDAR = [
 {
  "country": "BR",
  "title": "FIFA Women's World Cup 2027",
  "sport": "football",
  "venue": "Eight host cities",
  "dates": "24 Jun – 25 Jul 2027",
  "status": "Confirmed",
  "title_ar": "كأس العالم للسيدات 2027"
 },
 {
  "country": "BR",
  "title": "Campeonato Brasileiro Série A",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "April to December",
  "status": "Recurring",
  "title_ar": "الدوري البرازيلي الدرجة الأولى"
 },
 {
  "country": "RU",
  "title": "Russian Premier League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "July to May",
  "status": "Recurring",
  "title_ar": "الدوري الروسي الممتاز"
 },
 {
  "country": "IN",
  "title": "Indian Super League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "Across the winter",
  "status": "Recurring",
  "title_ar": "الدوري الهندي الممتاز"
 },
 {
  "country": "CN",
  "title": "Chinese Super League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "March to November",
  "status": "Recurring",
  "title_ar": "الدوري الصيني الممتاز"
 },
 {
  "country": "EG",
  "title": "Egyptian Premier League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "Autumn to summer",
  "status": "Recurring",
  "title_ar": "الدوري المصري الممتاز"
 },
 {
  "country": "ET",
  "title": "Ethiopian Premier League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "Autumn to summer",
  "status": "Recurring",
  "title_ar": "الدوري الإثيوبي الممتاز"
 },
 {
  "country": "IR",
  "title": "Persian Gulf Pro League",
  "sport": "football",
  "venue": "Nationwide",
  "dates": "August to May",
  "status": "Recurring",
  "title_ar": "دوري الخليج الفارسي للمحترفين"
 },
 {
  "country": "SA",
  "title": "AFC Asian Cup 2027",
  "sport": "football",
  "venue": "Riyadh, Jeddah, Dammam and Khobar",
  "dates": "Dates to confirm",
  "status": "Dates to confirm",
  "title_ar": "كأس آسيا 2027"
 },
 {
  "country": "SA",
  "title": "FIFA World Cup 2034",
  "sport": "football",
  "venue": "Riyadh, Jeddah, Khobar, Abha and Neom",
  "dates": "2034",
  "status": "Confirmed",
  "title_ar": "كأس العالم 2034"
 }
];

export const PROGRAMS = [
  { code: 'women', name_en: 'BIFA+ Women', name_ar: 'بيفا بلس للسيدات', summary_en: 'A development pathway for women and girls across the member nations.', summary_ar: 'مسار تطوير للنساء والفتيات في الدول الأعضاء.',
    audience_en: 'Players aged 14 and over, coaches and clubs', audience_ar: 'لاعبات من عمر 14 عامًا فأكثر، والمدربون والأندية',
    benefits_en: ['Regional talent days and trials', "Coach education for women's teams", 'Mentoring from senior internationals'], benefits_ar: ['أيام مواهب واختبارات إقليمية', 'تأهيل المدربين لفرق السيدات', 'إرشاد من لاعبات دوليات'] },
  { code: 'youth_university', name_en: 'Youth & University', name_ar: 'الشباب والجامعات', summary_en: 'Under-21 and university football, linking campuses and academies in every member nation.', summary_ar: 'كرة القدم تحت 21 عامًا والجامعات، بربط الجامعات والأكاديميات في كل دولة عضو.',
    audience_en: 'Players aged 15 to 21, schools and universities', audience_ar: 'لاعبون من 15 إلى 21 عامًا، والمدارس والجامعات',
    benefits_en: ['Inter-university festivals', 'Scholarship guidance with partner universities', 'Scouting days with member-nation clubs'], benefits_ar: ['مهرجانات بين الجامعات', 'إرشاد للمنح مع جامعات شريكة', 'أيام اكتشاف مواهب مع أندية الدول الأعضاء'] },
  { code: 'efootball', name_en: 'eFootball', name_ar: 'كرة القدم الإلكترونية', summary_en: 'A gaming community for fans who want to represent their nation without stepping on a pitch.', summary_ar: 'مجتمع ألعاب للجماهير الراغبين في تمثيل بلدانهم دون النزول إلى الملعب.',
    audience_en: 'Gamers aged 16 and over, solo or as a team of two', audience_ar: 'لاعبون من عمر 16 عامًا فأكثر، فرديًا أو ضمن فريق من اثنين',
    benefits_en: ['Online national qualifiers', 'Coaching streams from pro players', 'Arena finals with travel for qualifiers'], benefits_ar: ['تصفيات وطنية عبر الإنترنت', 'بث تدريبي من لاعبين محترفين', 'نهائيات في الصالات مع سفر للمتأهلين'] },
  { code: 'cities', name_en: 'Cities Network', name_ar: 'شبكة المدن', summary_en: 'Host cities share venues, events and visitors, and learn from each other.', summary_ar: 'تتشارك المدن المضيفة الملاعب والفعاليات والزوار وتتبادل الخبرات.',
    audience_en: 'Cities, municipalities, clubs and venue operators', audience_ar: 'المدن والبلديات والأندية ومشغلو الملاعب',
    benefits_en: ['A seat at the twice-yearly cities forum', 'Shared event calendar and venue standards', 'Twinning with a city in another region'], benefits_ar: ['مقعد في منتدى المدن نصف السنوي', 'تقويم فعاليات ومعايير ملاعب مشتركة', 'توأمة مع مدينة في منطقة أخرى'] },
  { code: 'academy_ai', name_en: 'Academy+ AI', name_ar: 'أكاديمية بلس للذكاء الاصطناعي', summary_en: 'Coach-led training supported by match and training analysis, with a personal development dashboard.', summary_ar: 'تدريب بقيادة المدربين مدعوم بتحليل المباريات والتمارين، مع لوحة تطوير شخصية.',
    audience_en: 'Registered players and their coaches', audience_ar: 'اللاعبون المسجّلون ومدربوهم',
    benefits_en: ['Baseline assessment and personal profile', 'Weekly coach plan with video review', 'Progress reports each term'], benefits_ar: ['تقييم أولي وملف شخصي', 'خطة أسبوعية من المدرب مع مراجعة بالفيديو', 'تقارير تقدّم كل فصل'] },
];

export const ROLES = [
  { code: 'volunteer', name_en: 'Volunteer', name_ar: 'متطوع', summary_en: 'Help run match days and community events in your city.', summary_ar: 'ساعد في تنظيم أيام المباريات والفعاليات المجتمعية في مدينتك.',
    audience_en: 'Students and fans aged 18 or over', audience_ar: 'الطلاب والجماهير من عمر 18 عامًا فأكثر',
    duties_en: ['Welcome fans and guide them to their seats', 'Support youth clinics and school visits', 'Help the media and operations teams on event days'], duties_ar: ['استقبال الجماهير وإرشادهم إلى مقاعدهم', 'دعم العيادات الشبابية والزيارات المدرسية', 'مساعدة فرق الإعلام والعمليات في أيام الفعاليات'],
    time_en: 'Around 6 hours a month, more in event weeks', time_ar: 'نحو 6 ساعات شهريًا، وأكثر في أسابيع الفعاليات', gets_en: 'Match-day accreditation, kit, a certificate and priority for tickets', gets_ar: 'اعتماد يوم المباراة، وطقم، وشهادة، وأولوية في التذاكر' },
  { code: 'representative', name_en: 'Representative', name_ar: 'ممثل', summary_en: 'Be the BIFA+ contact for a club, school or university.', summary_ar: 'كن جهة اتصال بيفا بلس في نادٍ أو مدرسة أو جامعة.',
    audience_en: 'Coaches, teachers and club or university staff', audience_ar: 'المدربون والمعلمون وموظفو الأندية والجامعات',
    duties_en: ['Register teams and players for BIFA+ competitions', 'Share fixtures, results and programme news locally', 'Nominate players for Academy+ AI assessments'], duties_ar: ['تسجيل الفرق واللاعبين في بطولات بيفا بلس', 'نشر المباريات والنتائج وأخبار البرامج محليًا', 'ترشيح لاعبين لتقييمات أكاديمية بلس'],
    time_en: 'Around 3 hours a week during the season', time_ar: 'نحو 3 ساعات أسبوعيًا خلال الموسم', gets_en: 'A named listing in the app, coach education places and direct access to the competitions team', gets_ar: 'إدراج باسمك في التطبيق، ومقاعد في تأهيل المدربين، وتواصل مباشر مع فريق البطولات' },
  { code: 'ambassador', name_en: 'Ambassador', name_ar: 'سفير', summary_en: 'Speak for the alliance in your country and bring people in.', summary_ar: 'مثّل التحالف في بلدك واستقطب المشاركين.',
    audience_en: 'Former players, community leaders and creators', audience_ar: 'اللاعبون السابقون وقادة المجتمع وصنّاع المحتوى',
    duties_en: ['Represent BIFA+ at events and in the media', 'Open doors to clubs, cities and sponsors', 'Mentor volunteers and representatives in your country'], duties_ar: ['تمثيل بيفا بلس في الفعاليات والإعلام', 'فتح الأبواب أمام الأندية والمدن والرعاة', 'إرشاد المتطوعين والممثلين في بلدك'],
    time_en: 'By invitation to events through the year', time_ar: 'بدعوة إلى فعاليات على مدار العام', gets_en: 'A public ambassador profile, travel to flagship events and a seat on the country advisory group', gets_ar: 'ملف سفير علني، وسفر إلى الفعاليات الكبرى، ومقعد في المجموعة الاستشارية الوطنية' },
];

export const PARTNER_TIERS = [
  { code: 'platinum', name_en: 'Platinum', name_ar: 'بلاتيني', summary_en: 'Title-level partner of the alliance', summary_ar: 'الشريك الرئيسي للتحالف', benefits_en: ['Naming rights to one competition', 'Brand on kits, venues and the app home page', 'Hospitality at every flagship event'], benefits_ar: ['حق تسمية بطولة واحدة', 'العلامة على الأطقم والملاعب والصفحة الرئيسية للتطبيق', 'ضيافة في كل فعالية كبرى'] },
  { code: 'gold', name_en: 'Gold', name_ar: 'ذهبي', summary_en: 'Lead partner of a programme', summary_ar: 'الشريك الرئيسي لبرنامج', benefits_en: ['Presenting partner of one programme, such as BIFA+ Women', 'Perimeter and digital branding at its fixtures', 'Hospitality at finals'], benefits_ar: ['شريك مقدِّم لبرنامج واحد مثل بيفا بلس للسيدات', 'إعلانات محيطية ورقمية في مبارياته', 'ضيافة في النهائيات'] },
  { code: 'silver', name_en: 'Silver', name_ar: 'فضي', summary_en: 'Supporter in one or more nations', summary_ar: 'داعم في دولة أو أكثر', benefits_en: ['Branding at fixtures in chosen countries', 'Community activations with volunteers', 'Tickets for staff and customers'], benefits_ar: ['علامة في مباريات الدول المختارة', 'أنشطة مجتمعية مع المتطوعين', 'تذاكر للموظفين والعملاء'] },
  { code: 'strategic', name_en: 'Strategic', name_ar: 'استراتيجي', summary_en: 'Technology, travel and venue partners', summary_ar: 'شركاء التقنية والسفر والملاعب', benefits_en: ['Supply a service the alliance runs on', 'Joint case studies and co-marketing', 'A seat in the partner working group'], benefits_ar: ['تقديم خدمة يعتمد عليها التحالف', 'دراسات حالة وتسويق مشترك', 'مقعد في مجموعة عمل الشركاء'] },
  { code: 'institutional', name_en: 'Institutional', name_ar: 'مؤسسي', summary_en: 'Governments, federations, cities and universities', summary_ar: 'الحكومات والاتحادات والمدن والجامعات', benefits_en: ['Co-host Bridging Events and Cities Network activity', 'Youth and university pathway agreements', 'Shared reporting on participation'], benefits_ar: ['استضافة مشتركة لفعاليات التواصل وأنشطة شبكة المدن', 'اتفاقيات مسارات الشباب والجامعات', 'تقارير مشتركة عن المشاركة'] },
  { code: 'media', name_en: 'Media', name_ar: 'إعلامي', summary_en: 'Broadcasters, publishers and creators', summary_ar: 'المذيعون والناشرون وصنّاع المحتوى', benefits_en: ['Accredited access to fixtures and players', 'Rights to highlights and behind-the-scenes content', 'Co-branded coverage of flagship events'], benefits_ar: ['وصول معتمد إلى المباريات واللاعبين', 'حقوق اللقطات المميزة ومحتوى الكواليس', 'تغطية مشتركة للفعاليات الكبرى'] },
];

export const CAUSES = [
  { code: 'youth_university', name_en: 'Youth & University', name_ar: 'الشباب والجامعات', summary_en: 'Travel and kit for under-21 and university squads.', summary_ar: 'السفر والأطقم لفرق تحت 21 عامًا والجامعات.' },
  { code: 'women', name_en: 'BIFA+ Women', name_ar: 'بيفا بلس للسيدات', summary_en: "Coaching and fixtures for the women's programme.", summary_ar: 'التدريب والمباريات لبرنامج السيدات.' },
  { code: 'scholarships', name_en: 'Academy scholarships', name_ar: 'منح الأكاديمية', summary_en: 'Places at Academy+ AI for players who could not otherwise attend.', summary_ar: 'مقاعد في أكاديمية بلس للاعبين غير القادرين على الالتحاق.' },
  { code: 'pitches', name_en: 'Community pitches', name_ar: 'الملاعب المجتمعية', summary_en: 'Repairs and floodlights for local pitches in member cities.', summary_ar: 'إصلاح الملاعب المحلية وإنارتها في مدن الدول الأعضاء.' },
];
export const DONATION_AMOUNTS_AED = [50, 100, 250, 500, 1000];

// ── Official BIFA+ profile (source: bifa.ai – About, Home and Member Countries pages, read Dec 2026) ──
export const ABOUT = {
  full_name_en: 'BRICS International Football Alliance', full_name_ar: 'التحالف الدولي لكرة القدم لدول بريكس',
  slogan_en: 'Play with Spirit. Lead with Vision.', slogan_ar: 'العب بروح، وقُد برؤية.',
  intro_en: 'BIFA+ (BIFA Plus) is an international sports and cultural initiative that connects countries of the Global South through football, education, technology, and people-to-people diplomacy. Founded by Dr. Salem Humaid Saif Al Mazini from the UAE, BIFA+ brings together 11 nations in a non-profit alliance and professional operational platform designed to host events, digital services, and youth development programs.',
  intro_ar: 'بيفا بلس مبادرة رياضية وثقافية دولية تربط دول الجنوب العالمي عبر كرة القدم والتعليم والتكنولوجيا والدبلوماسية بين الشعوب. أسسها الدكتور سالم حميد سيف المزيني من دولة الإمارات، وتجمع 11 دولة في تحالف غير ربحي ومنصة تشغيلية احترافية لاستضافة الفعاليات وتقديم الخدمات الرقمية وبرامج تطوير الشباب.',
  hq_en: 'Headquarters: Dubai, United Arab Emirates', hq_ar: 'المقر الرئيسي: دبي، الإمارات العربية المتحدة',
  figures: [
    { v: '11', en: 'Member nations', ar: 'دولة عضو' }, { v: '3.8B', en: 'Population united', ar: 'نسمة يجمعهم التحالف' },
    { v: '2024', en: 'Founded', ar: 'سنة التأسيس' }, { v: '4', en: 'Continents', ar: 'قارات' }, { v: '18', en: 'Time zones', ar: 'منطقة زمنية' }, { v: '700+', en: 'Languages spoken', ar: 'لغة' },
  ],
  mission_en: 'Building bridges between nations through the universal language of football, creating opportunities for youth, and fostering cultural understanding across the Global South.',
  mission_ar: 'بناء الجسور بين الأمم بلغة كرة القدم العالمية، وخلق الفرص للشباب، وتعزيز التفاهم الثقافي في دول الجنوب العالمي.',
  vision_en: 'To become the leading global platform for youth-driven sports and cultural cooperation across the Global South, offering a new model of international partnership based on peace, opportunity, and shared values. A world united through sport – where football becomes a symbol of peace, cooperation, and cultural exchange.',
  vision_ar: 'أن نصبح المنصة العالمية الرائدة للتعاون الرياضي والثقافي بقيادة الشباب في دول الجنوب العالمي، ونقدم نموذجًا جديدًا للشراكة الدولية قائمًا على السلام والفرص والقيم المشتركة. عالمٌ يوحّده الرياضة، تصبح فيه كرة القدم رمزًا للسلام والتعاون والتبادل الثقافي.',
  pillars: [
    { icon: '🌍', en: 'Global cooperation', ar: 'التعاون الدولي', d_en: 'International sports and cultural cooperation among Global South nations through tournaments, events and strategic partnerships.', d_ar: 'تعاون رياضي وثقافي دولي بين دول الجنوب العالمي عبر البطولات والفعاليات والشراكات الاستراتيجية.' },
    { icon: '⚽', en: 'Youth empowerment', ar: 'تمكين الشباب', d_en: 'Football programmes for universities, schools, academies and grassroots platforms to develop future leaders.', d_ar: 'برامج كرة قدم للجامعات والمدارس والأكاديميات والمنصات المجتمعية لإعداد قادة المستقبل.' },
    { icon: '💡', en: 'Digital innovation', ar: 'الابتكار الرقمي', d_en: 'AI-powered sports tech, smart health and sports commerce that change how football is played and experienced.', d_ar: 'تقنيات رياضية بالذكاء الاصطناعي والصحة الذكية والتجارة الرياضية لتغيير طريقة ممارسة كرة القدم وتجربتها.' },
    { icon: '🌟', en: 'Diversity & inclusion', ar: 'التنوع والشمول', d_en: 'Beach football, community leagues, university tournaments and regional academies that welcome players from all backgrounds.', d_ar: 'كرة القدم الشاطئية والدوريات المجتمعية وبطولات الجامعات والأكاديميات الإقليمية المفتوحة للجميع.' },
    { icon: '🏅', en: "Women's empowerment", ar: 'تمكين المرأة', d_en: 'The BIFA+ Women programme for female players and leadership roles, creating equal opportunities in football.', d_ar: 'برنامج بيفا بلس للسيدات للاعبات والأدوار القيادية، لتحقيق تكافؤ الفرص في كرة القدم.' },
    { icon: '🏙️', en: 'Cities Network', ar: 'شبكة المدن', d_en: 'Linking dynamic cities worldwide as hubs for cooperation, activation and international mixed-nationality teams.', d_ar: 'ربط المدن الحيوية حول العالم كمراكز للتعاون والأنشطة والفرق الدولية متعددة الجنسيات.' },
  ],
  initiatives: [
    { icon: '🏆', en: 'BIFA+ League', ar: 'دوري بيفا بلس', d_en: 'International club-based football league connecting the Global South', d_ar: 'دوري دولي للأندية يربط دول الجنوب العالمي' },
    { icon: '🏅', en: 'BIFA+ Women', ar: 'بيفا بلس للسيدات', d_en: "Dedicated women's football programme promoting female leadership", d_ar: 'برنامج مخصص لكرة القدم النسائية يعزز القيادة النسائية' },
    { icon: '🤖', en: 'Academy+ AI', ar: 'أكاديمية بلس للذكاء الاصطناعي', d_en: 'AI-powered training systems and smart performance analytics', d_ar: 'أنظمة تدريب بالذكاء الاصطناعي وتحليلات أداء ذكية' },
    { icon: '🎮', en: 'BIFA+ eFootball', ar: 'بيفا بلس للرياضات الإلكترونية', d_en: 'Digital gaming tournaments and virtual football experiences', d_ar: 'بطولات ألعاب رقمية وتجارب كرة قدم افتراضية' },
    { icon: '🌆', en: 'Cities Network', ar: 'شبكة المدن', d_en: 'Global network of partner cities hosting BIFA+ events', d_ar: 'شبكة عالمية من المدن الشريكة المستضيفة لفعاليات بيفا بلس' },
    { icon: '⭐', en: 'Legends Night', ar: 'ليلة الأساطير', d_en: 'Diplomatic events featuring football legends and cultural icons', d_ar: 'فعاليات دبلوماسية بمشاركة أساطير كرة القدم ورموز ثقافية' },
    { icon: '🏖️', en: 'Beach & Community', ar: 'الشاطئ والمجتمع', d_en: 'Grassroots tournaments and community engagement programmes', d_ar: 'بطولات مجتمعية وبرامج للتفاعل مع المجتمع' },
    { icon: '🤝', en: 'Partnerships', ar: 'الشراكات', d_en: 'Strategic alliances with governments, clubs and organisations', d_ar: 'تحالفات استراتيجية مع الحكومات والأندية والمؤسسات' },
  ],
  founder: {
    name_en: 'Dr. Salem Humaid Saif Al Mazini', name_ar: 'الدكتور سالم حميد سيف المزيني', title_en: 'Founder & President, BIFA & BIFA+', title_ar: 'المؤسس والرئيس، بيفا وبيفا بلس',
    quote_en: "We're not just playing a game. We're building the future.", quote_ar: 'نحن لا نلعب مباراة فحسب، بل نبني المستقبل.',
    bio_en: 'A leader in modern sports diplomacy based in Dubai, and the architect of an international movement that unites youth through football, culture and education. Under his leadership BIFA+ has grown into an independent, decentralised platform fostering development, peace and social inclusion among countries of the Global South.',
    bio_ar: 'قائد في الدبلوماسية الرياضية الحديثة مقيم في دبي، ومهندس حركة دولية توحّد الشباب عبر كرة القدم والثقافة والتعليم. وتحت قيادته أصبحت بيفا بلس منصة مستقلة لامركزية تعزز التنمية والسلام والاندماج الاجتماعي بين دول الجنوب العالمي.',
  },
  milestones: [
    { date: '2024', en: 'BIFA founded in Dubai by Dr. Salem Humaid Saif Al Mazini', ar: 'تأسيس بيفا في دبي على يد الدكتور سالم حميد سيف المزيني' },
    { date: '2025-04-30', en: 'Authorization agreement signed for official representation in China', ar: 'توقيع اتفاقية تفويض للتمثيل الرسمي في الصين' },
    { date: '2025-11-28', en: 'Inaugural Council Meeting at the UAE headquarters, with official representatives from China', ar: 'عقد أول اجتماع للمجلس في المقر الرئيسي بالإمارات بحضور ممثلين رسميين من الصين' },
  ],
  source: 'https://bifa.ai/about/',
};

// Country profiles published by BIFA+ (bifa.ai/member-countries). Other nations show their alliance data only.
export const COUNTRY_PROFILES = {
  AE: { tagline_en: 'Headquarters of BIFA – football powerhouse of the Middle East', tagline_ar: 'مقر بيفا – قوة كروية في الشرق الأوسط',
    facts: [['9.5M', 'Population', 'السكان'], ['14', 'Pro league clubs', 'أندية دوري المحترفين'], ['42K', 'Largest stadium', 'أكبر ملعب'], ['1971', 'FA established', 'تأسيس الاتحاد']],
    honours: [['FIFA World Cup', '1990'], ['AFC Asian Cup runner-up', '1996'], ['Arabian Gulf Cup winner', '2007, 2013'], ['AFC Asian Cup 3rd place', '2015']],
    role_en: 'As the host country of BIFA headquarters, the UAE plays a central role in developing the alliance. Dubai serves as its administrative centre, logistics hub and financial centre, and the UAE\'s location between Europe, Asia and Africa makes it an ideal place to unite football traditions from different continents.',
    role_ar: 'بصفتها الدولة المضيفة لمقر بيفا، تؤدي الإمارات دورًا محوريًا في تطوير التحالف؛ فدبي هي مركزه الإداري واللوجستي والمالي، وموقع الدولة بين أوروبا وآسيا وأفريقيا يجعلها المكان المثالي لتوحيد تقاليد كرة القدم من قارات مختلفة.',
    league_en: 'ADNOC Pro League – founded in 1973, 14 clubs; Al Ain hold the record with 14 titles.', league_ar: 'دوري أدنوك للمحترفين – تأسس عام 1973 ويضم 14 ناديًا، ويحمل العين الرقم القياسي بـ14 لقبًا.' },
  RU: { tagline_en: 'Football powerhouse with rich heritage', tagline_ar: 'قوة كروية ذات تاريخ عريق',
    facts: [['146M', 'Population', 'السكان'], ['16', 'RPL clubs', 'أندية الدوري الممتاز'], ['81K', 'Luzhniki capacity', 'سعة لوجنيكي']],
    honours: [['European Championship (USSR)', '1960'], ['Euro bronze', '2008'], ['World Cup quarter-finals', '2018'], ['Olympic gold (USSR)', '1956, 1988']],
    role_en: 'One of the founding members of BRICS. In 2024 Kazan hosted the BRICS Sports Games with over 3,000 athletes from 90 countries. Russia sees BIFA as a way to strengthen friendly ties between BRICS nations through football, built on equality and mutual respect.',
    role_ar: 'من الأعضاء المؤسسين لبريكس، واستضافت قازان عام 2024 ألعاب بريكس الرياضية بمشاركة أكثر من 3000 رياضي من 90 دولة. وترى روسيا في بيفا وسيلة لتعزيز روابط الصداقة بين دول بريكس عبر كرة القدم على أساس المساواة والاحترام المتبادل.',
    league_en: 'Russian Premier League – founded 2001, 16 clubs; Zenit are record champions.', league_ar: 'الدوري الروسي الممتاز – تأسس عام 2001 ويضم 16 ناديًا، وزينيت صاحب الرقم القياسي.' },
  CN: { tagline_en: 'Rising force in world football', tagline_ar: 'قوة صاعدة في كرة القدم العالمية',
    facts: [['1.4B', 'Population', 'السكان'], ['16', 'CSL clubs', 'أندية الدوري الممتاز'], ['80K', 'Largest stadium', 'أكبر ملعب'], ['1924', 'CFA founded', 'تأسيس الاتحاد']],
    honours: [['FIFA World Cup', '2002'], ['AFC Asian Cup runner-up', '1984, 2004'], ['EAFF East Asian Cup', '2005, 2010'], ['Asian Games gold', '1994']],
    role_en: 'A founding member of BRICS that sees football as a tool for international cooperation. China\'s vision for BIFA includes new international tournaments and youth football exchanges. BIFA signed an authorization agreement for official representation in China in April 2025.',
    role_ar: 'عضو مؤسس في بريكس يرى في كرة القدم أداة للتعاون الدولي، وتشمل رؤيته لبيفا بطولات دولية جديدة وتبادلًا لكرة القدم الشبابية. ووقّعت بيفا في أبريل 2025 اتفاقية تفويض للتمثيل الرسمي في الصين.',
    league_en: 'Chinese Super League – founded 2004, 16 clubs; Guangzhou FC hold the record with 8 titles.', league_ar: 'الدوري الصيني الممتاز – تأسس عام 2004 ويضم 16 ناديًا، ويحمل قوانغتشو الرقم القياسي بـ8 ألقاب.' },
};

// ── From the BIFA press article "BIFA has shot the door to multi-dimensional cooperation with the ball of unity" (2025) ──
ABOUT.role_en = 'Headquartered in Dubai, BIFA is the core promoter of the BRICS+ International Football Cup and League. As the international governing body of the event, it is responsible for the rules, regulations and overall structure of the tournament, ensuring it runs to a common standard.';
ABOUT.role_ar = 'يقع مقر بيفا في دبي، وهي المحرّك الأساسي لكأس ودوري بريكس+ الدولي لكرة القدم. وبصفتها الهيئة الدولية المنظِّمة للحدث، تتولى وضع القواعد واللوائح والهيكل العام للبطولة لضمان سيرها وفق معايير موحّدة.';
ABOUT.origin_en = 'At the 2024 BRICS Summit in Kazan, Russia, China, Russia, Brazil, the United Arab Emirates, South Africa and other countries jointly proposed the establishment of the BRICS International Football Alliance.';
ABOUT.origin_ar = 'خلال قمة بريكس 2024 في قازان بروسيا، اقترحت الصين وروسيا والبرازيل والإمارات وجنوب أفريقيا ودول أخرى بشكل مشترك تأسيس التحالف الدولي لكرة القدم لدول بريكس.';
ABOUT.founder.quote2_en = 'Football is a universal language that transcends national borders.';
ABOUT.founder.quote2_ar = 'كرة القدم لغة عالمية تتجاوز الحدود الوطنية.';
ABOUT.dimensions = [
  { icon: '⚽', en: 'Sport', ar: 'الرياضة', d_en: 'Reshape the international football landscape: balanced competition levels and a diversified competition system.', d_ar: 'إعادة تشكيل المشهد الكروي الدولي عبر مستويات تنافس متوازنة ومنظومة بطولات متنوعة.' },
  { icon: '🤝', en: 'Culture', ar: 'الثقافة', d_en: 'Football as a bridge between civilisations, building a shared sense that "we all belong to BRICS".', d_ar: 'كرة القدم جسر بين الحضارات لبناء شعور مشترك بأننا "جميعًا ننتمي إلى بريكس".' },
  { icon: '❤️', en: 'Health', ar: 'الصحة', d_en: 'From the arena to everyone: national fitness and public health cooperation.', d_ar: 'من الملعب إلى الجميع: اللياقة الوطنية والتعاون في الصحة العامة.' },
  { icon: '📈', en: 'Economy', ar: 'الاقتصاد', d_en: 'Unlock the football industry chain and regional economic links.', d_ar: 'إطلاق إمكانات صناعة كرة القدم وتعزيز الروابط الاقتصادية الإقليمية.' },
  { icon: '🛰️', en: 'Digital technology', ar: 'التكنولوجيا الرقمية', d_en: 'Empower events with 5G, AI and VR and build a smart digital sports ecosystem.', d_ar: 'تمكين الفعاليات بتقنيات الجيل الخامس والذكاء الاصطناعي والواقع الافتراضي وبناء منظومة رياضية رقمية ذكية.' },
];
ABOUT.milestones = [
  { date: '2024', en: 'BIFA founded, headquartered in Dubai, by Dr. Salem Humaid Saif Al Mazini', ar: 'تأسيس بيفا ومقرها دبي على يد الدكتور سالم حميد سيف المزيني' },
  { date: '2024-10-18', en: 'Three MoUs signed: International Alliance of BRICS Strategic Projects, BRICS International Sports Center and the BRICS mind games federation', ar: 'توقيع ثلاث مذكرات تفاهم مع التحالف الدولي لمشاريع بريكس الاستراتيجية ومركز بريكس الرياضي الدولي واتحاد ألعاب الذكاء لدول بريكس' },
  { date: '2024-10', en: 'Establishment of BIFA jointly proposed at the BRICS Summit in Kazan, Russia', ar: 'اقتراح مشترك لتأسيس بيفا خلال قمة بريكس في قازان بروسيا' },
  { date: '2025-04-30', en: 'Ms. Wang Min authorised as official representative for the China region, preparing the China office', ar: 'تفويض السيدة وانغ مين ممثلةً رسمية لمنطقة الصين والتحضير لمكتب الصين' },
  { date: '2025', en: 'BRICS Memorandum of Understanding on Sports and Sports Culture Cooperation signed in Brasília', ar: 'توقيع مذكرة تفاهم بريكس للتعاون في الرياضة والثقافة الرياضية في برازيليا' },
  { date: '2025-07', en: 'BIFA President travels to the 17th BRICS Summit in Rio de Janeiro', ar: 'رئيس بيفا يتوجه إلى قمة بريكس السابعة عشرة في ريو دي جانيرو' },
  { date: '2025-11-28', en: 'Inaugural Council Meeting at the UAE headquarters, with official representatives from China', ar: 'عقد أول اجتماع للمجلس في المقر الرئيسي بالإمارات بحضور ممثلين رسميين من الصين' },
];

// Partners & affiliations named in BIFA's own materials.
export const AFFILIATIONS = [
  { code: 'iabsp', logo: '/img/partners/brics-international-alliance.png', name_en: 'International Alliance of BRICS Strategic Projects', name_ar: 'التحالف الدولي لمشاريع بريكس الاستراتيجية', logo_label: 'BRICS International Alliance',
    d_en: 'MoU signed with BIFA on 18 October 2024. The Alliance marked its 5th anniversary in Moscow in April 2021 with the launch of the International Federation of BRICS Intellectual Games.', d_ar: 'وقّع مذكرة تفاهم مع بيفا في 18 أكتوبر 2024، واحتفل بذكراه الخامسة في موسكو في أبريل 2021 بإطلاق الاتحاد الدولي للألعاب الذهنية لدول بريكس.' },
  { code: 'bisc', name_en: 'BRICS International Sports Center', name_ar: 'مركز بريكس الرياضي الدولي', d_en: 'MoU signed with BIFA on 18 October 2024.', d_ar: 'وقّع مذكرة تفاهم مع بيفا في 18 أكتوبر 2024.' },
  { code: 'mfii', name_en: 'International Federation of BRICS Intellectual Games', name_ar: 'الاتحاد الدولي للألعاب الذهنية لدول بريكس', url: 'https://www.MFIIBRICS.org',
    d_en: 'MoU signed with BIFA on 18 October 2024, followed by a strategic cooperation agreement with its President, Alexander Savoysky.', d_ar: 'وقّع مذكرة تفاهم مع بيفا في 18 أكتوبر 2024، تلتها اتفاقية تعاون استراتيجي مع رئيسه ألكسندر سافويسكي.' },
  { code: 'bacr', name_en: 'BRICS Alliance Committee of Russia', name_ar: 'لجنة تحالف بريكس في روسيا', d_en: 'Strategic cooperation agreement signed with Chairperson Larissa Zeliantsova.', d_ar: 'توقيع اتفاقية تعاون استراتيجي مع رئيسة اللجنة لاريسا زيليانتسوفا.' },
];

// Partner federation profile (from its English/Russian presentations).
export const MFII = {
  founded_en: 'Founding meeting held on 21 December 2020; registered in the Russian Federation on 15 February 2021.', founded_ar: 'عُقد الاجتماع التأسيسي في 21 ديسمبر 2020، وسُجّل الاتحاد في روسيا الاتحادية في 15 فبراير 2021.',
  mission_en: 'Promotes a socially oriented way of thinking among young people and gives everyone equal opportunities to sharpen their minds through online and offline tournaments and championships.', mission_ar: 'يعزز التفكير ذا التوجه الاجتماعي لدى الشباب ويمنح الجميع فرصًا متساوية لتنمية قدراتهم الذهنية عبر البطولات الإلكترونية والحضورية.',
  games: [['Fatum', 'فاتوم', 'RU'], ['Tavreli', 'تافريلي', 'RU'], ['Chess', 'الشطرنج', 'IN'], ['Pachisi', 'باتشيسي', 'IN'], ['Weiqi', 'وي تشي', 'CN'], ['Xiangqi', 'شيانغ تشي', 'CN'], ['Draughts', 'الداما', 'BR'], ['Checkers', 'الداما الإنجليزية', 'ZA']],
  award_en: 'Initiator of the annual national award "Best Intellectual Game of the Year" for new games created in BRICS countries.', award_ar: 'صاحب مبادرة الجائزة السنوية "أفضل لعبة ذهنية للعام" للألعاب الجديدة المبتكرة في دول بريكس.',
  championships_en: 'International championships are held exclusively in BRICS countries, and the World Championship in the country chairing BRICS.', championships_ar: 'تُقام البطولات الدولية حصريًا في دول بريكس، وبطولة العالم في الدولة التي ترأس بريكس.',
  premiere: { date: '2021-04-13', place: 'Radisson Collection Hotel, Moscow',
    en: 'World premiere of the intellectual sports game "Fatum" and its first training tournament, with eight FIDE grandmasters from eight federal districts of Russia.', ar: 'العرض العالمي الأول للعبة الذهنية الرياضية "فاتوم" وبطولتها التدريبية الأولى بمشاركة ثمانية أساتذة كبار من الاتحاد الدولي للشطرنج من ثماني مقاطعات فيدرالية روسية.',
    podium: [['Pavel Ponkratov', 'gold'], ['Nikita Petrov', 'silver'], ['Ernesto Inarkiev', 'bronze']],
    guests_en: "Guests of honour included Russia's BRICS Sherpa S.A. Ryabkov, the ambassadors of Brazil, India, Qatar and Indonesia, and world chess champion Anatoly Karpov.", guests_ar: 'ضمّ ضيوف الشرف شيربا روسيا في بريكس سيرغي ريابكوف، وسفراء البرازيل والهند وقطر وإندونيسيا، وبطل العالم في الشطرنج أناتولي كاربوف.' },
  links: ['https://www.MFIIBRICS.org', 'https://www.TheFatum.com'],
};


// Partner profile: BRICS Sport.
export const BRICS_SPORT = {
  name_en: 'BRICS Sport', name_ar: 'بريكس سبورت', url: 'https://brics-sport.ru/', email: 'info@brics-sport.ru',
  tagline_en: 'Sport as a meeting point', tagline_ar: 'الرياضة نقطة لقاء',
  intro_en: 'BRICS Sport is the sports centre of the International Alliance of BRICS Strategic Projects and a regional branch of the World Sports Alliance (WSA). It brings BRICS, SCO, CIS and friendly countries together through competitions, tournaments and festivals – and makes room for national sports alongside global ones, treating each country\'s traditional games as part of its cultural heritage. The organisation reports representative offices in 75 countries.',
  intro_ar: 'بريكس سبورت هو المركز الرياضي للتحالف الدولي لمشاريع بريكس الاستراتيجية وفرعٌ إقليمي للتحالف الرياضي العالمي (WSA). يجمع دول بريكس ومنظمة شنغهاي للتعاون ورابطة الدول المستقلة والدول الصديقة عبر المسابقات والبطولات والمهرجانات، ويفسح المجال للرياضات الوطنية إلى جانب الرياضات العالمية باعتبار الألعاب التقليدية لكل بلد جزءًا من تراثه الثقافي. وتفيد المنظمة بأن لها مكاتب تمثيلية في 75 دولة.',
  games_en: 'BRICS Sport is developing an annual multi-sport BRICS Games under the proposed motto "Perfection". The draft summer programme lists around 40 disciplines – from athletics, football, judo and taekwondo to cricket, kabaddi and lapta – and a winter programme covers ice hockey, biathlon, figure skating, snowboard and more. The format is still a proposal; dates and host city for 2026 have not yet been announced.',
  games_ar: 'يعمل بريكس سبورت على تنظيم دورة ألعاب بريكس السنوية متعددة الرياضات تحت شعار مقترح هو "الكمال". ويضم البرنامج الصيفي المقترح نحو 40 رياضة، من ألعاب القوى وكرة القدم والجودو والتايكوندو إلى الكريكيت والكابادي واللابتا، فيما يشمل البرنامج الشتوي هوكي الجليد والبياثلون والتزلج الفني والتزلج على الألواح وغيرها. ولا يزال النظام مقترحًا، ولم يُعلن بعد عن موعد دورة 2026 أو المدينة المستضيفة.',
  news: { date: '2026-09-21', date_end: '2026-09-24',
    title_en: 'World Hapkido Championship 2026 – Cholpon-Ata, Kyrgyzstan', title_ar: 'بطولة العالم للهابكيدو 2026 – تشولبون آتا، قيرغيزستان',
    body_en: 'The Gazprom Sports Arena on the shores of Lake Issyk-Kul welcomed nearly 400 athletes from 20 countries on four continents for four days of competition. The National Hapkido Federation of Kyrgyzstan hosted the event under the World Federation for Sport Hapkido, with support from BRICS Sport and WSA.',
    body_ar: 'استقبلت صالة غازبروم الرياضية على ضفاف بحيرة إيسيك كول نحو 400 رياضي من 20 دولة في أربع قارات على مدى أربعة أيام من المنافسات. واستضاف الاتحاد الوطني للهابكيدو في قيرغيزستان الحدث تحت مظلة الاتحاد العالمي للهابكيدو الرياضي، وبدعم من بريكس سبورت والتحالف الرياضي العالمي.' },
  countries: [['BR', 'Brazil', 'البرازيل'], ['RU', 'Russia', 'روسيا'], ['IN', 'India', 'الهند'], ['CN', 'China', 'الصين'], ['ZA', 'South Africa', 'جنوب أفريقيا'], ['SA', 'Saudi Arabia', 'السعودية'], ['AE', 'UAE', 'الإمارات'], ['EG', 'Egypt', 'مصر'], ['IR', 'Iran', 'إيران'], ['UZ', 'Uzbekistan', 'أوزبكستان'], ['KZ', 'Kazakhstan', 'كازاخستان'], ['KG', 'Kyrgyzstan', 'قيرغيزستان'], ['RS', 'Serbia', 'صربيا'], ['QA', 'Qatar', 'قطر'], ['MY', 'Malaysia', 'ماليزيا'], ['BH', 'Bahrain', 'البحرين']],
  partners_en: 'The BRICS Sport network includes clubs such as Rubin Kazan, Ak Bars, FC Ural and Red Star Belgrade; the KHL and Russia\'s National Mini-Football League; taekwondo, fitness-running and regbol federations; and a newly launched BRICS futsal league.',
  partners_ar: 'تضم شبكة بريكس سبورت أندية مثل روبين قازان وآك بارس وأورال والنجم الأحمر بلغراد، ودوري الهوكي القاري (KHL) ودوري كرة الصالات الوطني الروسي، واتحادات التايكوندو والجري اللياقي والريغبول، إضافة إلى دوري بريكس لكرة الصالات الذي أُطلق حديثًا.',
  cta_en: 'Want to compete, host an event or partner up? Contact BRICS Sport – and follow BIFA Plus for news on upcoming BRICS tournaments.',
  cta_ar: 'هل ترغب في المشاركة أو استضافة فعالية أو عقد شراكة؟ تواصل مع بريكس سبورت، وتابع بيفا بلس لمعرفة أخبار بطولات بريكس القادمة.',
};

// ── BRICS Sport: extended profile (Dec 2026) ──
Object.assign(BRICS_SPORT, {
  motto: 'Per lusum ad progressionem', motto_en: 'Through play, to progress', motto_ar: 'باللعب نحو التقدّم',
  more_countries: [['BY', 'Belarus', 'بيلاروس'], ['AR', 'Argentina', 'الأرجنتين'], ['CO', 'Colombia', 'كولومبيا'], ['IQ', 'Iraq', 'العراق'], ['TH', 'Thailand', 'تايلاند'], ['KW', 'Kuwait', 'الكويت'], ['DZ', 'Algeria', 'الجزائر'], ['MA', 'Morocco', 'المغرب'], ['MN', 'Mongolia', 'منغوليا'], ['OM', 'Oman', 'عُمان'], ['PK', 'Pakistan', 'باكستان'], ['TR', 'Türkiye', 'تركيا'], ['LB', 'Lebanon', 'لبنان'], ['TM', 'Turkmenistan', 'تركمانستان']],
  departments: [
    ['⚽', 'Football & futsal', 'كرة القدم وكرة الصالات'],
    ['🥋', 'Combat sports', 'الرياضات القتالية'],
    ['🤸', 'Aerial gymnastics', 'الجمباز الهوائي'],
    ['⛸️', 'Figure skating', 'التزلج الفني على الجليد'],
  ],
  track_en: 'Tournaments already staged span football, futsal, handball and combat sports, and a BRICS futsal league is up and running.',
  track_ar: 'شملت البطولات المنظّمة حتى الآن كرة القدم وكرة الصالات وكرة اليد والرياضات القتالية، كما انطلق دوري بريكس لكرة الصالات.',
  games_more: {
    selection_en: 'Athletes are selected by their national committees and federations, which are responsible for supporting them and sending them to the Games.',
    selection_ar: 'تختار اللجان الوطنية والاتحادات الرياضيين، وتتولى دعمهم وإرسالهم إلى الألعاب.',
    culture_en: 'The Games are planned as more than sport: alongside the competitions, each country would bring exhibitions, traditional food, films, art, theatre and music evenings.',
    culture_ar: 'صُمّمت الألعاب لتكون أكثر من رياضة: فإلى جانب المنافسات، يقدّم كل بلد معارض ومأكولات تقليدية وأفلامًا وفنونًا ومسرحًا وأمسيات موسيقية.',
    format_en: [
      ['Team showcase', 'A short video introducing each team, its country, emblem, mascot and motto.'],
      ['Physical excellence', 'Teams show athleticism and original skills with creativity and style.'],
      ['Artistic mastery', 'Contests that reward imagination and artistic performance.'],
      ['New games lab', 'Each team invents and demonstrates a new sport or game, from phygital formats to national disciplines.'],
    ],
    format_ar: [
      ['تعريف الفريق', 'فيديو قصير يعرّف بكل فريق وبلده وشعاره وتميمته وشعاره اللفظي.'],
      ['التميّز البدني', 'تستعرض الفرق لياقتها ومهاراتها الأصيلة بإبداع وأناقة.'],
      ['الإتقان الفني', 'مسابقات تكافئ الخيال والأداء الفني.'],
      ['مختبر الألعاب الجديدة', 'يبتكر كل فريق رياضة أو لعبة جديدة ويعرضها، من الصيغ الرقمية-البدنية إلى الرياضات الوطنية.'],
    ],
    awards: [['Fair play & noble conduct', 'السلوك الرياضي النبيل'], ['Physical excellence', 'التميّز البدني'], ['Artistic mastery', 'الإتقان الفني'], ['Creativity & invention', 'الإبداع والابتكار'], ['Team spirit', 'روح الفريق'], ['Courage & determination', 'الشجاعة والعزيمة'], ['Humour & optimism', 'المرح والتفاؤل'], ['Style & design', 'الأناقة والتصميم']],
    national_en: 'National sports on the draft programme include kabaddi, lapta, cricket, tai chi, regbol, plastun all-round, belt wrestling and Zhang Sanati.',
    national_ar: 'تشمل الرياضات الوطنية في البرنامج المقترح الكابادي واللابتا والكريكيت والتاي تشي والريغبول والمسابقة المركّبة "بلاستون" والمصارعة بالأحزمة و"جانغ سانعتي".',
  },
  agreements: [
    { date: '2026-10-26', status: 'documented', logo: '/img/partners/kase-ha-union.jpg', name_en: 'World Karate-Do Shotokan Ryu Kase Ha Union', name_ar: 'الاتحاد العالمي لكاراتيه دو شوتوكان ريو كاسي ها', url: 'https://kasehaworld.com/',
      en: 'Memoranda of cooperation with the World Sports Alliance and BRICS Sport: a shared international competition calendar, exchange of tournament know-how, Shotokan Kase Ha karate in BRICS countries, youth development and referee training. First joint events to be announced.',
      ar: 'مذكرات تعاون مع التحالف الرياضي العالمي وبريكس سبورت: تقويم مشترك للمنافسات الدولية، وتبادل الخبرات في تنظيم البطولات، ونشر كاراتيه شوتوكان كاسي ها في دول بريكس، وتطوير فئات الناشئين وتأهيل الحكّام. يُعلن عن أولى الفعاليات المشتركة لاحقًا.' },
    { date: '2026-08-21', status: 'documented', name_en: 'International Shinshidokan-Kai Organization (ISKO)', name_ar: 'المنظمة الدولية لشينشيدوكان-كاي', url: 'https://www.shinshidokan.com/',
      en: 'Strategic cooperation agreement with the World Sports Alliance and BRICS Sport, led on the ISKO side by its President, Kancho Shahzada Saleem: international Shinshidokan tournaments, joint training camps and seminars, education for coaches and referees, and sports-diplomacy projects.',
      ar: 'اتفاقية تعاون استراتيجي مع التحالف الرياضي العالمي وبريكس سبورت، يقودها من جانب المنظمة رئيسها كانتشو شاهزادا سليم: بطولات دولية في شينشيدوكان، ومعسكرات تدريب وندوات مشتركة، وبرامج تعليمية للمدربين والحكّام، ومشاريع في الدبلوماسية الرياضية.',
      quote_en: 'An opportunity to unite the efforts of the best specialists, create conditions for the growth of young talent, and convey the philosophy of our martial arts to a wider audience.', quote_ar: 'فرصة لتوحيد جهود أفضل المختصين، وتهيئة الظروف لنمو المواهب الشابة، وإيصال فلسفة فنوننا القتالية إلى جمهور أوسع.', quote_by: 'Kancho Shahzada Saleem' },
  ],
  ambassadors: [
    { cc: 'RU', photo: '/img/people/dmitry-sautin.jpg', name_en: 'Dmitry Sautin', name_ar: 'دميتري ساوتين', en: 'Diver, two-time Olympic champion – the only diver with eight Olympic medals. Ambassador.', ar: 'غطّاس وبطل أولمبي مرتين، وهو الغطّاس الوحيد الحاصل على ثماني ميداليات أولمبية. سفير.' },
    { cc: 'RU', photo: '/img/people/maxim-petrov.jpg', name_en: 'Maxim Petrov', name_ar: 'مكسيم بيتروف', en: 'Vice President of the Sports Center; director for ice hockey development in BRICS countries.', ar: 'نائب رئيس المركز الرياضي؛ مدير تطوير هوكي الجليد في دول بريكس.' },
    { cc: 'RS', photo: '/img/people/rajko-baltic.jpg', name_en: 'Rajko Baltić', name_ar: 'رايكو بالتيتش', en: 'Vice President of the Wrestling Federation of Serbia and director of the Partizan club; awarded the Ivan Poddubny medal for his contribution to Greco-Roman wrestling.', ar: 'نائب رئيس اتحاد المصارعة في صربيا ومدير نادي بارتيزان؛ حائز ميدالية إيفان بودوبني لإسهامه في المصارعة اليونانية الرومانية.' },
    { cc: 'NG', photo: '/img/people/uduak-moriera.jpg', name_en: 'Uduak Daniel Moriera', name_ar: 'أودواك دانيال موريرا', en: 'Football player ambassador.', ar: 'سفير لاعبي كرة القدم.' },
    { cc: 'NG', photo: '/img/people/valentine-moriera.jpg', name_en: 'Moriera Valentine David', name_ar: 'موريرا فالنتاين ديفيد', en: 'Football player ambassador.', ar: 'سفير لاعبي كرة القدم.' },
    { cc: 'CM', photo: '/img/people/nonga-cedric.jpg', name_en: 'Nonga Cédric', name_ar: 'نونغا سيدريك', en: 'Football player ambassador.', ar: 'سفير لاعبي كرة القدم.' },
    { cc: 'CM', photo: '/img/people/yvant-kesseng.jpg', name_en: 'Yvant Kesseng', name_ar: 'إيفانت كيسينغ', en: 'Football coach ambassador.', ar: 'سفير مدربي كرة القدم.' },
    { cc: 'CM', photo: '/img/people/sheryl-ndolo.jpg', name_en: 'Sheryl Ndolo', name_ar: 'شيريل ندولو', en: 'Ambassador for women footballers in Africa.', ar: 'سفيرة لاعبات كرة القدم في أفريقيا.' },
    { cc: 'CM', photo: '/img/people/ngo-djob-deborah.jpg', name_en: 'Ngo Djob Jeanne Deborah', name_ar: 'نغو دجوب جين ديبورا', en: 'Administrative ambassador.', ar: 'سفيرة إدارية.' },
    { cc: 'CM', photo: '/img/people/marie-ampbile.jpg', name_en: 'Ampbile Marie Paulette', name_ar: 'أمبيلي ماري بوليت', en: 'Ambassador for African students in Russia.', ar: 'سفيرة الطلاب الأفارقة في روسيا.' },
  ],
  past: [
    { date: '2025-04-19', en: 'Russian Aerial Gymnastics Championship – Zhavoronki sports complex, Moscow region', ar: 'بطولة روسيا للجمباز الهوائي – المجمع الرياضي "جافورونكي"، منطقة موسكو' },
    { date: null, en: 'AERIAL FEST – national aerial gymnastics festival, Palace on the Yauza, Moscow (2–4 May)', ar: 'مهرجان AERIAL FEST الوطني للجمباز الهوائي – قصر ياوزا، موسكو (2–4 مايو)' },
    { date: null, en: 'Russian GTF Taekwondo Championship and junior championship', ar: 'بطولة روسيا للتايكوندو GTF وبطولة الناشئين' },
    { date: null, en: 'National Mini-Football League New Year Cup 2025', ar: 'كأس رأس السنة 2025 للدوري الوطني لكرة القدم المصغّرة' },
    { date: null, en: 'International futsal tournament – National Mini-Football League Final 2024', ar: 'البطولة الدولية لكرة الصالات – نهائي الدوري الوطني لكرة القدم المصغّرة 2024' },
  ],
  gallery: [
    { src: '/img/events/hapkido-2026-1.jpg', en: 'Medal ceremony, World Hapkido Championship 2026', ar: 'مراسم التتويج، بطولة العالم للهابكيدو 2026' },
    { src: '/img/events/hapkido-2026-2.jpg', en: 'Podium with national flags, Cholpon-Ata', ar: 'منصة التتويج مع الأعلام الوطنية، تشولبون آتا' },
    { src: '/img/events/hapkido-2026-3.jpg', en: 'A national delegation at the Gazprom Sports Arena', ar: 'وفد وطني في صالة غازبروم الرياضية' },
    { src: '/img/events/hapkido-2026-4.jpg', en: 'Medallists at the championship', ar: 'الفائزون بالميداليات في البطولة' },
  ],
});
