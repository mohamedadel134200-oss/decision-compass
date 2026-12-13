/* Bundles 1-3 apply layer (staging). Renders new sections AR/EN; other languages
   show English labelled as unreviewed draft. Existing sections/languages untouched.
   Honesty: asking-price basis, indicative only, no government data, no tax estimation
   in government section, rent never derived from sale, no invented FRA articles. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lang=()=>(typeof currentLang!=='undefined'?currentLang:'ar');
const isAr=()=>lang()==='ar';
const L=(ar,en)=>dcFillNums(isAr()?ar:en);
/* D254: the government / independent-rent / professional-standards sections
   are Arabic/English; in the other six languages the English draft is shown
   and this disclosure itself is written in the chosen language. Headings and
   primary result labels below are translated; the body is not claimed to be. */
const L8=(ar,en,fr,ru,zh,ja,ko,de)=>dcFillNums({ar,en,fr,ru,zh,ja,ko,de}[lang()]||en);
/* D458: displayed data numbers are injected from data.json/model.json at
   render time via %%TOKEN%% placeholders in the strings below, so a data
   refresh updates every figure. Static facts (law numbers, dates, method
   thresholds) stay literal and are documented in the D458 report. */
function dcFillNums(str){
 if(typeof str!=='string'||str.indexOf('%%')<0)return str;
 const D=(typeof DATA!=='undefined'&&DATA)?DATA:null;
 const M=(typeof MODEL!=='undefined'&&MODEL)?MODEL:null;
 const k=(D&&D.kpis)||{};
 const num=v=>(v===null||v===undefined||!isFinite(Number(v)))?'—':Math.round(Number(v)).toLocaleString('en-US');
 const pct2=v=>(v===null||v===undefined||!isFinite(Number(v)))?'—':Number(v).toFixed(2);
 const seg=(D&&D.bundle&&Array.isArray(D.bundle.rent_segments))?D.bundle.rent_segments:[];
 const zones=(D&&Array.isArray(D.rent_zones))?D.rent_zones:[];
 let valid=null,segGovs=null;
 try{const meta=(typeof RENT_META!=='undefined'&&Array.isArray(RENT_META))?RENT_META:null;
  if(meta){valid=meta.filter(m=>m&&m[4]).length;
   segGovs=new Set(meta.filter(m=>m&&m[4]).map(m=>m[0])).size;}}catch(e){}
 const land=(D&&Array.isArray(D.land))?D.land:[];
 const rentMed=seg.find(r=>r&&r.location==='Cairo - New Cairo');
 const rentAvg=seg.find(r=>r&&r.location==='New Cairo - city centre'&&String(r.rooms)==='3');
 const tc=(D&&D.type_counts&&D.type_counts.counts)||{};
 const tcVals=Object.values(tc);
 const sumObj=o=>o?Object.values(o).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0):null;
 const map={
  LISTINGS:num(k.listings),CITIES:num(k.cities),PORTALS:num(k.portals),COMPOUNDS:num(k.compounds),
  LATEST_MONTH:k.latest_month||'—',LATEST_N:num(k.latest_n),
  MAPE_R:pct2(M&&M.metrics&&M.metrics.random&&M.metrics.random.mape),
  MAPE_C:pct2(M&&M.metrics&&M.metrics.compound_holdout&&M.metrics.compound_holdout.mape),
  Q:pct2(M&&isFinite(Number(M.range_relative_q))?Number(M.range_relative_q)*100:null),
  GIZA_N:num(D&&D.options&&D.options.Giza&&D.options.Giza.n),
  LAND_N:num(land.length),
  LAND_OFF:num(land.filter(x=>x&&x.tenure_or_basis==='official_offering').length),
  LAND_IND:num(land.filter(x=>x&&x.use_type==='industrial').length),
  RENT_MED:num(rentMed&&rentMed.median),RENT_AVG:num(rentAvg&&rentAvg.median),
  RENT_SEG:num(seg.length),RENT_ZONES:num(zones.length),
  RENT_VALID:num(valid),RENT_EXCL:num(valid===null?null:seg.length-valid),
  RENT_GOVS:num(D&&Array.isArray(D.governorates)?D.governorates.length:null),
  RENT_SEG_GOVS:num(segGovs),
  GEO_GOV:num(D&&Array.isArray(D.governorates)?D.governorates.length:null),
  GEO_CITY:num(sumObj(D&&D.cities_by_gov)),GEO_DIST:num(sumObj(D&&D.districts_by_city)),
  GEO_VILL:num(sumObj(D&&D.villages_by_centre)),
  TYPES_TOTAL:num(tcVals.length),TYPES_BACKED:num(tcVals.filter(v=>Number(v)>0).length),
  TYPES_NODATA:num(tcVals.filter(v=>Number(v)===0).length),
  UNTYPED:num(D&&D.type_counts&&D.type_counts.untyped),
  BUILDING_N:num(tc.Building),
  EST_N_LOW:num(D&&D.impact_estimator&&D.impact_estimator.defaults&&D.impact_estimator.defaults.N&&D.impact_estimator.defaults.N[0]),
  STAFF_YEAR:num(D&&D.impact_estimator&&D.impact_estimator.staff_year_hours)};
 return str.replace(/%%\s*([A-Z_]+)\s*%%/g,(m,key)=>key in map?String(map[key]):m);
}

const DRAFT_NOTE={
 fr:'Section en arabe/anglais : le texte anglais est affiché ici en attendant une relecture humaine de la traduction. Les titres principaux sont traduits ; le corps du texte ne l’est pas encore.',
 ru:'Раздел на арабском/английском: здесь показан английский текст до человеческой проверки перевода. Основные заголовки переведены; основной текст пока нет.',
 zh:'本部分为阿拉伯语/英语：在人工审校译文之前，此处显示英文文本。主要标题已翻译，正文尚未翻译。',
 ja:'このセクションはアラビア語／英語です。人手による翻訳確認までは英語テキストを表示します。主要な見出しは翻訳済みですが、本文はまだです。',
 ko:'이 섹션은 아랍어/영어입니다. 사람이 번역을 검토할 때까지 영어 텍스트가 표시됩니다. 주요 제목은 번역되었으나 본문은 아직 아닙니다.',
 de:'Abschnitt auf Arabisch/Englisch: Bis zur menschlichen Prüfung der Übersetzung wird hier der englische Text gezeigt. Die Hauptüberschriften sind übersetzt, der Haupttext noch nicht.'};
const draftNote=()=>['ar','en'].includes(lang())?'':`<p class="small muted">(${esc(lang().toUpperCase())}: ${esc(DRAFT_NOTE[lang()]||DRAFT_NOTE.de)})</p>`;
const fmt=n=>Math.round(Number(n||0)).toLocaleString('en-US');
const fmt2=n=>Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

/* ---------------- Government workbench + estimator ---------------- */
const ENTITIES=[
 {ar:'مصلحة الضرائب العقارية',en:'Real Estate Taxation Authority (RTA / RETA)',
  basisAr:'القانون 196 لسنة 2008 وتعديلاته (منها قانون 3 لسنة 2026)؛ الخريطة السعرية الاسترشادية للمناطق المتجانسة تُنشر قبل بدء العمل بالتقدير بتسعين يومًا على الأقل (المادة 4).',
  basisEn:'Law 196/2008 as amended (incl. Law 3/2026); the indicative homogeneous-area price map is published at least 90 days before valuation work begins (Article 4).',
  doesAr:'تستخدم المنصة مرجعًا استرشاديًا في دورة التقدير الخمسي: خرائط سعرية للمناطق المتجانسة، ومراجعة تقديرات الوحدات عبر التقييم الجماعي، مع إظهار الموثوقية وعلامة «عينة رقيقة» حيث تقل العينة عن 20 إعلانًا. لا تحل المنصة محل لجان الحصر والتقدير ولا محل المعاينة الفعلية.',
  doesEn:'Uses the platform as an indicative reference in the five-year valuation cycle: homogeneous-area price maps and review of unit valuations through bulk valuation, always showing reliability and a “thin sample” flag below 20 listings. It replaces neither the inventory/valuation committees nor physical inspection.',
  toolsAr:'الخريطة السعرية (الأطلس + مؤشر التجانس) · التقييم الجماعي CSV · مراجعة وحدة (اعتماد/تعليم) · سجل التدقيق',
  toolsEn:'Price map (atlas + homogeneity index) · Bulk CSV valuation · Single-unit review (approve/flag) · Audit trail',
  dataAr:'وسيط سعر المتر لكل منطقة/نوع من %%LISTINGS%% إعلانات طلب (لا صفقات منفذة) · التقدير والنطاق لكل وحدة · المماثلات · حجم العينة',
  dataEn:'Median EGP/m² per area/type from %%LISTINGS%% asking listings (no executed transactions) · Estimate and range per unit · Comparables · Sample size',
  useAr:'مراجع يرفع قائمة 200 وحدة، يقارن التقديرات بوسيط المنطقة المتجانسة، يعلّم الخارج عن النطاق أو العينة الرقيقة، ويصدّر قائمة المراجعة للجنة مع سجل تدقيق.',
  useEn:'A reviewer uploads 200 units, compares estimates with the homogeneous-area median, flags out-of-range or thin-sample units, and exports the review queue to the committee with an audit trail.'},
 {ar:'مصلحة الضرائب المصرية',en:'Egyptian Tax Authority (ETA)',
  basisAr:'الجهة المحصّلة لضرائب الدخل والقيمة المضافة والدمغة والتصرفات العقارية. المنصة لا تحسب أي ضريبة ولا تقدّرها؛ تطبيق النسبة والإجراءات شأن المصلحة وحدها وفق القانون.',
  basisEn:'Collector of income, VAT, stamp and real-estate disposal taxes. The platform computes or estimates no tax; applying any rate or procedure is the Authority’s alone, under the law.',
  doesAr:'تستخدم المنصة دعمًا مرجعيًا لمراجعة القيم المصرّح بها في التصرفات العقارية: قيمة سوقية استرشادية مع نطاقها ومماثلاتها وموثوقيتها، وانحراف السعر المصرّح به عن التقدير. هذا دعم مرجعي مكمّل لقدرة المصلحة القائمة، لا بديل عنها.',
  doesEn:'Uses the platform as reference support for reviewing declared values in real-estate disposals: an indicative market value with range, comparables, reliability, and the deviation of the declared price. Complementary reference support to the Authority’s existing capability, not a replacement.',
  toolsAr:'التقييم الجماعي CSV (قوائم تصرفات) · مراجعة وحدة مع انحراف السعر المصرّح به · سجل التدقيق',
  toolsEn:'Bulk CSV valuation (disposal lists) · Single-unit review with declared-price deviation · Audit trail',
  dataAr:'التقدير والنطاق والمماثلات لكل عقار · انحراف السعر المصرّح به (%) · الموثوقية وحجم العينة · لا شيء عن الممول نفسه',
  dataEn:'Estimate, range and comparables per property · Declared-price deviation (%) · Reliability and sample size · Nothing about the taxpayer',
  useAr:'مأمور يرفع دفعة تصرفات بالأسعار المصرّح بها؛ ما ينحرف عن النطاق يُعلَّم للمراجعة البشرية مع سبب التعليم في سجل التدقيق.',
  useEn:'An officer uploads a batch of disposals with declared prices; out-of-range items are flagged for human review with the reason in the audit trail.'},
 {ar:'جهاز إدارة والتصرف في الأموال المستردة والمتحفظ عليها',en:'Recovered and Seized Assets Management Authority',
  basisAr:'أُنشئ بالقانون 6 لسنة 2024 بوزارة المالية. الاسم الإنجليزي لوزارة المالية أعلاه؛ وتستخدم هيئة الاستعلامات SIS صيغة “Asset Recovery and Seizure Management Authority”. نطاقه أوسع من العقارات؛ تأطير هذا القسم عقاري فقط لأنه نطاق المنصة.',
  basisEn:'Created by Law 6/2024 under the Ministry of Finance. English name above is the Ministry’s; SIS uses “Asset Recovery and Seizure Management Authority”. Its remit is wider than real estate; this section is real-estate only because that is the platform’s scope.',
  doesAr:'يستخدم المنصة لتقييم محفظة الأصول العقارية المستردة والمتحفظ عليها قبل التصرف فيها: تقييم جماعي لقائمة أصول كاملة مع قائمة مراجعة وسجل تدقيق، دعمًا لقرارات البيع أو التأجير أو التخصيص، دون أن تحل المنصة محل التقييم المعتمد أو إجراءات التصرف القانونية.',
  doesEn:'Uses the platform to value its recovered/seized real-estate portfolio before disposal: bulk valuation of a full asset list with a review queue and audit trail, supporting sale, lease or allocation decisions, without replacing the approved valuation or legal disposal procedures.',
  toolsAr:'التقييم الجماعي CSV (قوائم المحفظة) · قائمة المراجعة · سجل التدقيق (JSON) · تنزيل النتائج CSV',
  toolsEn:'Bulk CSV valuation (portfolio lists) · Review queue · Audit trail (JSON) · Results CSV download',
  dataAr:'تقدير ونطاق وموثوقية كل أصل · وسيط المنطقة المتجانسة · حجم العينة · سجل التدقيق. لا بيانات عن القضايا أو أصحاب الأصول.',
  dataEn:'Estimate, range and reliability per asset · Homogeneous-area median · Sample size · Audit trail. No case or owner data.',
  useAr:'قبل طرح دفعة أصول للبيع تُرفع القائمة؛ الأصول بلا بيانات كافية تُرفض مسبّبة وتُحال إلى تقييم ميداني، وكل قرار موثّق باسم المراجع ووقته.',
  useEn:'Before offering a batch for sale the list is uploaded; assets without enough data are refused with a reason and referred to field valuation, every decision documented by reviewer and time.'},
 {ar:'الهيئة العامة للخدمات الحكومية',en:'General Authority for Government Services (GAGS)',
  basisAr:'هيئة عامة تابعة لوزير المالية؛ تشرف على منظومة التعاقدات الحكومية بموجب قانون 182 لسنة 2018، وتدير المخازن الحكومية والأصول المملوكة للدولة، وتتتبع تسجيل أراضي وعقارات الدولة وإخطارات التصرف فيها.',
  basisEn:'A public authority under the Minister of Finance; oversees government contracting under Law 182/2018, manages government stores and state-owned assets, and tracks registration of state land/property and disposal notifications.',
  doesAr:'تستخدم المنصة لتقييم محفظة الأصول الحكومية قبل التصرف فيها (بيع أو تأجير): تقييم جماعي بمنهجية واحدة موثّقة، وخرائط سعرية مرجعية للمناطق المتجانسة، وقائمة مراجعة وسجل تدقيق يجعلان كل قيمة استرشادية قابلة للتتبع إلى مصدرها وتاريخها وعينتها.',
  doesEn:'Uses the platform to value the government-asset portfolio before disposal (sale or lease): bulk valuation under one documented methodology, reference homogeneous-area price maps, and a review queue plus audit trail making every indicative value traceable to source, date and sample.',
  toolsAr:'التقييم الجماعي CSV · الخريطة السعرية للمناطق المتجانسة · قائمة المراجعة · سجل التدقيق',
  toolsEn:'Bulk CSV valuation · Homogeneous-area price map · Review queue · Audit trail',
  dataAr:'تقدير ونطاق وموثوقية كل أصل · وسيط المنطقة · حجم العينة · سجل التدقيق. لا بيانات عن إجراءات التعاقد أو المزادات.',
  dataEn:'Estimate, range and reliability per asset · Area median · Sample size · Audit trail. No contracting/auction procedure data.',
  useAr:'قبل التصرف في عقارات حكومية تُرفع قائمة الأصول؛ ما يقع خارج التغطية (%%CITIES%% مدينة) يُرفض مسبّبًا ويُحال إلى تقييم ميداني بدل اختلاق رقم.',
  useEn:'Before disposing of government property the asset list is uploaded; anything outside coverage (%%CITIES%% cities) is refused with a reason and referred to field valuation instead of inventing a number.'}
];
/* D458: estimator anchors/defaults live in data.json impact_estimator. */
const estDefaults=()=>((typeof DATA!=='undefined'&&DATA&&DATA.impact_estimator&&DATA.impact_estimator.defaults)||{});
const EST_INPUTS=[
 ['N','عدد طلبات التقييم سنويًا','Valuation requests per year','scenario'],
 ['a','حصة المعالَجة عبر المنظومة %','Share processed through the system %','scenario'],
 ['tm','زمن التقييم اليدوي (ساعة)','Manual valuation time (hours)','scenario'],
 ['ta','زمن التقييم بمساعدة المنظومة (ساعة)','System-assisted time (hours)','scenario'],
 ['d0','معدل المنازعات/التظلمات %','Dispute/appeal rate %','scenario'],
 ['r','الخفض النسبي في المنازعات %','Relative dispute reduction %','scenario'],
 ['c','تكلفة ساعة العمل (جنيه) — CAPMAS 2024','Hourly labour cost (EGP) — CAPMAS 2024','capmas']];
let estVals=null;
function estValidate(v){  // D210: ordering/percent/assisted<=manual/negatives — visible invalid state, no silent clamp
 const errs=[];const col=[L('منخفض','Low'),L('أوسط','Base'),L('مرتفع','High')];
 const label={};EST_INPUTS.forEach(([k,ar,en])=>label[k]=L(ar,en));
 EST_INPUTS.forEach(([k])=>{
  [0,1,2].forEach(i=>{const x=v[k][i];
   if(typeof x!=='number'||!isFinite(x))errs.push(label[k]+' ('+col[i]+'): '+L('قيمة مفقودة أو غير رقمية','missing or non-numeric value'));
   else if(x<0)errs.push(label[k]+' ('+col[i]+'): '+L('قيمة سالبة (','negative value (')+x+')');
   else if(['a','d0','r'].includes(k)&&x>100)errs.push(label[k]+' ('+col[i]+'): '+L('نسبة فوق 100% (','percentage above 100% (')+x+'%)');});
  const [lo,ba,hi]=v[k];
  if([lo,ba,hi].every(x=>typeof x==='number'&&isFinite(x))&&!(lo<=ba&&ba<=hi))
   errs.push(label[k]+': '+L('يجب أن يكون منخفض ≤ أوسط ≤ مرتفع (الحالي ','must satisfy Low ≤ Base ≤ High (now ')+lo+' / '+ba+' / '+hi+')');});
 [0,1,2].forEach(i=>{if(isFinite(v.tm[i])&&isFinite(v.ta[i])&&v.ta[i]>v.tm[i])
  errs.push(L('زمن بمساعدة المنظومة أكبر من الزمن اليدوي','Assisted time exceeds manual time')+' ('+col[i]+': '+v.ta[i]+' > '+v.tm[i]+')');});
 return errs;
}
function estCompute(v){  // called only with validated inputs (D210)
 const pct=x=>Number(x)/100;
 return [0,1,2].map(i=>{
  const processed=Number(v.N[i])*pct(v.a[i]);
  const hours=processed*(Number(v.tm[i])-Number(v.ta[i]));
  return {processed,hours,years:hours/(((typeof DATA!=='undefined'&&DATA&&DATA.impact_estimator&&DATA.impact_estimator.staff_year_hours)||2244)),disputes:processed*pct(v.d0[i])*pct(v.r[i]),value:hours*Number(v.c[i])};});
}
/* D221: the form opens blank — never a prefilled fake case. Examples are explicit buttons. */
let govSingle={entity:0,ref:'',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:'',beds:'',baths:'',asking:''};
let govSingleLast=null;      // last computed result (preserved across language switch/reload — D219)
let govSingleStale=false;    // D211: inputs edited after calculation
let govSingleRefusal='';     // last reasoned refusal text (current language at render)
let govSingleSnapshot='';    // JSON of inputs the result belongs to
let govGuideNote='';         // D220: per-entity guided-example narration
let govSingleRecovered=false; // D249: invalid stored state was discarded (recovery note shown)
const GOV_TYPES=[['Apartment','شقة'],['Villa','فيلا'],['Chalet','شاليه'],['Townhouse','تاون هاوس'],['Twin House','توين هاوس'],['Duplex','دوبلكس'],['Studio','استوديو'],['Penthouse','بنتهاوس'],['Hotel Apartment','شقة فندقية'],['Commercial','تجاري'],['Medical','طبي'],['iVilla','آي فيلا'],['Compound Project','مشروع كمبوند']];  /* D214: no dead Building choice */
const GOV_GUIDES=[  // D220: one practical guided example per entity (illustrative data, labelled)
 {ref:'GUIDE-RTA',city:'Alexandria',district:'Smouha',area:140,beds:3,baths:2,asking:5000000,
  ar:'مثال موجَّه لمصلحة الضرائب العقارية (بيانات توضيحية): شقة بالإسكندرية/سموحة 140 م² بسعر معلن 5,000,000 جنيه. راجع التقدير ونطاقه ووسيط المنطقة وسياق التجانس، ثم أضفه إلى قائمة المراجعة أو افتح الخريطة السعرية.',
  en:'Guided example for the Real Estate Taxation Authority (illustrative data): Alexandria/Smouha apartment, 140 m², asking 5,000,000 EGP. Check the estimate, range, area median and homogeneity context, then add it to the review queue or open the price map.'},
 {ref:'GUIDE-ETA',city:'New Cairo',district:'',area:120,beds:3,baths:2,asking:12000000,
  ar:'مثال موجَّه لمصلحة الضرائب المصرية (بيانات توضيحية): قيمة مصرّح بها 12,000,000 جنيه لوحدة 120 م² بالقاهرة الجديدة. المنصة لا تحسب أي ضريبة؛ راجع شارة الانحراف (داخل/أعلى/أقل من النطاق) وعلّم الصف للمراجعة البشرية عند الحاجة.',
  en:'Guided example for the Egyptian Tax Authority (illustrative data): declared value 12,000,000 EGP for a 120 m² New Cairo unit. The platform computes no tax; check the deviation pill (inside/above/below range) and flag for human review if needed.'},
 {ref:'GUIDE-ASSET',city:'Giza',district:'',area:100,beds:2,baths:1,asking:'',
  ar:'مثال موجَّه لجهاز إدارة والتصرف في الأموال المستردة والمتحفظ عليها (بيانات توضيحية): أصل بالجيزة 100 م² — عينة رقيقة (n=%%GIZA_N%%) موسومة. المباني/الأراضي/الصناعي بلا بيانات كافية وتُحال إلى تقييم ميداني؛ للمحفظة الكاملة استخدم التقييم الجماعي.',
  en:'Guided example for the Recovered and Seized Assets Management Authority (illustrative data): Giza asset, 100 m² — thin sample (n=%%GIZA_N%%) flagged. Buildings/land/industrial lack data and are referred to field valuation; use bulk valuation for a full portfolio.'},
 {ref:'GUIDE-GAGS',city:'New Capital',district:'',area:130,beds:3,baths:2,asking:11000000,
  ar:'مثال موجَّه للهيئة العامة للخدمات الحكومية (بيانات توضيحية): أصل حكومي بالعاصمة الإدارية 130 م² بسعر 11,000,000 جنيه قبل التصرف. راجع الانحراف والموثوقية، ثم أضفه إلى قائمة المراجعة؛ للمحفظة استخدم التقييم الجماعي مع اختيار الجهة.',
  en:'Guided example for the General Authority for Government Services (illustrative data): state asset in the New Capital, 130 m², priced 11,000,000 EGP before disposal. Check deviation and reliability, then add to the review queue; for a portfolio use bulk valuation with the entity selected.'}];
function govCityLabel(c){return isAr()?((typeof DATA!=='undefined'&&DATA&&DATA.city_ar&&DATA.city_ar[c])||c):c;}
function govDistrictLabel(d){if(!d)return d;if(!isAr())return d;
 try{for(const list of Object.values((typeof DATA!=='undefined'&&DATA&&DATA.districts_by_city)||{})){const hit=(list||[]).find(x=>x.en===d);if(hit)return hit.ar;}}catch(e){}
 try{if(typeof districtAr==='function')return districtAr(d);}catch(e){}return d;}
function govTypeLabel(v){const t=GOV_TYPES.find(([x])=>x===v);return t?L(t[1],t[0]):v;}
function persistGovSingle(){try{localStorage.setItem('dc-gov-single-v1',JSON.stringify(
 {form:govSingle,last:govSingleLast,stale:govSingleStale,snapshot:govSingleSnapshot}));}catch(e){}}
function sanitizeGovSingleForm(f){  // D249: field-by-field, like A/B + bulk sanitizers
 if(!f||typeof f!=='object'||Array.isArray(f))return null;
 const str=v=>(typeof v==='string'?v.slice(0,300):(typeof v==='number'&&isFinite(v)?String(v):'')); /* D348 */
 const cities=govCities();
 return {entity:(Number.isInteger(f.entity)&&f.entity>=0&&f.entity<ENTITIES.length)?f.entity:0,
  ref:str(f.ref),city:cities.includes(f.city)?f.city:'New Cairo',
  district:typeof f.district==='string'?f.district.slice(0,200):'',compound:str(f.compound).slice(0,200),
  ptype:GOV_TYPES.some(([v])=>v===f.ptype)?f.ptype:'Apartment',
  finishing:['Fully Finished','Super Lux','Semi-Finished','Core & Shell'].includes(f.finishing)?f.finishing:'Fully Finished',
  payment:({Installment:'Installment',Installments:'Installment','Cash or Installment':'Cash or Installment','Cash or Installments':'Cash or Installment'}[f.payment]||'Cash'),  // D281 canonical
  years:str(f.years),down:str(f.down),area:str(f.area),beds:str(f.beds),baths:str(f.baths),asking:str(f.asking)};}
function sanitizeGovSingleLast(r){  // D249: strict shape; stored range/ppsqm/deviation never trusted
 const num=v=>(typeof v==='number'&&isFinite(v))?v:null;
 const str=v=>(typeof v==='string'?v.slice(0,300):''); /* D348 */
 if(!r||typeof r!=='object'||Array.isArray(r)||r.ok!==true)return null;
 if(typeof r.ref!=='string'||!r.ref||r.ref.length>200)return null; /* D348 */
 const est=num(r.estimate);if(est===null||est<=0)return null;
 const inp=r.input;if(!inp||typeof inp!=='object'||Array.isArray(inp))return null;
 if(typeof inp.city!=='string'||!govCities().includes(inp.city))return null;
 if(typeof inp.propertyType!=='string'||!GOV_TYPES.some(([v])=>v===inp.propertyType))return null;
 const area=num(inp.areaSqm);if(area===null||area<20||area>2000)return null;
 if(!Array.isArray(r.notes))return null; /* D348/D379: over-cap notes truncate below, never wholesale-reject */
 const notes=[];
 for(const n of r.notes.slice(0,50)){
  if(typeof n==='string'){if(n.length>2000)return null;notes.push(n);}
  else if(n&&typeof n==='object'&&typeof n.ar==='string'&&typeof n.en==='string'){
   const o={};for(const k of ['ar','en','fr','ru','zh','ja','ko','de'])
    if(typeof n[k]==='string'){if(n[k].length>2000)return null;o[k]=n[k];}
   notes.push(o);}
  else return null;}
 const _hasSat=notes.some(n=>/تشبّع|saturation/i.test(typeof n==='string'?n:(n.ar||'')+(n.en||'')));
 if(notes.length>( _hasSat?50:49))notes.length=_hasSat?50:49; /* D379 */
 if(!_hasSat)
  notes.push((typeof window!=='undefined'&&window.dcAreaModelNoteTexts)?Object.assign({},window.dcAreaModelNoteTexts)
   :{ar:'تنبيه نموذج: نموذج شجري — قد يثبت التقدير عند المساحات الكبيرة (تشبّع) بدل الزيادة المنتظمة؛ لا يُقرأ سعر المتر عندها كسعر خطي.',
     en:'Model note: a tree model — the estimate can stay flat at large areas (saturation) instead of rising steadily; the per-m² figure there is not a linear price.'}); /* D336 */
 const asking=(inp.askingPrice===null||inp.askingPrice===undefined)?null:num(inp.askingPrice);
 if(inp.askingPrice!==null&&inp.askingPrice!==undefined&&(asking===null||asking<=0))return null;
 const beds=(inp.bedrooms===null||inp.bedrooms===undefined)?(((typeof DATA!=='undefined'&&DATA&&DATA.num_defaults)||{}).bedrooms??3):num(inp.bedrooms);
 const baths=(inp.bathrooms===null||inp.bathrooms===undefined)?(((typeof DATA!=='undefined'&&DATA&&DATA.num_defaults)||{}).bathrooms??2):num(inp.bathrooms);
 if(beds===null||baths===null||!Number.isInteger(beds)||!Number.isInteger(baths)||beds<0||beds>20||baths<0||baths>20)return null;
 /* D257: every stored field bounded like the live validator */
 if(typeof inp.district!=='string'||inp.district.length>200||typeof inp.compound!=='string'||inp.compound.length>200)return null; /* D348 */
 if(!['Fully Finished','Super Lux','Semi-Finished','Core & Shell'].includes(inp.finishingStatus))return null;
 const _payC={Cash:'Cash',Installment:'Installment',Installments:'Installment','Cash or Installment':'Cash or Installment','Cash or Installments':'Cash or Installment'}[inp.paymentMethod];
 if(!_payC)return null;  // D275 legacy spellings restore canonicalised
 const yrs=num(inp.installmentYears),dwn=num(inp.downPaymentPercent);
 if(yrs===null||dwn===null||yrs<0||yrs>30||dwn<0||dwn>100)return null;
 if(_payC!=='Cash'&&(!(Number.isInteger(yrs)&&yrs>=1&&yrs<=30)||!(dwn>0&&dwn<=100)))return null;
 const q=(typeof MODEL!=='undefined'&&MODEL&&isFinite(Number(MODEL.range_relative_q)))?Number(MODEL.range_relative_q):null;  // D209/D458: q from model.json
 if(q===null)return null;  // D458: no range without model.json q
 const relN=(r.reliability&&typeof r.reliability==='object')?num(r.reliability.n):null;
 return {ok:true,ref:r.ref,
  input:{city:inp.city,district:str(inp.district),compound:str(inp.compound),
   propertyType:inp.propertyType,
   finishingStatus:inp.finishingStatus,
   paymentMethod:_payC,
   installmentYears:yrs,downPaymentPercent:dwn,
   areaSqm:area,bedrooms:beds,bathrooms:baths,askingPrice:asking},
  estimate:Math.round(est),
   engineReference:(typeof govEngineReference==='function'?govEngineReference():{engine_id:'browser_published',official_for_public_display:true}),
   pvFromEstimateEGP:(_payC==='Cash'?Math.round(est):(typeof govCashPV==='function'?govCashPV(est,yrs,dwn,(inp.annualDiscountPct===undefined||inp.annualDiscountPct===''||inp.annualDiscountPct===null)?null:Number(inp.annualDiscountPct),'estimate_nominal'):null)),
   pvFromAskingEGP:(asking>0?(_payC==='Cash'?Math.round(asking):(typeof govCashPV==='function'?govCashPV(asking,yrs,dwn,(inp.annualDiscountPct===undefined||inp.annualDiscountPct===''||inp.annualDiscountPct===null)?null:Number(inp.annualDiscountPct),'asking_price'):null)):null),
  low:Math.round(Math.max(est*(1-q),est*0.02)),high:Math.round(est*(1+q)),
  ppsqm:Math.round(est/area),
  reliability:{n:(relN===null||relN<0)?0:relN,thin:(relN===null||relN<0)?true:relN<20},
  notes,askingDev:asking!==null?((asking-est)/est*100):null,
  entity:str(r.entity).slice(0,200),entityEn:str(r.entityEn).slice(0,200),operator:str(r.operator).slice(0,200),
  runAt:str(r.runAt).slice(0,64),sourceFile:str(r.sourceFile),source:'single'};}
let govSinglePendingRestore=null;  // D257: {clean,stale,snapshot} awaiting recomputation
function discardGovSingleRestore(){govSingleLast=null;govSingleStale=false;govSingleSnapshot='';
 govSinglePendingRestore=null;govSingleRecovered=true;
 try{localStorage.removeItem('dc-gov-single-v1');}catch(e){}}
function verifyGovSingleRestore(){  // D257: recompute from stored input via the same model
 if(!govSinglePendingRestore)return true;
 if(!(window.DCGovBulk&&window.DCGovBulk.ready&&window.DCGovBulk.ready()))return false;
 const pend=govSinglePendingRestore;govSinglePendingRestore=null;
 const rec=window.DCGovBulk.recomputeStored(pend.clean.input);
 if(!rec||Math.abs(rec.estimate-pend.clean.estimate)>1){discardGovSingleRestore();}
 else{govSingleLast=Object.assign({},pend.clean,{input:rec.input,estimate:rec.estimate,
   low:rec.low,high:rec.high,ppsqm:rec.ppsqm,reliability:rec.reliability,askingDev:rec.askingDev});
  govSingleStale=pend.stale;govSingleSnapshot=pend.snapshot;persistGovSingle();}
 try{captureGovSingle();renderGov();}catch(e){console.warn('[render] gov restore render failed:',e&&e.message||e)}
 return true;}
function restoreGovSingle(){try{const sv=JSON.parse(localStorage.getItem('dc-gov-single-v1')||'null');
 if(!sv||typeof sv!=='object'||Array.isArray(sv))return;
 const form=sanitizeGovSingleForm(sv.form);if(form)govSingle=form;
 if(sv.last!==null&&sv.last!==undefined){
  const clean=sanitizeGovSingleLast(sv.last);
  if(clean){/* D257: held back until recomputed — never displayed on trust */
   govSinglePendingRestore={clean:clean,stale:sv.stale===true,
    snapshot:typeof sv.snapshot==='string'?sv.snapshot.slice(0,2000):''}; /* D348 */
   let tries=0;const iv=setInterval(()=>{tries++;
    if(verifyGovSingleRestore()||tries>100){clearInterval(iv);
     if(govSinglePendingRestore){discardGovSingleRestore();try{captureGovSingle();renderGov();}catch(e){console.warn('[render] gov restore render failed:',e&&e.message||e)}}}},200);}
  else{/* D249: invalid stored result discarded with recovery — the section
          always renders; the corrupt value never recurs on the next load. */
   discardGovSingleRestore();}}
}catch(e){try{localStorage.removeItem('dc-gov-single-v1');}catch(_){}}}
restoreGovSingle();
function govCities(){try{if(typeof DATA!=='undefined'&&DATA&&DATA.city_lat)return Object.keys(DATA.city_lat);}catch(e){}return ['New Cairo','Cairo','Alexandria','6th of October','Sheikh Zayed','New Capital','North Coast','Ain Sokhna','Red Sea','Mostakbal City','Madinaty','Giza'];}
function govDistricts(city){/* D236: dropdown hygiene — no city-name-as-district artifacts, no duplicate labels/values (bulk CSV validation still uses the full data list, so model keys are preserved). */
 try{if(typeof DATA!=='undefined'&&DATA&&DATA.options&&DATA.options[city]){
  const cityNames=new Set([...Object.keys(DATA.options||{}),...Object.keys(DATA.city_lat||{}),'Cairo','Giza']);
  const norm=s=>String(s||'').toLowerCase().replace(/^the\s+/,'').replace(/\s+/g,' ').trim()
    .replace('sidi beshr','sidi bishr').replace('north investors area','north investors')
    .replace(/expansions$/,'expansion');
  const seen=new Set();
   return (DATA.options[city].districts||[]).filter(d=>{
   if(!d||cityNames.has(d))return false; /* D347 own-city is a city-name artifact: hidden in selectable lists (D236), bulk warns/values */
   const keys=['v:'+norm(d),'l:'+String(govDistrictLabel(d)).trim()];
   if(keys.some(k=>seen.has(k)))return false;
   keys.forEach(k=>seen.add(k));return true;});}}catch(e){}return [];}
function captureGovSingle(){const g=id=>$(id);if(!g('govSingleCity'))return;
 govSingle={entity:+g('govSingleEntity').value,ref:g('govSingleRef').value,city:g('govSingleCity').value,district:g('govSingleDistrict').value,compound:g('govSingleCompound').value,ptype:g('govSingleType').value,finishing:g('govSingleFinishing').value,payment:g('govSinglePayment').value,years:g('govSingleYears').value,down:g('govSingleDown').value,area:g('govSingleArea').value,beds:g('govSingleBeds').value,baths:g('govSingleBaths').value,asking:g('govSingleAsking').value};}
function govAreaContext(r){  // D220: district/city median + homogeneity context for the single result
 try{
  const rows=((typeof DATA!=='undefined'&&DATA&&DATA.aggregates)||[]).filter(a=>a.city===r.input.city&&(!r.input.district||a.district===r.input.district));
  let medHtml='';
  if(rows.length){const pts=rows.map(a=>[+a.median_price_per_sqm_egp,+a.n_listings||0]).filter(p=>p[0]>0&&p[1]>0).sort((x,y)=>x[0]-y[0]);
   const tot=pts.reduce((a,p)=>a+p[1],0);let acc=0,med=null;
   for(const p of pts){acc+=p[1];if(acc>=tot/2){med=p[0];break;}}
   if(med)medHtml=`<br>${L('وسيط سعر المتر في','Median EGP/m² in')} ${esc(r.input.district?govDistrictLabel(r.input.district):govCityLabel(r.input.city))}: <b>${fmt(med)} ${L('جنيه/م²','EGP/m²')}</b> (n=${tot}، ${L('وسيط مرجح من تجميعات الأطلس — أساس أسعار طلب','weighted median from atlas aggregates — asking-price basis')})`;}
  let homHtml='';
  if(typeof HOMOG!=='undefined'&&HOMOG&&HOMOG.areas){
   const a=HOMOG.areas.find(x=>x.city===r.input.city&&r.input.district&&x.district===r.input.district)
        ||HOMOG.areas.find(x=>x.city===r.input.city&&x.level==='city');
   if(a)homHtml=`<br>${L('مؤشر التجانس','Homogeneity index')}: <b>${fmt2(a.index)}</b> (${esc(typeof homogBandLabel==='function'?homogBandLabel(a):bandTxt(a.band))})`;}
  const explain=medHtml?`<br><span class="small muted">${L('لماذا قد يختلف الوسيط عن التقدير؟ التقدير خاص بهذه الوحدة وخصائصها من النموذج، بينما الوسيط تجميع لأسعار طلب معلنة في المنطقة كلها وليس هدفًا يجب أن يطابقه التقدير.','Why can the median differ from the estimate? The estimate is model-based for this unit and its features, while the median aggregates advertised asking prices across the whole area and is not a target the estimate must match.')}</span>`:'';
  return medHtml+explain+homHtml;
 }catch(e){return '';}
}
function govFmtDev(dev){/* D238: readable huge deviations, exact asking/estimate still shown */
 if(typeof dev!=='number'||!isFinite(dev))return '';
 const sign=dev>=0?'+':'-';const a=Math.abs(dev);
 if(a>1000000)return sign+'>1,000,000%';
 return sign+a.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';}
function govSingleResultHTML(){  // D219/D211: result re-rendered from state — language switch never destroys it
 if(govSingleRefusal)return `<span class="pill warn">${L('رفض مسبّب — لا رقم','Reasoned refusal — no number')}</span> ${esc(govSingleRefusal)}`;
 const r=govSingleLast; if(!r)return (govSingleRecovered?`<span class="pill warn">${L('استُعيدت الحالة','State recovered')}</span> ${L('كانت نتيجة فردية محفوظة غير صالحة الشكل فحُذفت بأمان؛ لم تُعرض أي قيمة منها. احسب تقييمًا جديدًا.','A stored single-valuation result had an invalid shape and was safely discarded; none of its values were shown. Calculate a new valuation.')} `:'')
  +L('لم يُحسب تقييم فردي بعد. املأ الحقول أو شغّل مثالًا عمليًا/موجَّهًا.','No single valuation calculated yet. Fill the fields or run a worked/guided example.');
 const ent=ENTITIES[govSingle.entity]||ENTITIES[0];
 const rel=r.reliability?(r.reliability.thin?L('عينة رقيقة','Thin sample'):L('حجم عينة المدينة','City sample size'))+' n='+(r.reliability.n||0)
   +' — '+L('النطاق ±%%Q%%% وMAPE %%MAPE_R%%% لا يتقلصان بحجم العينة','the ±%%Q%%% range and %%MAPE_R%%% MAPE do not shrink with sample size'):'';
 const asking=r.input.askingPrice;
 const pill=(typeof asking==='number'&&asking>0&&typeof r.askingDev==='number')
  ?`<br>${L('انحراف السعر المطلوب/المصرّح به عن التقدير','Asking/declared price deviation from estimate')}: <span class="pct">${govFmtDev(r.askingDev)}</span> `
   +(asking>r.high?`<span class="pill warn">${L('أعلى من النطاق — يُقترح التعليم للمراجعة البشرية','Above range — flagging for human review suggested')}</span>`
    :asking<r.low?`<span class="pill info">${L('أقل من النطاق','Below range')}</span>`
    :`<span class="pill good">${L('داخل النطاق','Inside range')}</span>`):'';
 return `${govSingleStale?`<p><span class="pill warn">${L('نتيجة قديمة — تغيّرت المدخلات بعد الحساب؛ أعد الحساب قبل الإضافة إلى قائمة المراجعة أو التنزيل أو الطباعة.','Stale result — inputs changed after calculation; recalculate before queueing, downloading or printing.')}</span></p>`:''}
 <b>${L8('التقدير الاسترشادي','Indicative estimate','Estimation indicative','Ориентировочная оценка','指示性估值','目安の評価額','참고 추정가','Indikative Schätzung')}: <span class="big">${fmt(r.estimate)} ${L('جنيه','EGP')}</span></b> — ${esc(L(ent.ar,ent.en))} · ${esc(r.ref)}<br>
 ${esc(govCityLabel(r.input.city))}${r.input.district?' / '+esc(govDistrictLabel(r.input.district)):''} · ${esc(govTypeLabel(r.input.propertyType))} · ${esc(r.input.areaSqm)} م²<br>
 ${L('النطاق','Range')}: <bdi dir="ltr">${fmt(r.low)} – ${fmt(r.high)}</bdi> ${L('جنيه','EGP')} · ${fmt(r.ppsqm)} ${L('جنيه/م²','EGP/m²')} · ${L('الموثوقية','Reliability')}: ${esc(rel)}${pill}${govAreaContext(r)}<br>
 ${(r.input.areaSqm<=30||r.input.areaSqm>=1000)?`<br><span class="pill warn">${L('تنبيه حدود المساحة','Area-boundary caution')}</span> <span class="small">${L('المساحة قرب حد النطاق المسموح (20–2000 م²)؛ الاستقراء عند الحدود استرشادي ويحتاج مراجعة ميدانية قبل الاعتماد.','Area is near the allowed-range boundary (20–2000 m²); boundary extrapolation is indicative and needs field review before reliance.')}</span>`:''}
 ${Array.isArray(r.notes)&&r.notes.length?'<span class="small muted">'+esc(r.notes.map(n=>(n&&typeof n==='object')?String(n[document.documentElement.lang]||n.en||n.ar||''):String(n??'')).join(' '))+'</span><br>':''}
 <span class="small muted">${L('أساس أسعار طلب معلنة (%%LISTINGS%% إعلانات)، ليست صفقات منفذة؛ يخضع لمراجعة بشرية ولجنة.','Asking-price basis (%%LISTINGS%% listings), not executed transactions; subject to human/committee review.')}</span><br>
 <div class="actions"><button class="btn-soft" type="button" id="govSingleDownload" ${govSingleStale?'disabled':''}>${L('تنزيل النتيجة','Download result')}</button>
 <button class="btn-soft" type="button" id="govSinglePrint" ${govSingleStale?'disabled':''}>${L('طباعة النتيجة','Print result')}</button>
 <a class="btn btn-soft" href="#valuation" data-gov-why>${L('المماثلات ولماذا هذا الرقم؟ (قسم التقييم)','Comparables & why this number? (Valuation)')}</a></div>`;
}
function renderGov(){
 const el=$('applyGov'); if(!el) return;
 const _keepBulk=$('govReviewQueue'),_keepAudit=$('govAuditPanel');
 if(!estVals||EST_INPUTS.some(([k])=>!Array.isArray(estVals[k])||estVals[k].length<3)){const _d=estDefaults();estVals={};EST_INPUTS.forEach(([k])=>estVals[k]=Array.isArray(_d[k])?_d[k].slice():[]);}
 const tiles=ENTITIES.map((e,ei)=>`<article class="card gov-tile"><h3>${ei+1}. ${esc(L(e.ar,e.en))}</h3>
  <p class="small muted">${esc(isAr()?e.en:e.ar)}</p>
  <p class="small">${esc(L(e.toolsAr,e.toolsEn))}</p>
  <div class="actions"><button class="btn-gold" type="button" data-gov-tile="${ei}">${L('اختر هذه الجهة وابدأ','Choose this entity & start')}</button>
  <button class="btn-soft" type="button" data-gov-guide="${ei}">${L('مثال عملي موجَّه لهذه الجهة','Guided practical example')}</button></div></article>`).join('');
 const cards=ENTITIES.map((e,ei)=>`<article class="card"><h3>${ei+1}. ${esc(L(e.ar,e.en))}</h3><p class="small muted">${esc(isAr()?e.en:e.ar)}</p>
  <p><b>${L('ماذا تفعل بالمنصة:','What it does with the platform:')}</b> ${esc(L(e.doesAr,e.doesEn))}</p>
  <p><b>${L('الأدوات العملية:','Practical tools:')}</b> ${esc(L(e.toolsAr,e.toolsEn))}</p>
  <details><summary>${L('الأساس والبيانات وحالة الاستخدام','Basis, data and use case')}</summary>
  <p><b>${L('الأساس:','Basis:')}</b> ${esc(L(e.basisAr,e.basisEn))}</p>
  <p><b>${L('البيانات التي تراها:','Data it sees:')}</b> ${esc(L(e.dataAr,e.dataEn))}</p>
  <p><b>${L('حالة استخدام:','Use case:')}</b> ${esc(L(e.useAr,e.useEn))}</p></details>
  <div class="actions"><button class="btn-gold" type="button" data-gov-single="${ei}">${L('قيّم عقارًا لهذه الجهة','Value a property for this entity')}</button>
  <button class="btn-soft" type="button" data-gov-tool="bulk">${L('التقييم الجماعي CSV','Bulk CSV valuation')}</button>
  <button class="btn-soft" type="button" data-gov-guide="${ei}">${L('مثال عملي موجَّه','Guided example')}</button></div></article>`).join('');
 const estRows=EST_INPUTS.map(([k,ar,en,src])=>`<tr><td>${esc(L(ar,en))} <span class="pill ${src==='capmas'?'info':'warn'}">${src==='capmas'?'CAPMAS 2024':L('افتراض سيناريو','scenario assumption')}</span></td>${[0,1,2].map(i=>`<td><input type="text" inputmode="decimal" autocomplete="off" id="est-${k}-${i}" name="est-${k}-${i}" data-est="${k}" data-i="${i}" value="${isFinite(estVals[k][i])?estVals[k][i]:''}" aria-label="${esc(L(ar,en))} — ${[L('منخفض','Low'),L('أوسط','Base'),L('مرتفع','High')][i]}"></td>`).join('')}</tr>`).join('');
 el.innerHTML=`
 <div class="kicker">${L('للجهات الحكومية','For government bodies')}</div><h2>${L8('مكتب الجهات الحكومية','Government Workbench','Espace de travail des entités gouvernementales','Рабочее место государственных органов','政府机构工作台','政府機関ワークベンチ','정부 기관 워크벤치','Arbeitsbereich der Regierungsstellen')}</h2>${draftNote()}
 <p class="muted">${L('منظومة حكومية أولًا لدعم الجهات الأربع المستهدفة في تحدي RE-01. التقييم استرشادي دائمًا وأداة مساعدة للمختصين ولجان التقييم، وليس بديلًا عن التقييم البشري المعتمد. لا تقدير لأي قيمة ضريبية هنا، ولا بيانات حكومية مُدّعاة: كل ما يظهر هو بيانات المنصة المنشورة (%%LISTINGS%% إعلانات طلب) — لا صفقات منفذة، لا ملفات ضريبية، لا سجلات ملكية. والمواطن يستخدم واجهة استعلام عامة بنفس المحرك، وليس مستفيدًا مستهدفًا.',
 'A government-first system supporting the four RE-01 target bodies. Valuation is always indicative, a support tool for specialists and valuation committees, not a replacement for approved human valuation. No tax value is estimated here and no government data is claimed: everything shown is the platform’s published data (%%LISTINGS%% asking listings) — no executed transactions, tax files or ownership records. Citizens use a public query interface on the same engine and are not a target beneficiary.')}</p>
 <h3>${L('ابدأ باختيار جهتك','Start by choosing your entity')}</h3>
 <div class="grid2" id="govEntityTiles">${tiles}</div>
 <div class="panel" id="govWorkspace" style="margin-top:16px"><h3>${L('مساحة العمل العملية','Practical workspace')}</h3>
 <p class="small muted">${L('ثلاث أدوات عملية بنفس محرك التقييم: عقار واحد بملء الحقول، أو قائمة كاملة بملف CSV، ثم مراجعة النتائج واعتمادها أو تعليمها مع سجل تدقيق. اختيار الجهة أعلاه يضبط الجهة في النموذج الفردي والجماعي والتصدير وسجل التدقيق.','Three practical tools on the same valuation engine: one property by filling the fields, a full list by CSV file, then reviewing, approving or flagging results with an audit trail. Choosing an entity above sets it in the single form, bulk panel, export and audit trail.')}</p>
 <label for="govOperatorSingle">${L('اسم المشغّل (يُسجَّل في سجل التدقيق للفردي والجماعي)','Operator name (recorded in the audit trail for single and bulk)')}</label>
 <input type="text" id="govOperatorSingle" placeholder="${L('مثال: مراجع مصلحة الضرائب العقارية','Example: Real Estate Taxation Authority reviewer')}">
 <div class="actions"><button class="btn-gold" type="button" id="govGoSingle">${L('1) تقييم عقار واحد','1) Value one property')}</button>
 <button class="btn-gold" type="button" id="govGoBulk">${L('2) التقييم الجماعي CSV','2) Bulk CSV valuation')}</button>
 <button class="btn-soft" type="button" id="govGoReview">${L('3) قائمة المراجعة وسجل التدقيق','3) Review queue & audit trail')}</button></div>
 <p class="small"><a href="#valuation" data-gov-pricemap>${L('الخريطة السعرية: الأطلس ومؤشر التجانس','Price map: atlas & homogeneity index')}</a> ·
 <a href="#standards">${L('المعايير المهنية (قرار 191/2026)','Professional Standards (Decision 191/2026)')}</a> ·
 <a href="api-docs.html" target="_blank" rel="noopener">${L('توثيق واجهات برمجة التطبيقات (نموذج أولي)','API documentation (prototype)')}</a> ·
 <a href="known-value-test.html" target="_blank" rel="noopener">${L('اختبار القيمة المعروفة (نموذج أولي)','Known-value test (prototype)')}</a></p></div>
 <form class="panel" id="govSingleForm" novalidate style="margin-top:16px"><h3>${L('تقييم عقار واحد — للجهة الحكومية','Single-property valuation — for the government entity')}</h3>
 <p class="small muted">${L('النموذج يفتح فارغًا — لا حالة جاهزة. املأ الحقول أو شغّل «مثال عملي» (بيانات توضيحية موسومة). الحساب بنفس النموذج والتحقق والرفض المسبّب عند غياب البيانات. الأساس أسعار طلب معلنة (%%LISTINGS%% إعلانات)، ليست صفقات منفذة، والتقدير استرشادي.','The form opens blank — no ready-made case. Fill the fields or run the “Worked example” (labelled illustrative data). Computed with the same model, validation and reasoned refusal where data is absent. Basis: advertised asking prices (%%LISTINGS%% listings), not executed transactions; the estimate is indicative.')}</p>
 <div id="govGuideNote" class="result" ${govGuideNote?'':'style="display:none"'}>${esc(govGuideNote)}</div>
 <div class="row"><div><label for="govSingleEntity">${L('الجهة الطالبة','Requesting entity')}</label><select id="govSingleEntity">${ENTITIES.map((e,ei)=>`<option value="${ei}" ${govSingle.entity===ei?'selected':''}>${esc(L(e.ar,e.en))}</option>`).join('')}</select></div>
 <div><label for="govSingleRef">${L('الرقم المرجعي','Reference ID')}</label><input id="govSingleRef" type="text" value="${esc(govSingle.ref)}" placeholder="${L('مثال: ملف-2026-001 — إن تُرك فارغًا استُخدم مرجع تلقائي موسوم','Example: CASE-2026-001 — if left empty a labelled automatic reference is used')}"></div></div>
 <div class="row"><div><label for="govSingleCity">${L('المدينة (%%CITIES%% مدينة مغطاة)','City (%%CITIES%% covered cities)')}</label><select id="govSingleCity">${govCities().map(c=>`<option value="${esc(c)}" ${govSingle.city===c?'selected':''}>${esc(govCityLabel(c))}</option>`).join('')}</select></div>
 <div><label for="govSingleDistrict">${L('الحي','District')}</label><select id="govSingleDistrict"><option value="">${L('غير محدد','Unspecified')}</option>${govDistricts(govSingle.city).map(d=>`<option value="${esc(d)}" ${govSingle.district===d?'selected':''}>${esc(govDistrictLabel(d))}</option>`).join('')}</select></div></div>
 <div class="row"><div><label for="govSingleCompound">${L('الكمبوند (اختياري)','Compound (optional)')}</label><input id="govSingleCompound" type="text" value="${esc(govSingle.compound)}"></div>
 <div><label for="govSingleType">${L('نوع العقار','Property type')}</label><select id="govSingleType">${GOV_TYPES.map(([v,ar])=>`<option value="${esc(v)}" ${govSingle.ptype===v?'selected':''}>${esc(L(ar,v))}</option>`).join('')}</select>
 <p class="small muted">${L('التغطية: الأنواع أعلاه فقط لها بيانات نموذج. المبنى والأرض والصناعي والفندقي المستقل بلا بيانات كافية — لا تقدير لها هنا وتُحال إلى تقييم ميداني/لجنة معتمدة.','Coverage: only the types above have model data. Building, land, industrial and standalone hotel lack sufficient data — no estimate here; refer to field/approved-committee valuation.')}</p></div></div>
 <div class="row"><div><label for="govSingleArea">${L('المساحة م² (20–2000)','Area m² (20–2000)')}</label><input id="govSingleArea" type="text" inputmode="decimal" value="${esc(govSingle.area)}" placeholder="120"></div>
 <div><label for="govSingleAsking">${L('السعر المطلوب/المصرّح به (جنيه، اختياري)','Asking/declared price (EGP, optional)')}</label><input id="govSingleAsking" type="text" inputmode="decimal" value="${esc(govSingle.asking)}" placeholder="12000000"></div></div>
 <div class="row"><div><label for="govSingleBeds">${L('الغرف (عدد صحيح 0–20)','Bedrooms (whole number 0–20)')}</label><input id="govSingleBeds" type="text" inputmode="numeric" value="${esc(govSingle.beds)}"></div>
 <div><label for="govSingleBaths">${L('الحمامات (عدد صحيح 0–20)','Bathrooms (whole number 0–20)')}</label><input id="govSingleBaths" type="text" inputmode="numeric" value="${esc(govSingle.baths)}"></div></div>
 <div class="row"><div><label for="govSingleFinishing">${L('التشطيب','Finishing')}</label><select id="govSingleFinishing">${[['Fully Finished','تشطيب كامل'],['Super Lux','سوبر لوكس'],['Semi-Finished','نصف تشطيب'],['Core & Shell','بدون تشطيب']].map(([v,ar])=>`<option value="${esc(v)}" ${govSingle.finishing===v?'selected':''}>${esc(L(ar,v))}</option>`).join('')}</select></div>
 <div><label for="govSinglePayment">${L('طريقة الدفع','Payment method')}</label><select id="govSinglePayment"><option value="Cash" ${govSingle.payment==='Cash'?'selected':''}>${L('كاش','Cash')}</option><option value="Installment" ${govSingle.payment==='Installment'?'selected':''}>${L('تقسيط','Installment')}</option></select></div></div>
 <div class="row"><div><label for="govSingleYears">${L('سنوات التقسيط (عند التقسيط فقط)','Installment years (installment only)')}</label><input id="govSingleYears" type="text" inputmode="decimal" value="${esc(govSingle.years)}"></div>
 <div><label for="govSingleDown">${L('نسبة المقدم % (عند التقسيط فقط)','Down payment % (installment only)')}</label><input id="govSingleDown" type="text" inputmode="decimal" value="${esc(govSingle.down)}"></div></div>
 <div class="actions"><button class="btn-gold" type="submit" id="govSingleGo">${L('احسب التقييم','Calculate valuation')}</button>
 <button class="btn-soft" type="button" id="govSingleExample">${L('مثال عملي (بيانات توضيحية)','Worked example (illustrative data)')}</button>
 <button class="btn-soft" type="button" id="govSingleClear">${L('مسح الحقول','Clear fields')}</button>
 <button class="btn-soft" type="button" id="govSingleQueue" ${govSingleLast&&!govSingleStale?'':'disabled'}>${L('أضف النتيجة إلى قائمة المراجعة','Add result to review queue')}</button></div>
 <div id="govSingleResult" class="result" aria-live="polite">${govSingleResultHTML()}</div></form>
 <h3 style="margin-top:16px">${L('الجهات الأربع المستهدفة وأدوات كل جهة','The four target entities and each entity’s tools')}</h3>
 <div class="grid2" id="govEntityTabs">${cards}</div>
 <div class="panel" id="govReviewQueue" tabindex="-1" style="margin-top:16px"><h3 id="govBulkTitle" tabindex="-1">${L('التقييم الجماعي وقائمة المراجعة','Bulk valuation and review queue')}</h3>
 <p class="small muted">${L('ارفع ملف CSV — الأعمدة: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice. المدينة والمساحة إلزاميتان؛ الحد الأقصى 5,000 صف بيانات في الملف الواحد (قسّم القوائم الأكبر إلى ملفات أصغر)؛ تُقبل الترويسات والقيم العربية بما فيها أسماء الأحياء العربية. الصفوف غير الصالحة تُرفض بسبب معلن ولا يُختلق لها رقم. تشغيل جماعي جديد يستبدل صفوف الجماعي السابقة فقط ويحفظ الصفوف الفردية المضافة إلى القائمة (موسومة المصدر). أساس النموذج: أسعار طلب معلنة (%%LISTINGS%% إعلانات)، ليست صفقات منفذة؛ MAPE عشوائي %%MAPE_R%%% / حجب كمبوندات %%MAPE_C%%%؛ النطاق ±%%Q%%%.',
 'Upload a CSV — columns: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice. City and area are required; cap 5,000 data rows per file (split larger lists into smaller files); Arabic headers/values are accepted, including Arabic district names. Invalid rows are refused with a stated reason; no number is invented. A new bulk run replaces only prior bulk rows and preserves queued single rows (source-labelled). Model basis: advertised asking prices (%%LISTINGS%% listings), not executed transactions; MAPE %%MAPE_R%%% random / %%MAPE_C%%% compound holdout; range ±%%Q%%%.')}</p>
 <div class="row"><div><label for="govBulkEntity">${L('الجهة الطالبة (للتقييم الجماعي والتصدير)','Requesting entity (for bulk valuation and export)')}</label>
 <select id="govBulkEntity">${ENTITIES.map((e,ei)=>`<option value="${ei}" data-ar="${esc(e.ar)}" data-en="${esc(e.en)}" ${govSingle.entity===ei?'selected':''}>${esc(L(e.ar,e.en))}</option>`).join('')}</select></div>
 <div><label for="govOperator">${L('اسم المشغّل (يُسجَّل في سجل التدقيق)','Operator name (recorded in the audit trail)')}</label>
 <input type="text" id="govOperator" placeholder="${L('مثال: مراجع مصلحة الضرائب العقارية','Example: Real Estate Taxation Authority reviewer')}"></div></div>
 <p class="small"><b>${L('الخطوات:','Steps:')}</b> ${L('1) اختر الجهة ونزّل القالب (إنجليزي أو عربي) أو شغّل المثال العملي. 2) اختر ملف CSV وسيظهر اسمه. 3) اضغط «قيّم الملف». 4) راجع النتائج: اعتماد أو تعليم بسبب، والصفوف المرفوضة مسبّبة، وكل حدث في سجل التدقيق. التصدير يحمل الجهة والمشغّل ووقت التشغيل (القاهرة) والملف والمصدر (فردي/جماعي).','1) Choose the entity and download the template (English or Arabic) or run the worked example. 2) Choose a CSV file — its name will show. 3) Press “Value file”. 4) Review results: approve or flag with a reason; refused rows carry reasons; every event is in the audit trail. The export carries entity, operator, run time (Cairo), file and source (single/bulk).')}</p>
 <label for="govBulkUpload">${L('ملف CSV','CSV file')}</label>
 <div class="actions"><button class="btn-soft" type="button" id="govBulkChoose">${L('اختر ملف CSV','Choose CSV file')}</button>
 <span id="govBulkFileName" class="small muted">${L('لم يتم اختيار ملف بعد','No file chosen yet')}</span>
 <button class="btn-gold" type="button" id="govBulkRun">${L('قيّم الملف','Value file')}</button>
 <button class="btn-soft" type="button" id="govBulkTemplate">${L('تنزيل قالب CSV (إنجليزي)','Download CSV template (English)')}</button>
 <button class="btn-soft" type="button" id="govBulkTemplateAr">${L('تنزيل قالب CSV (عربي)','Download CSV template (Arabic)')}</button>
 <button class="btn-soft" type="button" id="govBulkExample">${L('تشغيل مثال عملي','Run worked example')}</button>
 <input type="file" id="govBulkUpload" accept=".csv,text/csv" style="display:none">
 <button class="btn-soft" type="button" id="govExportCsv">${L('تنزيل النتائج CSV','Download results CSV')}</button>
 <button class="btn-soft" type="button" id="govExportAudit">${L('تنزيل سجل التدقيق JSON','Download audit JSON')}</button></div>
 <div id="govBulkStatus" class="result" aria-live="polite"></div><div id="govRestoreNote" class="small muted"></div>
 <div id="govBulkSummary" class="result" aria-live="polite">${L('لم يُشغَّل تقييم جماعي بعد.','No bulk valuation run yet.')}</div>
 <div class="table-scroll"><table class="gov-results-table"><thead><tr><th data-gov-col="ref">${L('المرجع','Ref')}</th><th data-gov-col="city">${L('المدينة','City')}</th><th data-gov-col="dist">${L('الحي','District')}</th><th data-gov-col="type">${L('النوع','Type')}</th><th data-gov-col="area">${L('المساحة م²','Area m²')}</th><th data-gov-col="est">${L('التقدير (جنيه)','Estimate (EGP)')}</th><th data-gov-col="low">${L('الأدنى','Low')}</th><th data-gov-col="high">${L('الأعلى','High')}</th><th data-gov-col="ppsqm">${L('جنيه/م²','EGP/m²')}</th><th data-gov-col="rel">${L('الموثوقية','Reliability')}</th><th data-gov-col="notes">${L('ملاحظات','Notes')}</th><th data-gov-col="status">${L('الحالة','Status')}</th><th data-gov-col="act">${L('إجراء','Action')}</th></tr></thead><tbody id="govBulkResults"></tbody></table></div>
 <div id="govFlagBox" style="display:none"><p><b>${L('تعليم الصف','Flag row')} <span id="govFlagRef"></span></b></p>
 <label for="govFlagReason">${L('سبب التعليم (إلزامي) — اكتبه ثم اضغط «حفظ التعليم»','Flag reason (required) — type it, then press “Save flag”')}</label><input type="text" id="govFlagReason" placeholder="${L('مثال: السعر أعلى من النطاق — يحتاج مراجعة لجنة','Example: price above range — needs committee review')}">
 <p id="govFlagError" class="pill warn" role="alert"></p>
 <div class="actions"><button class="btn-gold" type="button" id="govFlagSave">${L('حفظ التعليم','Save flag')}</button><button class="btn-soft" type="button" id="govFlagCancel">${L('إلغاء','Cancel')}</button></div></div>
 <h3 id="govRefusedTitle" style="margin-top:16px">${L('الصفوف المرفوضة','Refused rows')}</h3>
 <div class="table-scroll"><table class="gov-refused-table"><thead><tr><th data-gov-col="ref">${L('المرجع','Ref')}</th><th data-gov-col="city">${L('المدينة','City')}</th><th data-gov-col="area">${L('المساحة م²','Area m²')}</th><th data-gov-col="reason">${L('سبب الرفض','Refusal reason')}</th></tr></thead><tbody id="govBulkRefused"></tbody></table></div></div>
 <div class="panel" style="margin-top:16px"><h3>${L('الخريطة السعرية للمناطق المتجانسة','Homogeneous-area price map')}</h3>
 <p>${L('وسيط سعر المتر لكل منطقة بحسب نوع الاستخدام من الأطلس، مع مؤشر تجانس لكل منطقة (السعر + خليط الأنواع + المستوى العمراني).','Median EGP/m² per area by use type from the atlas, with a homogeneity index per area (price + type mix + urban level).')} <a href="#valuation" data-gov-pricemap>${L('افتح الأطلس ومؤشر التجانس مباشرة','Open the atlas and homogeneity index directly')}</a></p></div>
 <div class="panel" style="margin-top:16px"><h3>${L('تقدير الأثر على أداء وزارة المالية (سيناريوهات)','Ministry of Finance impact estimator (scenarios)')}</h3>
 <p class="small muted">${L('لا خط أساس رسمي (الدليل الرسمي RE-01)؛ ستة مدخلات افتراضات سيناريو موسومة بلا مصدر عام، وتكلفة الساعة من CAPMAS 2024. المخرجات نطاقات دائمًا لا رقم منفرد، وقيمة الوقت المحرَّر ليست توفيرًا نقديًا (لا تكاليف مخصومة). الحد الأدنى لعدد الطلبات %%EST_N_LOW%% حد أعلى تقريبي لا تقدير طلب. سنة العمل = %%STAFF_YEAR%% ساعة (187×12، قطاع عام). قواعد الإدخال: قيم ≥ صفر، نسب 0–100، منخفض ≤ أوسط ≤ مرتفع، والزمن المساعَد لا يتجاوز اليدوي — المخالفة تُظهر حالة غير صالحة ولا يُطبع نطاق.',
 'No official baseline exists (RE-01 guide); six inputs are labelled scenario assumptions with no public source, hourly cost is CAPMAS 2024. Outputs are always ranges, never a single figure, and freed-time value is not a cash saving (no costs deducted). The %%EST_N_LOW%% low request count is an approximate upper bound, not a demand estimate. One staff-year = %%STAFF_YEAR%% hours (187×12, public sector). Input rules: values ≥ 0, percentages 0–100, Low ≤ Base ≤ High, assisted time ≤ manual — a violation shows an invalid state and prints no range.')}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('المدخل','Input')}</th><th>${L('منخفض','Low')}</th><th>${L('أوسط','Base')}</th><th>${L('مرتفع','High')}</th></tr></thead><tbody>${estRows}</tbody></table></div>
 <div class="actions"><button class="btn-soft" type="button" id="estReset">${L('إعادة القيم الافتراضية','Reset defaults')}</button></div>
 <div id="estOut" class="result" aria-live="polite"></div></div>
 <div class="panel" id="govAuditPanel" style="margin-top:16px"><h3 id="govAuditTitle">${L('سجل التدقيق','Audit trail')}</h3>
 <p class="small muted">${L('كل حدث يُسجَّل بالمشغّل والوقت (بتوقيت القاهرة) والإجراء والمرجع. في نسخة العرض يُحفظ محليًا (localStorage) ولا يُرسَل إلى أي خادم. السجل إلحاقي فقط — لا يوجد زر لمسحه في الواجهة.','Every event is recorded with operator, time (Cairo time), action and reference. In this demo it is stored locally (localStorage) and sent to no server. Append-only — there is no clear control in the UI.')}</p>
 <label for="govAuditFilter">${L('تصفية سجل التدقيق (مشغّل/إجراء/مرجع/نص)','Filter audit trail (operator/action/ref/text)')}</label>
 <input type="text" id="govAuditFilter" placeholder="${L('مثال: اعتماد أو مرجع صف','Example: approve or a row reference')}">
 <div class="actions"><button class="btn-soft" type="button" id="govExportAudit2">${L('تنزيل سجل التدقيق JSON','Download audit JSON')}</button></div>
 <ul class="audit" id="govAuditList"><li>${L('لا أحداث بعد.','No events yet.')}</li></ul></div>
 <div class="panel" style="margin-top:16px"><h3>${L('ما لا يراه موظف الجهة','What a government officer does not see')}</h3>
 <p>${L('لا صفقات منفذة، لا ملفات ضريبية، لا سجلات ملكية، لا بيانات شخصية، لا تكامل حي مع أنظمة الجهات (الربط عبر APIs مخرج مرحلة ثانية). كل قيمة استرشادية تخضع لمراجعة بشرية ولجنة، ولا تحل المنصة محل التقييم المعتمد.','No executed transactions, tax files, ownership records, personal data, or live integration with government systems (API linking is a Phase 2 output). Every value is indicative, subject to human/committee review; the platform does not replace an approved valuation.')}</p>
 <p class="small"><a href="api-docs.html" target="_blank" rel="noopener">${L('توثيق واجهات برمجة التطبيقات (نموذج أولي للمرحلة الثانية)','API documentation (Phase 2 prototype)')}</a> · <a href="known-value-test.html" target="_blank" rel="noopener">${L('اختبار القيمة المعروفة (نموذج أولي)','Known-value test (prototype)')}</a> · <a href="#standards">${L('المعايير المهنية','Professional Standards')}</a> · <a href="#valuation" data-gov-pricemap>${L('الخريطة السعرية','Price map')}</a></p></div>`;
 if(_keepBulk){const _nb=$('govReviewQueue');if(_nb)_nb.replaceWith(_keepBulk);}
 if(_keepAudit){const _na=$('govAuditPanel');if(_na)_na.replaceWith(_keepAudit);}
 /* D218: operator value survives re-render in both fields */
 try{const op=localStorage.getItem('dc-gov-bulk-operator-v1')||'';
  ['govOperator','govOperatorSingle'].forEach(id=>{const e=$(id);if(e&&!e.value)e.value=op;});}catch(e){}
 const _ops=$('govOperatorSingle');  /* D218: re-created each render — bind sync here */
 if(_ops)_ops.addEventListener('input',()=>{try{localStorage.setItem('dc-gov-bulk-operator-v1',_ops.value.trim());}catch(e){}
  const b=$('govOperator');if(b)b.value=_ops.value;});
 const choose=$('govBulkChoose'),up=$('govBulkUpload');
 if(choose&&up&&!choose.dataset.govBound){choose.dataset.govBound='1';choose.addEventListener('click',()=>up.click());}
 const dlCsv=(name,csv)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);};
 const tpl=$('govBulkTemplate');
 if(tpl&&!tpl.dataset.govBound){tpl.dataset.govBound='1';tpl.addEventListener('click',()=>{
  dlCsv('bulk-valuation-template.csv','\uFEFFreferenceId,city,district,compound,propertyType,finishingStatus,paymentMethod,installmentYears,downPaymentPercent,areaSqm,bedrooms,bathrooms,askingPrice\nEXAMPLE-001,New Cairo,,,Apartment,Fully Finished,Cash,,,120,3,2,12000000\n');});}
 const tplAr=$('govBulkTemplateAr');
 if(tplAr&&!tplAr.dataset.govBound){tplAr.dataset.govBound='1';tplAr.addEventListener('click',()=>{  /* D224 Arabic-header template */
  dlCsv('bulk-valuation-template-ar.csv','\uFEFFالمرجع,المدينة,الحي,الكمبوند,نوع العقار,التشطيب,طريقة الدفع,سنوات التقسيط,نسبة المقدم,المساحة,الغرف,الحمامات,السعر المطلوب\nمثال-001,القاهرة الجديدة,,,شقة,تشطيب كامل,كاش,,,120,3,2,12000000\n');});}
 /* D437: bulk entry lands on the bulk form's file-choice step (choose-file
   button), not the review queue below it. */
 const _goBulkForm=()=>{const q=$('govReviewQueue');if(q)q.scrollIntoView({behavior:'smooth'});const f=$('govBulkChoose')||$('govBulkUpload');if(f)f.focus({preventScroll:true});};
 el.querySelectorAll('[data-gov-tool]').forEach(a=>a.addEventListener('click',_goBulkForm));
 const _scrollTo=(id,focusId)=>{const t=$(id);if(t)t.scrollIntoView({behavior:'smooth'});const f=focusId&&$(focusId);if(f)f.focus({preventScroll:true});};
 const _gs=$('govGoSingle'); if(_gs)_gs.addEventListener('click',()=>_scrollTo('govSingleForm','govSingleEntity'));
 const _gb=$('govGoBulk'); if(_gb)_gb.addEventListener('click',_goBulkForm);
 const _gr=$('govGoReview'); if(_gr)_gr.addEventListener('click',()=>{const q=$('govReviewQueue');if(q)q.setAttribute('tabindex','-1');_scrollTo('govReviewQueue','govReviewQueue');});
 const chooseEntity=ei=>{captureGovSingle();govSingle.entity=ei;govGuideNote='';
  if(window.DCGovBulk&&window.DCGovBulk.setBulkEntity)window.DCGovBulk.setBulkEntity(ei);
  renderGov();_scrollTo('govWorkspace','govOperatorSingle');};
 el.querySelectorAll('[data-gov-tile]').forEach(b=>b.addEventListener('click',()=>chooseEntity(+b.dataset.govTile)));
 el.querySelectorAll('[data-gov-single]').forEach(b=>b.addEventListener('click',()=>{captureGovSingle();govSingle.entity=+b.dataset.govSingle;
  if(window.DCGovBulk&&window.DCGovBulk.setBulkEntity)window.DCGovBulk.setBulkEntity(govSingle.entity);
  renderGov();_scrollTo('govSingleForm','govSingleRef');}));
 el.querySelectorAll('[data-gov-guide]').forEach(b=>b.addEventListener('click',()=>{
  const ei=+b.dataset.govGuide,g=GOV_GUIDES[ei];
  govSingle={entity:ei,ref:g.ref,city:g.city,district:g.district,compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:g.area,beds:g.beds,baths:g.baths,asking:g.asking};
  govGuideNote=isAr()?g.ar:g.en;
  if(window.DCGovBulk&&window.DCGovBulk.setBulkEntity)window.DCGovBulk.setBulkEntity(ei);
  renderGov();const f=$('govSingleForm');if(f){f.scrollIntoView({behavior:'smooth'});f.requestSubmit();}}));
 el.querySelectorAll('[data-gov-pricemap]').forEach(a=>a.addEventListener('click',e=>{  /* D223 deep link + return path */
  e.preventDefault();location.hash='valuation';
  setTimeout(()=>{let bn=$('govReturnBanner');
   if(!bn){bn=document.createElement('div');bn.id='govReturnBanner';bn.className='panel';
    const host=$('applyHomog')||$('atlasTable');if(host&&host.parentNode)host.parentNode.insertBefore(bn,host);}
   if(bn)bn.innerHTML='<a href="#government">'+L('عودة إلى مكتب الجهات الحكومية','Back to the Government Workbench')+'</a> — '+L('الخريطة السعرية: الأطلس ومؤشر التجانس بالأسفل.','Price map: atlas and homogeneity index below.');
   const t=$('applyHomog')||$('atlasTable');if(t)t.scrollIntoView({behavior:'smooth'});},350);}));
 const _city=$('govSingleCity');
 if(_city)_city.addEventListener('change',()=>{captureGovSingle();govSingle.district='';markGovStale();renderGov();const d=$('govSingleDistrict');if(d)d.focus({preventScroll:true});});
 const _form=$('govSingleForm');
 const rawOf=()=>({referenceid:String(govSingle.ref||'').trim(),city:govSingle.city,district:govSingle.district,compound:String(govSingle.compound||'').trim(),propertytype:govSingle.ptype,finishingstatus:govSingle.finishing,paymentmethod:govSingle.payment,installmentyears:String(govSingle.years),downpaymentpercent:String(govSingle.down),areasqm:String(govSingle.area),bedrooms:String(govSingle.beds),bathrooms:String(govSingle.baths),askingprice:String(govSingle.asking)});
 function markGovStale(){  /* D211 */
  if(!govSingleLast)return;
  const now=JSON.stringify({e:govSingle.entity,raw:rawOf()});
  govSingleStale=now!==govSingleSnapshot;
  const out=$('govSingleResult');if(out)out.innerHTML=govSingleResultHTML();
  const qb=$('govSingleQueue');if(qb)qb.disabled=govSingleStale;
  bindGovResultButtons();persistGovSingle();}
 if(_form){_form.addEventListener('input',()=>{captureGovSingle();markGovStale();persistGovSingle();});
  _form.addEventListener('change',()=>{captureGovSingle();markGovStale();persistGovSingle();});}
 function bindGovResultButtons(){
  const dl=$('govSingleDownload'),pr=$('govSinglePrint');
  if(dl&&!dl.dataset.govBound){dl.dataset.govBound='1';dl.addEventListener('click',()=>{if(!govSingleLast||govSingleStale)return;const r=govSingleLast;
   const _ent=ENTITIES[govSingle.entity]||ENTITIES[0];
   const _op=(($('govOperatorSingle')||{}).value||($('govOperator')||{}).value||'').trim()
     ||(()=>{try{return localStorage.getItem('dc-gov-bulk-operator-v1')||''}catch(e){return ''}})()
     ||L('مشغّل غير مسمّى','unnamed operator');
   const _stamp=(typeof dcCairoStamp==='function')?dcCairoStamp(new Date())
     :new Intl.DateTimeFormat(isAr()?'ar-EG-u-nu-latn':'en-GB',{timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'short'}).format(new Date());
   const _ctx=govAreaContext(r).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
   const _inp=r.input||{};
   const txt=[L('تقييم فردي استرشادي — مكتب الجهات الحكومية','Indicative single valuation — Government Workbench'),
    L('الجهة','Entity')+': '+_ent.ar+' / '+_ent.en,
    L('المشغّل','Operator')+': '+_op,
    L('وقت الإنشاء (القاهرة)','Created (Cairo time)')+': '+_stamp,
    L('المرجع','Ref')+': '+r.ref,
    L('المدخلات','Inputs')+': '+govCityLabel(_inp.city)+(_inp.district?' / '+govDistrictLabel(_inp.district):'')
      +(_inp.compound?' · '+_inp.compound:'')+' · '+govTypeLabel(_inp.propertyType)
      +' · '+(_inp.finishingStatus||'')+' · '+(_inp.paymentMethod||'')
      +(_inp.paymentMethod&&_inp.paymentMethod!=='Cash'?' ('+(_inp.installmentYears||'')+' '+L('سنة','years')+'، '+L('مقدم','down')+' '+(_inp.downPaymentPercent||'')+'%)':'')
      +' · '+_inp.areaSqm+' م² · '+L('غرف','beds')+' '+(_inp.bedrooms??'')+' · '+L('حمامات','baths')+' '+(_inp.bathrooms??''),
    L('التقدير','Estimate')+': '+fmt(r.estimate)+' '+L('جنيه','EGP'),
    L('النطاق','Range')+': '+fmt(r.low)+' – '+fmt(r.high)+' '+L('جنيه','EGP')+' (±%%Q%%%، '+L('أساس النطاق: خطأ النموذج المعلن','range basis: published model error')+')',
    fmt(r.ppsqm)+' '+L('جنيه/م²','EGP/m²'),
    (typeof _inp.askingPrice==='number'&&_inp.askingPrice>0)
      ?L('السعر المطلوب/المصرّح به','Asking/declared price')+': '+fmt(_inp.askingPrice)+' '+L('جنيه','EGP')
       +' · '+L('الانحراف عن التقدير','deviation from estimate')+': '+govFmtDev(r.askingDev)
      :L('السعر المطلوب/المصرّح به: غير مُدخل','Asking/declared price: not entered'),
    L('الموثوقية','Reliability')+': '+(r.reliability?('n='+(r.reliability.n||0)+(r.reliability.thin?' — '+L('عينة رقيقة','thin sample'):'')):'')
      +' · MAPE %%MAPE_R%%% ('+L('تقسيم عشوائي','random split')+') / %%MAPE_C%%% ('+L('حجب كمبوندات','compound holdout')+')',
    _ctx?L('سياق المنطقة (وسيط/تجانس)','Area context (median/homogeneity)')+': '+_ctx:'',
    L('لماذا قد يختلف الوسيط عن التقدير؟ التقدير خاص بهذه الوحدة وخصائصها، والوسيط تجميع أسعار طلب في المنطقة وليس هدفًا.','Why can the median differ? The estimate is unit-specific; the median aggregates area asking prices and is not a target.'),
    (_inp.areaSqm<=30||_inp.areaSqm>=1000)?L('تنبيه حدود المساحة: استقراء الحدود استرشادي ويحتاج مراجعة ميدانية.','Area-boundary caution: boundary extrapolation is indicative and needs field review.'):'',
    ...(Array.isArray(r.notes)?r.notes.map(n=>(n&&typeof n==='object')?String(n[document.documentElement.lang]||n.en||n.ar||''):String(n??'')):[]), /* D336 notes incl. saturation */
    L('المصدر/الأساس: أسعار طلب معلنة (%%LISTINGS%% إعلانات)، ليست صفقات منفذة؛ يخضع لمراجعة بشرية ولجنة. لا بيانات حكومية مُدّعاة.','Source/basis: advertised asking prices (%%LISTINGS%% listings), not executed transactions; subject to human/committee review. No government data claimed.')
   ].filter(Boolean).join('\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+txt],{type:'text/plain;charset=utf-8'}));
   a.download='gov-single-'+r.ref+'.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);});}
  if(pr&&!pr.dataset.govBound){pr.dataset.govBound='1';pr.addEventListener('click',()=>{if(!govSingleLast||govSingleStale)return;
   const w=window.open('','_blank');if(!w)return;
   /* D240/D241: print report carries the FRA 191/2026 checklist (as the
      standards section promises for every printed report) and no dead
      interactive buttons/links copied from the result card. */
   const _printBody=govSingleResultHTML()
    .replace(/<div class="actions">[\s\S]*?<\/div>/,'')
    .replace(/<button[\s\S]*?<\/button>/g,'')
    .replace(/<a\s[^>]*href="#[^"]*"[^>]*>[\s\S]*?<\/a>/g,'');
   w.document.write('<!DOCTYPE html><html lang="'+(isAr()?'ar':'en')+'" dir="'+(isAr()?'rtl':'ltr')+'"><head><meta charset="utf-8"><title>'+esc(L('تقييم فردي استرشادي','Indicative single valuation'))+'</title><style>table{border-collapse:collapse}th,td{border:1px solid #999;padding:4px 8px;text-align:start}.pill{border:1px solid #999;border-radius:999px;padding:0 8px}.table-scroll{overflow-x:auto}</style></head><body style="font-family:sans-serif;line-height:1.8">'+_printBody+fraChecklistHTML()+'</body></html>');
   w.document.close();w.focus();});}}
 bindGovResultButtons();
 if(_form)_form.addEventListener('submit',e=>{e.preventDefault();captureGovSingle();
  const out=$('govSingleResult'),queueBtn=$('govSingleQueue');
  const ent=ENTITIES[govSingle.entity]||ENTITIES[0];
  const raw=rawOf();const emptyRef=!raw.referenceid;
  if(!window.DCGovBulk){out.textContent=L('محرك التقييم لم يُحمّل بعد — انتظر لحظة ثم أعد المحاولة.','Valuation engine not loaded yet — wait a moment and retry.');return;}
  const r=window.DCGovBulk.valueSingle(raw,ent.ar,ent.en);
  if(!r.ok){govSingleLast=null;govSingleStale=false;govSingleRefusal=r.reason;if(queueBtn)queueBtn.disabled=true;
   out.innerHTML=govSingleResultHTML();persistGovSingle();return;}
  govSingleRefusal='';govSingleLast=r;govSingleStale=false;
  govSingleSnapshot=JSON.stringify({e:govSingle.entity,raw});
  if(emptyRef)r.notes=(r.notes||[]).concat([{ar:'المرجع كان فارغًا — استُخدم مرجع تلقائي: '+r.ref+'.',en:'Reference was empty — automatic reference used: '+r.ref+'.'}]);
  if(queueBtn)queueBtn.disabled=false;
  out.innerHTML=govSingleResultHTML();bindGovResultButtons();persistGovSingle();});
 const _exBtn=$('govSingleExample');
 if(_exBtn)_exBtn.addEventListener('click',()=>{govSingle={entity:govSingle.entity,ref:'GOV-EXAMPLE',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:120,beds:3,baths:2,asking:12000000};
  govGuideNote=L('مثال عملي ببيانات توضيحية فقط — ليست حالة حقيقية.','Worked example with illustrative data only — not a real case.');
  renderGov();const f=$('govSingleForm');if(f)f.requestSubmit();});
 const _clr=$('govSingleClear');
 if(_clr)_clr.addEventListener('click',()=>{govSingle={entity:govSingle.entity,ref:'',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:'',beds:'',baths:'',asking:''};
  govSingleLast=null;govSingleStale=false;govSingleRefusal='';govGuideNote='';persistGovSingle();renderGov();const r=$('govSingleRef');if(r)r.focus({preventScroll:true});});
 const _qb=$('govSingleQueue');
 if(_qb)_qb.addEventListener('click',()=>{if(!govSingleLast||govSingleStale||!window.DCGovBulk)return;const ent=ENTITIES[govSingle.entity]||ENTITIES[0];
  if(window.DCGovBulk.addSingleToQueue(govSingleLast,ent.ar,ent.en)){_qb.disabled=true;const out=$('govSingleResult');
   /* D225: append a node — innerHTML += would destroy Print/Download listeners. */
   if(out&&!$('govQueuedPill')){out.appendChild(document.createElement('br'));
    const pill=document.createElement('span');pill.className='pill good';pill.id='govQueuedPill';
    pill.textContent=L('أُضيفت النتيجة إلى قائمة المراجعة بالأسفل — اعتماد أو تعليم من هناك.','Result added to the review queue below — approve or flag it there.');
    out.appendChild(pill);}
   const _q=$('govReviewQueue');if(_q)_q.setAttribute('tabindex','-1');
   _scrollTo('govReviewQueue','govReviewQueue');}});
 el.querySelectorAll('[data-est]').forEach(inp=>inp.addEventListener('input',()=>{estVals[inp.dataset.est][+inp.dataset.i]=(typeof window!=='undefined'&&window.dcParseNum)?window.dcParseNum(inp.value):parseFloat(inp.value);renderEst();}));
 const rs=$('estReset'); if(rs)rs.addEventListener('click',()=>{estVals=null;renderGov();});
 renderEst();
 if(window.DCGovBulk&&window.DCGovBulk.refreshChrome)window.DCGovBulk.refreshChrome();
}

function renderEst(){
 const out=$('estOut'); if(!out||!estVals)return;
 const errs=estValidate(estVals);  // D210
 document.querySelectorAll('[data-est]').forEach(inp=>{
  const bad=errs.some(e=>e.includes(EST_INPUTS.find(([k])=>k===inp.dataset.est)?.[isAr()?1:2]||'\0'));
  inp.setAttribute('aria-invalid',bad?'true':'false');inp.classList.toggle('dc-invalid',bad);});
 if(errs.length){  // invalid state: no citable range is printed at all
  out.innerHTML=`<p><span class="pill warn">${L('مدخلات غير صالحة — لا نطاق قابل للاستشهاد حتى تُصحَّح','Invalid inputs — no citable range until corrected')}</span></p>
  <ul>${errs.map(e=>'<li>'+esc(e)+'</li>').join('')}</ul>
  <p class="small muted">${L('القواعد: كل القيم ≥ صفر؛ النسب بين 0 و100؛ منخفض ≤ أوسط ≤ مرتفع في كل صف؛ والزمن بمساعدة المنظومة لا يتجاوز الزمن اليدوي. لا تُقيَّد القيم بصمت.','Rules: every value ≥ 0; percentages 0–100; Low ≤ Base ≤ High in every row; assisted time must not exceed manual time. Values are never silently clamped.')}</p>`;
  return;}
 const r=estCompute(estVals);
 /* D435: citable range is always low→high. Scenario columns are input
    Low/Base/High; outputs need not be monotonic (assisted time is an inverse
    driver), so the citable range is min→max across the three scenarios and
    is LTR-isolated so RTL rendering never shows it high→low. */
 const row=(ar,en,f)=>{const num=x=>parseFloat(String(f(x)).replace(/[^0-9.\-]/g,''))||0;const vals=[r[0],r[1],r[2]];const lo=vals.reduce((a,b)=>num(b)<num(a)?b:a),hi=vals.reduce((a,b)=>num(b)>num(a)?b:a);return `<tr><td>${L(ar,en)}</td><td>${f(r[0])}</td><td>${f(r[1])}</td><td>${f(r[2])}</td><td><b><bdi dir="ltr">${f(lo)} – ${f(hi)}</bdi></b></td></tr>`;};
 out.innerHTML=`<div class="table-scroll"><table><thead><tr><th>${L('المخرج','Output')}</th><th>${L('منخفض','Low')}</th><th>${L('أوسط (داخل النطاق)','Base (inside range)')}</th><th>${L('مرتفع','High')}</th><th>${L('النطاق القابل للاستشهاد','Citable range')}</th></tr></thead><tbody>
 ${row('طلبات معالَجة (طلب/سنة)','Processed requests (/year)',x=>fmt(x.processed))}
 ${row('وقت موفر (ساعة/سنة)','Time saved (hours/year)',x=>fmt(x.hours))}
 ${row('وقت موفر (سنة عمل/سنة)','Time saved (staff-years/year)',x=>fmt2(x.years))}
 ${row('منازعات متفاداة (حالة/سنة)','Disputes avoided (cases/year)',x=>fmt(x.disputes))}
 ${row('قيمة وقت عمل محرَّر (جنيه/سنة) — ليست توفيرًا نقديًا','Freed staff-time value (EGP/year) — not a cash saving',x=>fmt(x.value))}
 </tbody></table></div><p class="small muted">${L('يُستشهد بالنطاق كاملًا فقط (من الأدنى إلى الأعلى دائمًا)، والسيناريو الأوسط داخل النطاق لا بدلًا منه. الأعمدة منخفض/أوسط/مرتفع لترتيب قيم المدخلات؛ وزمن بمساعدة المنظومة عامل عكسي (زيادته تخفض الوقت الموفَّر)، لذا قد لا تتصاعد المخرجات مع الأعمدة — النطاق القابل للاستشهاد مرتب من الأدنى إلى الأعلى عبر السيناريوهات الثلاثة. الأثر صفر عند تبنٍّ صفر.','Cite the full range only (always low to high); the base scenario sits inside the range, never instead of it. Low/Base/High order the input values; assisted time is an inverse driver (more of it means less time saved), so outputs need not rise across the columns — the citable range is sorted low to high across the three scenarios. Impact is zero at zero adoption.')}</p>`;
}

/* ---------------- FRA 191 standards page + checklist ---------------- */
function fraRows(){
 const v=(typeof state!=='undefined'&&state)?state.valuation:null;
 let cityN=null;
 try{if(v&&typeof DATA!=='undefined'&&DATA)cityN=DATA.aggregates.filter(r=>r.city===v.cityEn&&(typeof aggregateAllowed==='undefined'||aggregateAllowed(r))).reduce((a,r)=>a+(+r.n_listings||0),0);}catch(e){}
 const thin=cityN!==null&&cityN<20;
 const districtWarn=v&&(!v.district||v.district==='غير محدد');
 const R=(ar,en,st,noteAr,noteEn)=>({ar,en,st,noteAr:noteAr||'',noteEn:noteEn||''});
 return [
  R('الأصل محدد: المدينة والمحافظة والنوع والمساحة','Asset identified: city, governorate, type, area','partial',
    districtWarn?'الحي/المنطقة غير محدد — حدّد الحي في نموذج التقييم قبل الاعتماد على هذا التقرير.':'العنوان/سند الملكية غير واردين في التقرير.',
    districtWarn?'District not specified — specify it in the valuation form before relying on this report.':'Address/title are not in the report.'),
  R('الغرض من التقييم','Valuation purpose','partial','تقدير استرشادي لغرض الاسترشاد العام، لا لغرض تمويلي أو قضائي أو محاسبي.','Indicative estimate for general guidance, not for financing, judicial or accounting purposes.'),
  R('تاريخ إنشاء التقرير','Report creation date','covered'),
  R('أساس القيمة','Basis of value','not','لا يُذكر أساس قيمة رسمي؛ التقدير توقّع نموذجي مقابل أسعار الطلب.','No formal basis of value is stated; the estimate is a model prediction against asking prices.'),
  R('أعلى وأفضل استخدام','Highest and best use','not'),
  R('الأسلوب: السوق (نموذج + مماثلات)','Approach: Market (model + comparables)',thin?'partial':'covered',
    'الدخل: غير مغطى (الإيجار لا يُشتق من البيع). التكلفة: مرجع سياقي فقط، لا تدخل في الرقم.','Income: not covered (rent is not derived from sale). Cost: context reference only, not in the number.'),
  R('البيانات ومصادرها','Data and sources',thin?'partial':'covered','%%LISTINGS%% إعلانات طلب منظفة؛ أحدث شهر %%LATEST_MONTH%%.','%%LISTINGS%% cleaned asking listings; latest month %%LATEST_MONTH%%.'),
  R('العوامل البيئية والاجتماعية والحوكمة','ESG factors','not'),
  R('الحقوق والقيمة الإيجارية','Rights and market rent','partial','فحوص الملكية إرشادية فقط؛ الإيجار استرشادي منفصل.','Title checks are guidance only; rent is a separate indicative figure.'),
  R('المنهجية والخطأ معلنان','Method and error disclosed','covered','الأساس أسعار طلب؛ MAPE المدمج %%MAPE_R%%% عشوائي / %%MAPE_C%%% حجب كمبوندات.','Asking-price basis; compact-model MAPE %%MAPE_R%%% random / %%MAPE_C%%% compound holdout.'),
  R('الاستقلال والإفصاح والمراجعة والحفظ','Independence, disclosure, review, retention','not','من اختصاص التقييم المرخّص؛ لا مقيّم ولا أرشيف خادمي هنا.','Belongs to licensed valuation; no valuer or server archive here.'),
  R('هوية المقيّم وتوقيعه','Valuer identity and signature','not','تقدير استرشادي آلي بلا مقيّم مرخّص.','Automated indicative estimate with no licensed valuer.')];
}
function fraChecklistHTML(){
 const rows=fraRows();
 const stTxt={covered:L('✓ مغطاة','✓ covered'),partial:L('◐ جزئيًا','◐ partial'),not:L('✗ غير مغطاة','✗ not covered')};
 const counts={covered:0,partial:0,not:0}; rows.forEach(r=>counts[r.st]++);
 return `<h3>${L('قائمة تحقق هذا التقرير مقابل عناصر الإطار العام للمعايير المصرية للتقييم العقاري (قرار الهيئة 191 لسنة 2026)','Checklist of this report against the general-framework elements of the Egyptian Real Estate Valuation Standards (FRA Decision 191 of 2026)')}</h3>
 <p class="small">${L(`المغطاة ${counts.covered}، جزئيًا ${counts.partial}، غير المغطاة ${counts.not} من 12. القائمة ليست إعلان التزام بالقرار؛ المنصة تقدير استرشادي آلي وليست تقييمًا مرخّصًا.`,`${counts.covered} covered, ${counts.partial} partial, ${counts.not} not covered of 12. This is not a declaration of compliance; the platform is an indicative automated estimate, not a licensed valuation.`)}</p>
 <div class="table-scroll"><table><thead><tr><th>#</th><th>${L('العنصر','Element')}</th><th>${L('الحالة','Status')}</th><th>${L('ملاحظة','Note')}</th></tr></thead><tbody>
 ${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(L(r.ar,r.en))}</td><td>${stTxt[r.st]}</td><td class="small">${esc(L(r.noteAr,r.noteEn))}</td></tr>`).join('')}
 </tbody></table></div>`;
}
function renderStandards(){
 const el=$('applyStandards'); if(!el)return;
 el.innerHTML=`<div class="kicker">FRA 191/2026</div><h2>${L8('المعايير المهنية','Professional Standards','Normes professionnelles','Профессиональные стандарты','专业标准','専門基準','전문 표준','Berufsstandards')}</h2>${draftNote()}
 <div class="panel"><p><b>${L('المعايير المصرية للتقييم العقاري — الإصدار الثاني، الصادرة بموجب قرار مجلس إدارة الهيئة العامة للرقابة المالية رقم 191 لسنة 2026، والمعلنة في 12 سبتمبر 2026. الجهة المصدرة: الهيئة العامة للرقابة المالية (FRA)، برئاسة الدكتور إسلام عزام.',
 'The Egyptian Real Estate Valuation Standards — Second Edition, issued under FRA Board Decision No. 191 of 2026, announced 12 September 2026. Issuing body: the Financial Regulatory Authority (FRA), chaired by Dr. Islam Azzam.')}</b></p>
 <p>${L('نُشر القرار في الوقائع المصرية بالعدد 210 الصادر في 23 سبتمبر 2026، فيُعمل به من اليوم التالي (24 سبتمبر 2026، تاريخ مستنتج من قاعدة الهيئة). وأصدر القرار نفسه أول معايير مصرية لتقييم الآلات والمعدات والبنية التحتية (22 سبتمبر 2026). ومنح قرار مجلس الإدارة رقم 217 لسنة 2026 مهلة حتى 31 مارس 2027 لتوفيق الأوضاع. النص الكامل للقرار والدليل المصاحب (أكثر من 140 صفحة) لم يُعثر على نسخة قابلة للتنزيل منهما حتى 12 ديسمبر 2026؛ لذلك لا تُذكر هنا أرقام مواد غير موثقة ولا يُربط بنص قرار غير متحقق منه.',
 'The Decision was published in the Official Gazette, Issue No. 210 of 23 September 2026, effective the following day (24 September 2026, derived from the FRA rule). The same Decision issued the first Egyptian machinery/equipment/infrastructure standards (22 September 2026). FRA Board Decision 217/2026 granted a grace period until 31 March 2027. No downloadable full text or companion manual (140+ pages) was found by 12 December 2026; therefore no unverified article numbers are cited here and no unverified decision text is linked.')}</p>
 <p><a href="https://fra.gov.eg" target="_blank" rel="noopener">fra.gov.eg</a></p></div>
 <div class="panel"><h3>${L('ما هذه المعايير وماذا تتضمن؟','What are these standards and what do they contain?')}</h3>
 <p>${L('هي الإطار المهني الذي أصدرته الهيئة لتنظيم أعمال التقييم العقاري في مصر، متوافقة مع المعايير الدولية للتقييم (IVS) السارية منذ 2025 ومواءمة للأطر التشريعية المصرية. تحدد نطاق العمل: وضوح الأصل، ودقة المعلومات ومصادرها، والغرض والتاريخ، والعوامل البيئية والاجتماعية؛ وتتيح اختيار أساس التقييم المناسب وتحديد أعلى وأفضل استخدام؛ وتعتمد ثلاثة أساليب رئيسية — السوق والدخل والتكلفة — يختار المقيّم منها واحدًا أو أكثر وفق تعريف القيمة والغرض، مع تشجيع أساليب متعددة عند قصور البيانات. وتشترط بيانات واقعية قابلة للتحقق ومراعاة عوامل ESG، وتتناول الحقوق المرتبطة بالعقار وقواعد القيمة الإيجارية السوقية وتقييم العقارات تحت التطوير، وتضع حدًا أدنى لعناصر كل تقرير مع التوثيق والمراجعة وحفظ السجلات، وتلزم بأخلاقيات مهنية وكفاءة واستقلال وإفصاح عن تعارض المصالح، مع الاحتفاظ بمواد التقييم 5 سنوات على الأقل من تاريخ التقرير أو سنتين من آخر إجراءات قضائية متعلقة.',
 'The professional framework issued by the FRA to regulate real-estate valuation in Egypt, aligned with the International Valuation Standards (IVS) in force since 2025 and adapted to Egyptian law. It defines scope of work (asset identification, data accuracy/sources, purpose and date, environmental/social factors), basis-of-value selection and highest-and-best-use, and three primary approaches — Market, Income and Cost — chosen according to the value definition and purpose, with multiple approaches encouraged where data is insufficient. It requires verifiable factual data and ESG consideration, covers property rights, market-rent rules and under-development valuation, sets a mandatory baseline of report elements with documentation, review and record retention, and binds valuers to ethics, competence, independence and conflict disclosure, retaining valuation material at least 5 years from the report date or 2 years after related legal proceedings.')}</p>
 <h3>${L('من الملزَم بها؟','Who is bound?')}</h3>
 <p>${L('خبراء التقييم العقاري المقيدون بسجلات الهيئة عند مباشرة أعمال التقييم للأنشطة الخاضعة لإشرافها، والشركات والجهات المالية غير المصرفية والشركات المقيد لها أسهم بالبورصات المصرية عند تقييم أصولها العقارية.',
 'FRA-registered real-estate valuation experts for regulated activities, and non-banking financial institutions and EGX-listed companies when valuing their real-estate assets.')}</p>
 <h3>${L('كيف يسترشد تقرير هذه المنصة بالمعايير؟','How does this platform’s report follow the standards?')}</h3>
 <p>${L('يُسترشد بالمعايير كإطار مهني عام لضمان جودة التقدير، دون اشتراط الالتزام الحرفي بقالب تقريري محدد — وهي الصيغة الرسمية في إجابات تحدي RE-01. تقريرنا يتبع عناصر الإطار العام (تحديد الأصل، التاريخ، شرح الأسلوب السوقي والبيانات ومصادرها، الإفصاح عن حدود الخطأ) دون ادعاء أنه قالب الهيئة الاسترشادي أو تقييم مرخّص. العناصر غير المغطاة موسومة بصراحة في قائمة التحقق أدناه وفي كل تقرير مطبوع.',
 'The standards are used as a general professional framework to assure estimate quality, without requiring literal adherence to a fixed report template — the official RE-01 answer wording. Our report follows the framework elements (asset identification, date, market approach, data and sources, error disclosure) without claiming to be the Authority’s guidance template or a licensed valuation. Uncovered elements are plainly marked in the checklist below and in every printed report.')}</p>
 <h3>${L('حدود هذا التقدير — اقرأ قبل الاعتماد عليه','Limits of this estimate — read before relying on it')}</h3>
 <ul>
 <li>${L('تقدير استرشادي آلي، ليس تقييمًا صادرًا عن خبير مقيد لدى الهيئة، ولا يغني عن التقييم المرخّص عند الحاجة (تمويل، قوائم مالية، نزاع، تصرف رسمي).','An indicative automated estimate, not a valuation by an FRA-registered expert, and no substitute for a licensed valuation where needed (finance, financial statements, dispute, formal disposal).')}</li>
 <li>${L('الأخطاء المعلنة محسوبة مقابل أسعار الطلب في %%LISTINGS%% إعلانات منظفة، لا مقابل صفقات منفذة ولا قيم مرجعية معتمدة. لا توجد لدينا بيانات صفقات منفذة.','Published errors are measured against asking prices in %%LISTINGS%% cleaned listings, not executed transactions or approved reference values. We hold no executed-transaction data.')}</li>
 <li>${L('أسلوب السوق فقط؛ لا أسلوب دخل (الإيجار لا يُشتق من سعر البيع) ولا أسلوب تكلفة كطريقة تقييم. لا ESG في الرقم، ولا أعلى وأفضل استخدام، ولا أساس قيمة رسمي.','Market Approach only; no Income Approach (rent is never derived from sale price) and no Cost Approach as a valuation method. No ESG in the number, no highest-and-best-use, no formal basis of value.')}</li>
 <li>${L('إحداثيات الموقع للقرب فقط ولا تدخل في رقم التقدير. لا معاينة ميدانية ولا حفظ سجلات 5 سنوات في هذه النسخة — الحسابات داخل متصفحك.','Pin coordinates are for proximity only and do not enter the estimate. No field inspection and no 5-year record retention in this version — calculations run in your browser.')}</li>
 <li>${L('عند غياب البيانات يمتنع التقرير عن رقم بدل اختلاقه؛ والعينة الرقيقة تُعلَّم وتُخفَّض الثقة.','Where data is absent the report abstains rather than inventing a number; thin samples are flagged and confidence reduced.')}</li></ul></div>
 <div class="panel" id="fraCheckStandards">${fraChecklistHTML()}</div>`;
}
function renderFraCheck(){
 const el=$('applyFraCheck'); if(!el)return;
 const v=(typeof state!=='undefined'&&state)?state.valuation:null;
 el.innerHTML=v?`<div class="panel" style="margin-top:16px">${fraChecklistHTML()}<p class="small"><a href="#standards">${L('صفحة المعايير المهنية كاملة','Full Professional Standards page')}</a></p></div>`:'';
}

/* ---------------- Independent rent section ---------------- */
const RENT_META=[["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "New Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "A", "median", 1], ["Cairo", "Cairo", "B", "average", 1], ["Cairo", "Cairo", "B", "average", 1], ["Cairo", "Cairo", "B", "average", 1], ["Cairo", "Cairo", "B", "average", 1], ["Giza", "Giza", "B", "average", 1], ["Giza", "Giza", "B", "average", 1], ["Giza", "Giza", "B", "average", 1], ["Giza", "Giza", "B", "average", 1], ["Cairo", "New Cairo", "B", "average", 1], ["Cairo", "New Cairo", "B", "average", 1], ["Cairo", "New Cairo", "B", "average", 1], ["Cairo", "New Cairo", "B", "average", 1], ["Alexandria", "Alexandria", "B", "average", 1], ["Alexandria", "Alexandria", "B", "average", 1], ["Alexandria", "Alexandria", "B", "average", 1], ["Alexandria", "Alexandria", "B", "average", 1], ["South Sinai", "Sharm El Sheikh", "B", "average", 1], ["South Sinai", "Sharm El Sheikh", "B", "average", 1], ["South Sinai", "Sharm El Sheikh", "B", "average", 1], ["South Sinai", "Sharm El Sheikh", "B", "average", 1], ["Dakahlia", "Mansoura", "B", "unstated", 1], ["Dakahlia", "Mansoura", "B", "unstated", 1], ["Dakahlia", "Mansoura", "B", "unstated", 1], ["Dakahlia", "Mansoura", "B", "unstated", 1], ["Gharbia", "Tanta", "B", "unstated", 1], ["Gharbia", "Tanta", "B", "unstated", 1], ["Gharbia", "Tanta", "B", "unstated", 1], ["Gharbia", "Tanta", "B", "unstated", 1], ["Red Sea", "Hurghada", "B", "unstated", 1], ["Red Sea", "Hurghada", "B", "unstated", 1], ["Red Sea", "Hurghada", "B", "unstated", 1], ["Red Sea", "Hurghada", null, "unstated", 0], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", "typical", 1], ["Cairo", "Cairo", "B", null, 1], ["Cairo", "Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", null, 1], ["Cairo", "New Cairo", "B", "median", 1], ["Giza", "6th of October", "B", "median", 1], ["Giza", "Giza", "B", "median", 1], ["Giza", "Sheikh Zayed", "B", "median", 1], ["Cairo", "Cairo", "B", "median", 1], ["Alexandria", "Alexandria", "B", "median", 1], ["Giza", "6th of October", "B", "median", 1], ["Cairo", "New Cairo", "B", "median", 1], ["Cairo", "Cairo", "B", "median", 1], ["Alexandria", "Alexandria", "B", "median", 1], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], ["Cairo", "New Cairo", null, null, 0], [null, null, null, null, 0], [null, null, null, null, 0], [null, null, null, null, 0], ["Giza", "Giza", null, null, 0], [null, null, null, null, 0], [null, null, null, null, 0]];
const RENT_ZONE_GOV=["Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Cairo", "Alexandria", "Alexandria", "Alexandria", "Giza", "Red Sea", "Red Sea", "South Sinai", "South Sinai", "Matrouh", "Matrouh", "Matrouh", "Matrouh", "Dakahlia", "Gharbia", "Sharqia", "Asyut", "Qalyubia", "Kafr El Sheikh", "Monufia", "Beheira", "Port Said", "Suez", "Ismailia", "Damietta", "Beni Suef", "Faiyum", "Minya", "Sohag", "Qena", "Aswan", "Luxor", "North Sinai", "New Valley"];

/* D235: key-based rent metadata — each RENT_META / RENT_ZONE_GOV entry is
   bound to its data row by a content key, so reordering data.json rows can
   never silently re-tier a segment. A row whose key is unknown gets no
   tier/eligibility (abstain), never a wrong label. */
const RENT_META_KEYS=["Cairo - Zamalek|not_stated|not_stated|unfurnished|75000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Manial|not_stated|not_stated|unfurnished|25000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Maadi|not_stated|not_stated|unfurnished|25000|3000|70000|2026-Q3 (Jul-Sep)", "Cairo - Heliopolis|not_stated|not_stated|unfurnished|25000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Downtown Cairo|not_stated|not_stated|unfurnished|25000|4000|50000|2026-Q3 (Jul-Sep)", "Cairo - New Cairo|not_stated|not_stated|unfurnished|24000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Nasr City|not_stated|not_stated|unfurnished|20000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Nozha|not_stated|not_stated|unfurnished|18000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Zahraa Maadi|not_stated|not_stated|unfurnished|17000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Shorouk|not_stated|not_stated|unfurnished|15000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Mokattam|not_stated|not_stated|unfurnished|14000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Rod El Farag|not_stated|not_stated|unfurnished|11500|null|null|2026-Q3 (Jul-Sep)", "Cairo - Hadayek El Qobba|not_stated|not_stated|unfurnished|10000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Sahel|not_stated|not_stated|unfurnished|9500|null|null|2026-Q3 (Jul-Sep)", "Cairo - Sayeda Zeinab|not_stated|not_stated|unfurnished|9000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Helwan|not_stated|not_stated|unfurnished|8000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Zeitoun|not_stated|not_stated|unfurnished|7750|null|null|2026-Q3 (Jul-Sep)", "Cairo - Shubra|not_stated|not_stated|unfurnished|7000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Ain Shams|not_stated|not_stated|unfurnished|7000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Badr City|not_stated|not_stated|unfurnished|6000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Matareya|not_stated|not_stated|unfurnished|5250|null|null|2026-Q3 (Jul-Sep)", "Cairo - 15 May City|not_stated|not_stated|unfurnished|5000|null|null|2026-Q3 (Jul-Sep)", "Cairo - Amiriya|not_stated|not_stated|unfurnished|4500|null|null|2026-Q3 (Jul-Sep)", "Cairo - Salam City|not_stated|not_stated|unfurnished|4250|null|null|2026-Q3 (Jul-Sep)", "Cairo - Marg|not_stated|not_stated|unfurnished|3500|null|null|2026-Q3 (Jul-Sep)", "Cairo Governorate (overall)|not_stated|not_stated|unfurnished|10000|null|null|2026-Q3 (Jul-Sep)", "Cairo - city centre|1|not_stated|not_stated|12462|8000|15000|past 12-18 months; last update 2026-11-27", "Cairo - outside centre|1|not_stated|not_stated|11792|8000|20000|past 12-18 months; last update 2026-11-27", "Cairo - city centre|3|not_stated|not_stated|24714|16000|35000|past 12-18 months; last update 2026-11-27", "Cairo - outside centre|3|not_stated|not_stated|18688|12000|35000|past 12-18 months; last update 2026-11-27", "Giza - city centre|1|not_stated|not_stated|6833|3000|10000|past 12-18 months; last update 2026-11-20", "Giza - outside centre|1|not_stated|not_stated|4000|2000|5000|past 12-18 months; last update 2026-11-20", "Giza - city centre|3|not_stated|not_stated|14000|8000|20000|past 12-18 months; last update 2026-11-20", "Giza - outside centre|3|not_stated|not_stated|7000|5000|10000|past 12-18 months; last update 2026-11-20", "New Cairo - city centre|1|not_stated|not_stated|16000|12000|20000|past 12-18 months; last update 2026-11-13", "New Cairo - outside centre|1|not_stated|not_stated|12750|8000|18000|past 12-18 months; last update 2026-11-13", "New Cairo - city centre|3|not_stated|not_stated|28500|18000|35000|past 12-18 months; last update 2026-11-13", "New Cairo - outside centre|3|not_stated|not_stated|17170|11000|25000|past 12-18 months; last update 2026-11-13", "Alexandria - city centre|1|not_stated|not_stated|7556|5000|18000|past 12-18 months; last update 2026-11-20", "Alexandria - outside centre|1|not_stated|not_stated|3625|2000|5000|past 12-18 months; last update 2026-11-20", "Alexandria - city centre|3|not_stated|not_stated|16000|10000|35000|past 12-18 months; last update 2026-11-20", "Alexandria - outside centre|3|not_stated|not_stated|7527|4800|15000|past 12-18 months; last update 2026-11-20", "Sharm El Sheikh - city centre|1|not_stated|not_stated|18752|17504|20000|past 12-18 months; last update 2026-11-20", "Sharm El Sheikh - outside centre|1|not_stated|not_stated|15293|14587|16000|past 12-18 months; last update 2026-11-20", "Sharm El Sheikh - city centre|3|not_stated|not_stated|32087|29173|35000|past 12-18 months; last update 2026-11-20", "Sharm El Sheikh - outside centre|3|not_stated|not_stated|28128|26256|30000|past 12-18 months; last update 2026-11-20", "Mansoura - city centre|1|not_stated|not_stated|6250|4000|12000|past 18 months; last update 2026-11-20", "Mansoura - outside centre|1|not_stated|not_stated|3425|2500|9000|past 18 months; last update 2026-11-20", "Mansoura - city centre|3|not_stated|not_stated|10750|7000|25000|past 18 months; last update 2026-11-20", "Mansoura - outside centre|3|not_stated|not_stated|5875|3000|12000|past 18 months; last update 2026-11-20", "Tanta - city centre|1|not_stated|not_stated|3333|3000|4000|past 18 months; last update 2026-11-20", "Tanta - outside centre|1|not_stated|not_stated|1833|1500|2000|past 18 months; last update 2026-11-20", "Tanta - city centre|3|not_stated|not_stated|7667|6000|10000|past 18 months; last update 2026-11-20", "Tanta - outside centre|3|not_stated|not_stated|3625|3000|5000|past 18 months; last update 2026-11-20", "Hurghada - city centre|1|not_stated|not_stated|11407|null|null|past 18 months; last update 2026-11-20", "Hurghada - outside centre|1|not_stated|not_stated|6274|null|null|past 18 months; last update 2026-11-20", "Hurghada - city centre|3|not_stated|not_stated|11842|null|null|past 18 months; last update 2026-11-20", "Hurghada - outside centre|3|not_stated|not_stated|29629|null|null|last update 2026-11-20", "Fifth Settlement (New Cairo)|studio|not_stated|not_stated|null|18000|25000|2026-08 ranges; page updated 2026-12-02", "Fifth Settlement (New Cairo)|1|not_stated|not_stated|null|22000|32000|2026-08 ranges; page updated 2026-12-02", "Fifth Settlement (New Cairo)|2|not_stated|not_stated|null|28000|48000|2026-08 ranges; page updated 2026-12-02", "Fifth Settlement (New Cairo)|3|not_stated|not_stated|null|40000|70000|2026-08 ranges; page updated 2026-12-02", "Fifth Settlement (New Cairo)|studio|not_stated|furnished|null|20000|30000|2026 guide", "Fifth Settlement (New Cairo)|2|not_stated|furnished|null|30000|55000|2026 guide", "Fifth Settlement (New Cairo)|3|not_stated|furnished|null|70000|null|2026 guide", "Fifth Settlement - Mivida compound|not_stated|not_stated|unfurnished|null|45000|75000|2026 guide", "Fifth Settlement - Mivida compound|not_stated|not_stated|furnished|null|50000|140000|2026 guide", "Fifth Settlement - Hyde Park compound|not_stated|not_stated|unfurnished|null|28000|45000|2026 guide", "Fifth Settlement - Hyde Park compound|not_stated|not_stated|furnished|null|35000|75000|2026 guide", "Fifth Settlement - Stone Residence compound|not_stated|not_stated|unfurnished|null|30000|45000|2026 guide", "Fifth Settlement - Stone Residence compound|not_stated|not_stated|furnished|null|35000|90000|2026 guide", "Fifth Settlement - Katameya Dunes compound|not_stated|not_stated|unfurnished|null|85000|null|2026 guide", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|not_stated|under_150_m2|not_stated|35000|null|null|2026 guide; checked 2026-12-03", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|not_stated|150_249_m2|not_stated|62000|null|null|2026 guide; checked 2026-12-03", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|not_stated|250_m2_plus|not_stated|138000|null|null|2026 guide; checked 2026-12-03", "Cairo - Maadi (portal guide)|not_stated|not_stated|not_stated|50000|null|null|2026 guide; checked 2026-12-03", "Cairo - Zamalek (portal guide)|not_stated|not_stated|not_stated|74000|null|null|2026 guide; checked 2026-12-03", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|1-2|not_stated|not_stated|44000|null|null|2026 guide; checked 2026-12-03", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|3|not_stated|not_stated|50000|null|null|2026 guide; checked 2026-12-03", "Cairo (portal listings guide, Maadi/Zamalek-heavy)|4_plus|not_stated|not_stated|140000|null|null|2026 guide; checked 2026-12-03", "Cairo - Maadi|2|not_stated|furnished|null|35000|80000|2026-05", "Cairo - Zamalek (Nile view)|2|not_stated|furnished|null|45000|110000|2026-05", "New Cairo compound|3|not_stated|not_stated|null|50000|120000|2026-05", "New Cairo|2|not_stated|not_stated|54978|null|null|page updated 2026-Q2; rent table undated", "6th of October|2|not_stated|not_stated|44737|null|null|page updated 2026-Q2; rent table undated", "Mohandessin (Giza)|2|not_stated|not_stated|39886|null|null|page updated 2026-Q2; rent table undated", "Sheikh Zayed|2|not_stated|not_stated|38808|null|null|page updated 2026-Q2; rent table undated", "Heliopolis|2|not_stated|not_stated|22099|null|null|page updated 2026-Q2; rent table undated", "Alexandria|2|not_stated|not_stated|19943|null|null|page updated 2026-Q2; rent table undated", "6th of October|3|not_stated|not_stated|66836|null|null|2026-H2; page last update Dec 2026 (values via search index; direct fetch data table did not load)", "New Cairo|3|not_stated|not_stated|61446|null|null|2026-H2; page last update Dec 2026 (values via search index; direct fetch data table did not load)", "Cairo|3|not_stated|not_stated|53361|null|null|2026-H2; page last update Dec 2026 (values via search index; direct fetch data table did not load)", "Alexandria|3|not_stated|not_stated|25872|null|null|2026-H2; page last update Dec 2026 (values via search index; direct fetch data table did not load)", "New Cairo - Investors Area|studio|not_stated|furnished|null|18000|28000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|studio|not_stated|unfurnished|null|15000|23000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|1|not_stated|furnished|null|28000|42000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|1|not_stated|unfurnished|null|23000|35000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|2|not_stated|furnished|null|45000|65000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|2|not_stated|unfurnished|null|38000|55000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|3|not_stated|furnished|null|60000|85000|2026 guide; checked 2026-12-03", "New Cairo - Investors Area|3|not_stated|unfurnished|null|50000|70000|2026 guide; checked 2026-12-03", "Egypt - governorates and new cities (Sakan Lakol Al-Masriyeen 9 rental programme)|not_stated|75_100_m2|not_stated|null|null|null|applications Sep-Nov 2026", "6th of October and New Cairo|not_stated|not_stated|not_stated|null|null|null|2026-Q3", "Egypt (CBRE)|not_stated|not_stated|not_stated|null|null|null|2026", "Giza Governorate (Marsad Omran)|not_stated|not_stated|unfurnished|null|null|null|2026-Q3", "All governorates outside Greater Cairo and Alexandria|by_rooms|by_area_band|furnished_vs_unfurnished|null|null|null|2026", "Egypt nationwide|by_rooms|by_area_band|furnished_vs_unfurnished|null|null|null|2026"];
const RENT_ZONE_KEYS=["القاهرة (وسيط المدينة)|Cairo (city median)|80|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الزمالك|Zamalek|426|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "المنيل|Manial|146|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "المعادي|Maadi|141|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "القاهرة الجديدة|New Cairo|139|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "مدينة نصر|Nasr City|133|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "وسط البلد|Downtown|122|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "مصر الجديدة|Heliopolis|120|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "زهراء المعادي|Zahraa Maadi|106|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "النزهة|Nozha|200|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "المقطم|Mokattam|86|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "السيدة زينب|Sayeda Zeinab|88|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "روض الفرج|Rod El Farag|80|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "حلوان|Helwan|80|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الزيتون|Zeitoun|80|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الساحل|Sahel|78|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "حدائق القبة|Hadayek El Qobba|75|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الشروق|Shorouk|70|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "شبرا|Shubra|59|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "عين شمس|Ain Shams|57|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الأميرية|Amiriya|56|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "السلام|Salam|48|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "المطرية|Matariya|45|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "مدينة 15 مايو|15 May City|45|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "المرج|Marg|36|null|null|null|2026-Q3|Marsad Omran Cairo Rent Index", "الإسكندرية (وسيط المدينة)|Alexandria (city median)|60|null|null|null|2026-Q2|Marsad Omran Alexandria Rent Index", "حي وسط الإسكندرية|Alexandria Wasat|148|null|null|null|2026-Q2|Marsad Omran Alexandria Rent Index", "العامرية|Amreya|35|null|null|null|2026-Q2|Marsad Omran Alexandria Rent Index", "الجيزة (وسيط المدينة)|Giza (city median)|64|null|null|null|2026-Q2|Marsad Omran Giza Rent Index", "الغردقة — وسط المدينة (شقة غرفة)|Hurghada centre (1BR)|null|6000|20000|11379|2026-11|Numbeo contributor data (34 entries)", "الغردقة — خارج الوسط (شقة غرفة)|Hurghada outside centre (1BR)|null|5000|10848|6263|2026-11|Numbeo contributor data (34 entries)", "شرم الشيخ — وسط المدينة (شقة غرفة)|Sharm El Sheikh centre (1BR)|null|17694|20000|18847|2026-11|Numbeo contributor data (14 entries)", "شرم الشيخ — خارج الوسط (شقة غرفة)|Sharm El Sheikh outside centre (1BR)|null|14745|16000|15372|2026-11|Numbeo contributor data (14 entries)", "العلمين الجديدة — إيجار سنوي (أمثلة الحي اللاتيني)|New Alamein annual contract (Latin District examples)|null|18000|24000|20000|2026|Published annual-rent examples 120-158m²", "العلمين الجديدة — سكن مصر (طرح حكومي)|New Alamein Sakan Misr (government offering)|null|13480|16231|14855|2026|Sakan Misr offering 110-130m² first year", "مرسى مطروح — وسط المدينة (شقة غرفة)|Marsa Matrouh centre (1BR)|null|7445|7445|7445|2026-11|CityCost user-input estimate", "مرسى مطروح — خارج الوسط (شقة غرفة)|Marsa Matrouh outside centre (1BR)|null|3408|3408|3408|2026-11|CityCost user-input estimate", "المنصورة — شقة غير مفروشة (استرشادي)|Mansoura unfurnished (indicative)|null|2500|5000|3750|2026|Aqaar24 indicative ranges", "طنطا — شقة غير مفروشة (استرشادي)|Tanta unfurnished (indicative)|null|2500|4500|3500|2026|Aqaar24 indicative ranges", "الزقازيق — شقة غير مفروشة (استرشادي)|Zagazig unfurnished (indicative)|null|2500|4500|3500|2026|Aqaar24 indicative ranges", "أسيوط — شقة مفروشة (استرشادي)|Asyut furnished (indicative)|null|2800|5000|3900|2026|Aqaar24 indicative ranges", "بنها (القليوبية)|Banha (Qalyubia)|null|3306|5727|4516|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "كفر الشيخ|Kafr El Sheikh|null|3074|6756|4915|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "شبين الكوم (المنوفية)|Shibin El Kom (Menoufia)|null|3517|6766|5142|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "دمنهور (البحيرة)|Damanhur (Beheira)|null|1492|2537|2014|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "بورسعيد|Port Said|null|3759|7098|5428|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "السويس|Suez|null|2336|4412|3374|2026-11|Numbeo via Rewire Nov 2026 — عينة مساهمين صغيرة", "الإسماعيلية|Ismailia|null|1500|4250|2875|2026-11|Numbeo Oct 2026 — 12 مدخلًا من مساهمين", "دمياط|Damietta|null|1192|1517|1354|2026-11|CityCost Dec 2026 — تقديرات مدخلات مستخدمين", "بني سويف|Beni Suef|null|2000|3750|2875|2026-11|Numbeo Oct 2025 — 16 مدخلًا من مساهمين", "الفيوم|Fayoum|null|5266|9928|7597|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "المنيا|Minya|null|3253|6506|4880|2026-11|LivingCost Nov 2026 — نموذج تقديري", "سوهاج|Sohag|null|3593|6590|5092|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "قنا|Qena|null|3514|7808|5661|2026-11|LivingCost Nov 2026 — نموذج تقديري", "أسوان|Aswan|null|8160|10880|9520|2026-11|Numbeo via Rewire 2026 — يميل للمفروش السياحي", "الأقصر|Luxor|null|5000|9000|7000|2026-11|ExpatWhy May 2026 — مفروش البر الغربي، تقدير تحريري", "العريش (شمال سيناء)|Arish (North Sinai)|null|3891|7637|5764|2026-11|CityCost Nov 2026 — تقديرات مدخلات مستخدمين", "الخارجة (الوادي الجديد)|Kharga (New Valley)|null|3046|5168|4107|2026-11|لا مسح محلي موثوق — مرجع أقرب مدينة ممسوحة (سوهاج)"];
/* D276: absent JSON fields normalise to 'null' (the embedded keys embed
   null); String(undefined)='undefined' made all 58 zone keys unreachable. */
const _rentKeyPart=x=>(x===undefined||x===null)?'null':String(x);
const rentSegKey=r=>[r.location,r.rooms,r.area_band,r.furnished,r.median,r.low,r.high,r.period].map(_rentKeyPart).join('|');
const rentZoneKey=z=>[z.ar,z.en,z.per,z.low,z.high,z.mid,z.period,z.src].map(_rentKeyPart).join('|');
const RENT_META_BY_KEY=(()=>{const m={};RENT_META_KEYS.forEach((k,i)=>{if(!(k in m))m[k]=RENT_META[i]});return m;})();
const RENT_ZONE_GOV_BY_KEY=(()=>{const m={};RENT_ZONE_KEYS.forEach((k,i)=>{if(!(k in m))m[k]=RENT_ZONE_GOV[i]});return m;})();
let rentSel={gov:'Cairo',city:'New Cairo',loc:'New Cairo - city centre',ptype:'Apartment',rooms:'3',area:120,furn:'any'};
let rentLast=null;
function rentSegments(){
 if(typeof DATA==='undefined'||!DATA||!DATA.bundle)return [];
 return (DATA.bundle.rent_segments||[]).map((r,i)=>{const m=RENT_META_BY_KEY[rentSegKey(r)]||[];return Object.assign({},r,{_row:i,_gov:m[0],_city:m[1],_tier:m[2],_central:m[3],_eligible:!!m[4]});});
}
function rentRank(rows,sel){
 const furnRank=r=>sel.furn==='any'?(r.furnished==='not_stated'?0:1):(r.furnished===sel.furn?0:1);
 const cityLevel=r=>r.location===sel.city||r.location==='Cairo - '+sel.city||/Governorate \(overall\)$/.test(r.location);
 const score=r=>(r._tier==='A'?0:1000)+(r.median!=null?0:(r.low!=null&&r.high!=null?100:200))+furnRank(r)*10+(cityLevel(r)?0:1);
 return rows.slice().sort((a,b)=>score(a)-score(b)||a._row-b._row);
}
function rentEstimate(sel){
 const segs=rentSegments(),elig=segs.filter(r=>r._eligible);
 const inLoc=elig.filter(r=>r.location===sel.loc);
 const band=sel.area<150?'under_150_m2':sel.area<250?'150_249_m2':'250_m2_plus';
 const locHasBands=inLoc.some(r=>r.area_band!=='not_stated'&&r.area_band!=='by_area_band');
 const bandOk=r=>!locHasBands||r.area_band==='not_stated'||r.area_band===band;
 let pool=inLoc.filter(r=>(sel.rooms==='any'?r.rooms==='not_stated':r.rooms===sel.rooms)&&bandOk(r));
 let row=rentRank(pool.filter(r=>sel.furn==='any'?true:r.furnished===sel.furn),sel)[0];
 if(row)return{level:'L0',row};
 row=rentRank(pool,sel)[0]; if(row)return{level:'L1',row};
 pool=inLoc.filter(r=>r.rooms==='not_stated'&&bandOk(r));
 row=rentRank(pool,sel)[0]; if(row)return{level:'L2',row};
 const inCity=elig.filter(r=>r._city===sel.city&&r.location!==sel.loc);
 const isCentre=r=>/city centre|outside centre/.test(r.location);
 const pools=sel.rooms==='any'?[inCity.filter(r=>r.rooms==='not_stated')]
   :[inCity.filter(r=>r.rooms===sel.rooms),inCity.filter(r=>r.rooms==='not_stated')];
 for(const cands of pools){row=rentRank(cands.filter(isCentre),sel)[0]||rentRank(cands.filter(r=>!isCentre(r)),sel)[0];
  if(row)return{level:'L3',row};}
 return{level:null,row:null};
}
function rentWhy(R,sel){
 if(!R||R.median==null)return '';
 const segs=rentSegments().filter(r=>r._eligible&&r.median!=null);
 const fam=r=>(r.source||'').split(' https')[0].split(' (')[0].trim();
 const sameFam=segs.filter(r=>fam(r)===fam(R)&&r._row!==R._row);
 const items=[];
 const add=(ar,en,alt)=>{if(alt)items.push({ar,en,alt,diff:R.median-alt.median,pct:(R.median-alt.median)/alt.median*100});else items.push({ar,en,alt:null});};
 // rooms: same location+furnishing, nearest different rooms
 const roomAlts=sameFam.filter(r=>r.location===R.location&&r.furnished===R.furnished&&r.rooms!==R.rooms&&/^\d/.test(r.rooms));
 roomAlts.sort((a,b)=>Math.abs(parseInt(a.rooms)-parseInt(R.rooms||'3'))-Math.abs(parseInt(b.rooms)-parseInt(R.rooms||'3')));
 add(L('الغرف','Bedrooms'),L('الغرف','Bedrooms'),/^\d/.test(R.rooms)?roomAlts[0]:null);
 // centre vs outside
 const opp=/city centre/.test(R.location)?R.location.replace('city centre','outside centre'):/outside centre/.test(R.location)?R.location.replace('outside centre','city centre'):null;
 add(L('وسط المدينة مقابل خارج الوسط','City centre vs outside centre'),L('وسط المدينة مقابل خارج الوسط','City centre vs outside centre'),
   opp?sameFam.find(r=>r.location===opp&&r.rooms===R.rooms):null);
 // city: Cairo reference (Giza if in Cairo), same rooms/furnishing/position
 const pos=/city centre/.test(R.location)?'city centre':/outside centre/.test(R.location)?'outside centre':null;
 const refCity=R._city==='Cairo'?'Giza':'Cairo';
 const cityAlt=pos?sameFam.find(r=>r._city===refCity&&r.rooms===R.rooms&&r.location.includes(pos))
   :sameFam.find(r=>r._city===refCity&&r.rooms===R.rooms&&(r.location===refCity||r.location==='Cairo - '+refCity));
 if(cityAlt)add(L('المدينة','City'),L('المدينة','City'),cityAlt);
 // furnishing + area: quantified only with a real pair
 const furnAlt=sameFam.find(r=>r.location===R.location&&r.rooms===R.rooms&&r.furnished!==R.furnished&&r.furnished!=='not_stated'&&R.furnished!=='not_stated');
 add(L('التأثيث','Furnishing'),L('التأثيث','Furnishing'),furnAlt||null);
 const areaAlt=sameFam.find(r=>r.location===R.location&&r.rooms===R.rooms&&r.furnished===R.furnished&&r.area_band!==R.area_band&&r.area_band!=='not_stated');
 add(L('المساحة','Area'),L('المساحة','Area'),areaAlt||null);
 const measured=items.filter(i=>i.alt).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff)).slice(0,5);
 const unmeasured=items.filter(i=>!i.alt);
 return `<h3>${L('لماذا هذا الرقم؟','Why this number?')}</h3>
 <p class="small muted">${L('المساهمات تقريبية، محسوبة بتغيير عامل واحد في كل مرة بين شريحتين حقيقيتين من عائلة المصدر نفسها، ولا تجمع بدقة إلى الرقم لأن العوامل تتفاعل معًا. ليست هذه قيم SHAP؛ ولا يوجد نموذج إيجار مدرّب تُحسب منه قيم SHAP.',
 'Contributions are approximate, computed by changing one factor at a time between two real segments from the same source family, and do not sum exactly to the figure because factors interact. These are not SHAP values; there is no trained rent model from which SHAP values could be computed.')}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('العامل','Factor')}</th><th>${L('الشريحة البديلة الحقيقية','Real alternative segment')}</th><th>${L('الأثر','Effect')}</th></tr></thead><tbody>
 ${measured.map(i=>`<tr><td>${esc(i.ar)}</td><td>${esc(rentPlaceLabel(i.alt.location))} — ${fmt(i.alt.median)} ${L('جنيه/شهر','EGP/month')}</td><td>${i.diff>=0?'+':''}${fmt(i.diff)} (${i.pct>=0?'+':''}${i.pct.toFixed(1)}%)</td></tr>`).join('')}
 ${unmeasured.map(i=>`<tr><td>${esc(i.ar)}</td><td colspan="2">${L('لم يُقاس — لا يوجد زوج شرائح في البيانات يفرّق هذا العامل وحده.','Not quantified — no pair of segments in the data isolates this factor alone.')}</td></tr>`).join('')}
 </tbody></table></div>`;
}
const RENT_GOV_AR={Cairo:'القاهرة',Giza:'الجيزة',Alexandria:'الإسكندرية','South Sinai':'جنوب سيناء',Dakahlia:'الدقهلية',Gharbia:'الغربية','Red Sea':'البحر الأحمر',Matrouh:'مطروح',Sharqia:'الشرقية',Asyut:'أسيوط',Qalyubia:'القليوبية','Kafr El Sheikh':'كفر الشيخ',Monufia:'المنوفية',Beheira:'البحيرة','Port Said':'بورسعيد',Suez:'السويس',Ismailia:'الإسماعيلية',Damietta:'دمياط','Beni Suef':'بني سويف',Faiyum:'الفيوم',Minya:'المنيا',Sohag:'سوهاج',Qena:'قنا',Aswan:'أسوان',Luxor:'الأقصر','North Sinai':'شمال سيناء','New Valley':'الوادي الجديد'};
function rentPlaceLabel(v){if(!isAr()||!v)return v;let s=String(v);
 const pairs=[['New Cairo - city centre','القاهرة الجديدة — وسط المدينة'],['New Cairo - outside centre','القاهرة الجديدة — خارج الوسط'],['New Cairo - Investors Area','القاهرة الجديدة — منطقة المستثمرين'],['Fifth Settlement','التجمع الخامس'],['city centre','وسط المدينة'],['outside centre','خارج الوسط'],['Investors Area','منطقة المستثمرين'],['compound','كمبوند'],['Governorate (overall)','المحافظة (إجمالي)'],['portal guide','دليل بوابة'],['portal listings guide, Maadi/Zamalek-heavy','دليل إعلانات بوابة، أغلبه المعادي/الزمالك'],['Nile view','إطلالة نيلية'],['All governorates outside Greater Cairo and Alexandria','كل المحافظات خارج القاهرة الكبرى والإسكندرية'],['Egypt - governorates and new cities (Sakan Lakol Al-Masriyeen 9 rental programme)','مصر — المحافظات والمدن الجديدة (برنامج سكن لكل المصريين 9)'],['Egypt nationwide','مصر كلها'],['6th of October and New Cairo','6 أكتوبر والقاهرة الجديدة']];
 pairs.forEach(([en,ar])=>{s=s.split(en).join(ar);});
 try{if(typeof DATA!=='undefined'&&DATA&&DATA.city_ar)Object.entries(DATA.city_ar).sort((a,b)=>b[0].length-a[0].length).forEach(([en,ar])=>{s=s.split(en).join(ar);});}catch(e){}
 Object.entries(RENT_GOV_AR).sort((a,b)=>b[0].length-a[0].length).forEach(([en,ar])=>{s=s.split(en).join(ar);});
 const districts={Maadi:'المعادي',Zamalek:'الزمالك',Heliopolis:'مصر الجديدة','Nasr City':'مدينة نصر',Shorouk:'الشروق','Badr City':'مدينة بدر','15 May City':'مدينة 15 مايو','Ain Shams':'عين شمس',Amiriya:'الأميرية',Helwan:'حلوان',Manial:'المنيل',Marg:'المرج',Matareya:'المطرية',Mokattam:'المقطم',Nozha:'النزهة','Rod El Farag':'روض الفرج',Sahel:'الساحل','Salam City':'مدينة السلام','Sayeda Zeinab':'السيدة زينب',Shubra:'شبرا','Zahraa Maadi':'زهراء المعادي',Zeitoun:'الزيتون','Downtown Cairo':'وسط القاهرة','Hadayek El Qobba':'حدائق القبة',Hurghada:'الغردقة',Mansoura:'المنصورة',Tanta:'طنطا','Sharm El Sheikh':'شرم الشيخ',Mohandessin:'المهندسين'};
 Object.entries(districts).sort((a,b)=>b[0].length-a[0].length).forEach(([en,ar])=>{s=s.split(en).join(ar);});
 return s;}
function rentFieldLabel(v){const m={not_stated:L('غير مذكور في المصدر','not stated'),furnished:L('مفروش','furnished'),unfurnished:L('غير مفروش','unfurnished'),furnished_vs_unfurnished:L('مفروش مقابل غير مفروش','furnished vs unfurnished'),under_150_m2:L('أقل من 150 م²','under 150 m²'),'150_249_m2':L('150–249 م²','150–249 m²'),'250_m2_plus':L('250 م² فأكثر','250 m²+'),'75_100_m2':L('75–100 م²','75–100 m²'),by_area_band:L('حسب فئة المساحة','by area band'),by_rooms:L('حسب الغرف','by rooms'),'4_plus':L('4 فأكثر','4+'),'1-2':L('1–2','1–2'),studio:L('استوديو','studio')};return m[v]||v;}
function renderRentSection(){
 const el=$('applyRent'); if(!el)return;
 const segs=rentSegments();
 const govs=[...new Set(segs.filter(r=>r._eligible).map(r=>r._gov))];
 if(!govs.includes(rentSel.gov))rentSel.gov=govs[0]||'Cairo';
 const cities=[...new Set(segs.filter(r=>r._eligible&&r._gov===rentSel.gov).map(r=>r._city))];
 if(!cities.includes(rentSel.city))rentSel.city=cities.includes('New Cairo')?'New Cairo':cities[0];
 const locs=[...new Set(segs.filter(r=>r._eligible&&r._city===rentSel.city).map(r=>r.location))];
 if(!locs.includes(rentSel.loc))rentSel.loc=locs.includes('New Cairo - city centre')?'New Cairo - city centre':locs[0];
 const opt=(v,cur,label)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(label||v)}</option>`;
 el.innerHTML=`<div class="kicker">${L('الإيجار بذات الأهمية','Rent as an equal section')}</div><h2>${L8('الإيجار الشهري','Monthly Rent','Loyer mensuel','Ежемесячная аренда','月租金','月額賃料','월 임대료','Monatsmiete')}</h2>${draftNote()}
 <p class="muted">${L('كل أرقام الإيجار هنا استرشادية، من بيانات إيجار فقط، ولا تُشتق أبدًا من سعر البيع. تنبيه: قسم التقييم فيه أيضًا اختصار سريع لشريحة إيجار؛ البابان من بيانات الإيجار نفسها لكن بشرائح مختلفة (مثلًا وسيط القاهرة الجديدة %%RENT_MED%% هناك مقابل متوسط وسط المدينة 3 غرف %%RENT_AVG%% هنا)، فتختلف الأرقام بحسب الشريحة والمصدر والمقياس — وكل رقم موسوم. لا يوجد نموذج إيجار مدرّب. الرقم هو الرقم الوسطي لشريحة واحدة مطابقة (وسيط أو متوسط أو قيمة معتادة كما يصفه مصدره)، وصفوف المستوى ب الاستشهادية تُنتج أرقامًا موسومة بدرجتها ومصدرها وفترتها.',
 'Every rent figure here is indicative, from rent data only, and is never derived from a sale price. Note: the valuation section also has a quick rent-slice shortcut; both doors use the same rent data but different segment slices (e.g. New Cairo median %%RENT_MED%% there vs centre 3-room average %%RENT_AVG%% here), so figures differ by segment, source and measure — each is labelled. There is no trained rent model. The figure is the central figure of one matching segment (median, average or typical, as its source describes it); Tier B citation-grade rows produce figures labelled by tier, source and period.')}</p>
 <form class="panel" id="applyRentForm" novalidate><h3>${L('مقدّر الإيجار الشهري','Monthly Rent Estimator')}</h3>
 <div class="row"><div><label for="rentGov">${L('المحافظة','Governorate')}</label><select id="rentGov">${govs.map(g=>opt(g,rentSel.gov,rentPlaceLabel(g))).join('')}</select></div>
 <div><label for="rentCity">${L('المدينة','City')}</label><select id="rentCity">${cities.map(c=>opt(c,rentSel.city,rentPlaceLabel(c))).join('')}</select></div></div>
 <div class="row"><div><label for="rentLoc2">${L('الموقع / الشريحة','Location / segment')}</label><select id="rentLoc2">${locs.map(x=>opt(x,rentSel.loc,rentPlaceLabel(x))).join('')}</select></div>
 <div><label for="rentType">${L('نوع العقار','Property type')}</label><select id="rentType">
 ${opt('Apartment',rentSel.ptype,L('شقة','Apartment'))}${opt('Villa',rentSel.ptype,L('فيلا','Villa'))}${opt('Studio',rentSel.ptype,L('استوديو','Studio'))}${opt('Duplex',rentSel.ptype,L('دوبلكس','Duplex'))}</select></div></div>
 <div class="row"><div><label for="rentRooms2">${L('الغرف','Bedrooms')}</label><select id="rentRooms2">
 ${opt('any',rentSel.rooms,L('أي عدد','Any'))}${opt('studio',rentSel.rooms,L('استوديو','Studio'))}${opt('1',rentSel.rooms,'1')}${opt('2',rentSel.rooms,'2')}${opt('3',rentSel.rooms,'3')}${opt('4_plus',rentSel.rooms,L('4 فأكثر','4+'))}</select></div>
 <div><label for="rentFurn2">${L('التأثيث','Furnishing')}</label><select id="rentFurn2">
 ${opt('any',rentSel.furn,L('أي حالة','Any'))}${opt('furnished',rentSel.furn,L('مفروش','Furnished'))}${opt('unfurnished',rentSel.furn,L('غير مفروش','Unfurnished'))}</select></div></div>
 <label for="rentArea2">${L('المساحة م²','Area m²')}</label><input id="rentArea2" type="text" inputmode="decimal" autocomplete="off" min="1" max="2000" value="${isFinite(rentSel.area)?rentSel.area:''}">
 <div class="actions"><button class="btn-gold" type="submit" id="rentGo">${L('اعرض الإيجار الاسترشادي','Show indicative rent')}</button></div>
 <div id="applyRentResult" class="result" aria-live="polite"></div><div id="applyRentWhy"></div></form>
 <div class="panel"><h3>${L('بطاقة المنهجية — الإيجار الاسترشادي','Methodology card — indicative rent')}</h3>
 <p>${L('المصدر: %%RENT_VALID%% شريحة صالحة من أصل %%RENT_SEG%% شرائح إيجار في بيانات المنصة (%%RENT_EXCL%% مستبعدة أبدًا ولا تُعرض كأرقام) + %%RENT_ZONES%% مؤشر منطقة. كل شريحة تحمل مصدرها وفترتها كما وردت. القاعدة: الرقم الوسطي لشريحة واحدة مطابقة بسلّم مطابقة موسوم المستوى (L0 مطابقة تامة ← L3 بديل في المدينة نفسها ← مؤشر منطقة منفصل ← لا بيانات)؛ لا نموذج مدرّب، ولا اشتقاق من سعر البيع، ولا متوسط بين مصادر، ولا وسيط محسوب من نطاق. النطاق هو نطاق المصدر الموثق للشريحة نفسها؛ إن غاب قيل «لا نطاق موثق». الحدود: لا صفقات منفذة؛ لا شريحة مفروشة برقم وسطي؛ المساحة بلا أثر إلا في 3 شرائح من دليل بوابة واحدة؛ الاستوديو نطاق فقط؛ الشرائح تغطي %%RENT_SEG_GOVS%% محافظات فقط وبقية المحافظات مؤشرات مناطق استرشادية منفصلة.',
 'Sources: %%RENT_VALID%% eligible segments of %%RENT_SEG%% rent segments in the platform data (%%RENT_EXCL%% always excluded, never shown as figures) + %%RENT_ZONES%% zone indicators. Every segment carries its source and period as stated. Rule: the central figure of one matching segment down a labelled matching ladder (L0 exact → L3 same-city fallback → separate zone indicator → no data); no trained model, never derived from a sale price, never averaged across sources, never a median computed from a range. The range is the source’s documented range for that segment; if absent, the page says so. Limits: no executed transactions; no furnished segment carries a central figure; area matters in only 3 segments from one portal guide; studio is range-only; segments cover only %%RENT_SEG_GOVS%% governorates, the rest have separate indicative zone indicators.')}</p></div>`;
 const upd=()=>{rentSel={gov:$('rentGov').value,city:$('rentCity').value,loc:$('rentLoc2').value,ptype:$('rentType').value,rooms:$('rentRooms2').value,area:(typeof window!=='undefined'&&window.dcParseNum)?window.dcParseNum($('rentArea2').value):parseFloat($('rentArea2').value),furn:$('rentFurn2').value};};
 $('rentGov').addEventListener('change',()=>{upd();rentSel.city='';rentSel.loc='';renderRentSection();});
 $('rentCity').addEventListener('change',()=>{upd();rentSel.loc='';renderRentSection();});
 $('applyRentForm').addEventListener('submit',e=>{e.preventDefault();upd();showRent();});
 if(rentLast)showRent(true);
}
function showRent(keep){
 const out=$('applyRentResult'),why=$('applyRentWhy'); if(!out)return;
 const sel=rentSel;
 if(!(sel.area>0&&sel.area<=2000)){rentLast=null;out.textContent=L('أدخل مساحة صالحة أكبر من صفر وحتى 2000 م²؛ لم يُحسب أي إيجار.','Enter a valid area above 0 and up to 2000 m²; no rent was calculated.');why.innerHTML='';return;}
 if(sel.ptype!=='Apartment'){out.innerHTML=`<b>${L('لا بيانات كافية — لا رقم','Not enough data — no figure')}</b><br>${L('كل شرائح الإيجار الـ%%RENT_SEG%% شقق؛ لا رقم مستعار من نوع آخر.','All %%RENT_SEG%% rent segments are apartments; no figure is borrowed from another type.')}`;why.innerHTML='';rentLast=null;return;}
 const {level,row}=rentEstimate(sel);
 if(!row){
  const zones=(typeof DATA!=='undefined'&&DATA&&DATA.rent_zones)||[];
  /* D343: locality/rooms-aware zone fallback — never the first zone in the
     governorate. Score by selected city/locality + centre/outside; a zone
     with no locality match is suppressed, and any rooms mismatch is named. */
  const _norm=s=>String(s||'').toLowerCase().replace(/\s*\([^)]*\)\s*/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
  const _locN=_norm(sel.loc),_cityN=_norm(sel.city);
  const _score=z=>{const zn=_norm(z.en);let s=0;
   if(zn&&(_locN.includes(zn)||zn.includes(_cityN)&&_cityN))s+=60;
   if(zn===_cityN||zn===_cityN+' city median')s+=60;
   const zo=/outside/.test(z.en||''),zc=/centre/.test(z.en||'')&&!zo; /* D343: 'outside centre' is not centre */
   const lc=/city centre/.test(sel.loc||''),lo=/outside centre/.test(sel.loc||'');
   if((zc&&lc)||(zo&&lo))s+=25; if((zc&&lo)||(zo&&lc))s-=60;
   if(/1BR/.test(z.en||'')&&(sel.rooms==='1'||sel.rooms==='studio'))s+=10;
   return s;};
  const _cands=zones.map(x=>Object.assign({},x,{_gov:RENT_ZONE_GOV_BY_KEY[rentZoneKey(x)]}))
   .filter(x=>x._gov===sel.gov).map(x=>({x,s:_score(x)})).sort((a,b)=>b.s-a.s);
  const z=(_cands.length&&_cands[0].s>=40)?_cands[0].x:null;
  const _roomsMismatch=z&&/1BR/.test(z.en||'')&&sel.rooms!=='1'&&sel.rooms!=='studio'&&sel.rooms!=='any';
  /* D380: name furnishing and centre/outside specificity of the zone figure */
  const _zFurn=z?(/unfurnished/i.test(z.en||'')?'unfurnished':/furnished/i.test(z.en||'')?'furnished':null):null;
  const _furnWarn=z&&sel.furn!=='any'&&_zFurn&&_zFurn!==sel.furn
   ?' <span class="pill warn">'+L('تنبيه: مؤشر المنطقة لشقة '+( _zFurn==='unfurnished'?'غير مفروشة':'مفروشة')+'، وأنت اخترت '+(sel.furn==='furnished'?'مفروشة':'غير مفروشة')+' — التأثيث المختار غير مطبق على هذا الرقم.',
     'Caution: this zone indicator is for an '+_zFurn+' unit and you selected '+sel.furn+' — your furnishing selection was not applied to this figure.')+'</span>'
   :(z&&sel.furn!=='any'&&!_zFurn?' <span class="pill warn">'+L('تنبيه: مؤشر المنطقة لا يذكر التأثيث — اختيارك (مفروش/غير مفروش) غير مطبق على هذا الرقم.',
     'Caution: this zone indicator does not state furnishing — your furnished/unfurnished selection was not applied to this figure.')+'</span>':'');
  const _selCentre=/city centre/.test(sel.loc||''),_selOutside=/outside centre/.test(sel.loc||'');
  const _zOutside=z&&/outside/.test(z.en||''),_zCentre=z&&/centre/.test(z.en||'')&&!_zOutside;
  const _centreWarn=z&&(_selCentre||_selOutside)&&!_zCentre&&!_zOutside
   ?' <span class="pill warn">'+L('تنبيه: مؤشر المنطقة لا يفرّق بين وسط المدينة وخارج الوسط — الرقم نفسه لاختيارك ('+(_selCentre?'وسط المدينة':'خارج الوسط')+') وللآخر.',
     'Caution: this zone indicator does not distinguish city centre from outside centre — the same figure applies to your selection ('+(_selCentre?'city centre':'outside centre')+') and to the other.')+'</span>'
   :(z&&((_zCentre&&_selOutside)||(_zOutside&&_selCentre))?' <span class="pill warn">'+L('تنبيه: مؤشر المنطقة ل'+(_zCentre?'وسط المدينة':'خارج الوسط')+'، لا لاختيارك.',
     'Caution: this zone indicator is for '+(_zCentre?'the city centre':'outside the centre')+', not your selection.')+'</span>':'');
  const _cityMedWarn=z&&/city median/i.test(z.en||'')
   ?' <span class="pill warn">'+L('تنبيه: هذا وسيط مدينة عام، لا رقم خاص بموقعك المختار.',
     'Caution: this is a whole-city median, not a figure for your selected locality.')+'</span>':'';
  out.innerHTML=`<b>${L('لا بيانات كافية — لا رقم','Not enough data — no figure')}</b>`+(z?`<br>${L('مؤشر منطقة (منفصل — ليس رقم الشريحة المطلوبة، ولا يطابق غرفك/تأثيثك بالضرورة)','Zone indicator (separate — not the requested segment figure, and not necessarily your rooms/furnishing)')}: ${esc(isAr()?z.ar:z.en)} — ${z.per?fmt(z.per*sel.area)+' '+L('جنيه شهريًا','EGP/month')+' ('+z.per+' '+L('جنيه/م²','EGP/m²')+' × '+sel.area+' م²)':fmt(z.low)+' – '+fmt(z.high)+' '+L('جنيه شهريًا','EGP/month')+(z.mid?' ('+L('وسطي','mid')+' '+fmt(z.mid)+')':'')}. ${L('المصدر','Source')}: ${esc(z.src||'')}؛ ${L('الفترة','Period')}: ${esc(z.period||'')}.${_roomsMismatch?' <span class="pill warn">'+L('تنبيه: مؤشر المنطقة لشقة غرفة واحدة، وليس لعدد الغرف المختار — لم تُطبَّق غرفك أو مساحتك عليه.','Caution: this zone indicator is for a 1-bedroom unit, not your selected room count — your rooms/area were not applied to it.')+'</span>':''}${_furnWarn}${_centreWarn}${_cityMedWarn}`
   :`<br>${L('لا مؤشر منطقة مطابق لموقعك المختار في هذه المحافظة — لا يُعرض رقم منطقة أخرى بدلًا منه.','No zone indicator matches your selected locality in this governorate — no other locality’s figure is shown instead.')}`);
  why.innerHTML='';rentLast=null;return;}
 rentLast={level,row,sel:Object.assign({},sel)};
 const centralKind={median:L('وسيط كما ورد في المصدر','median as stated by the source'),average:L('متوسط كما ورد في المصدر — ليس وسيطًا','average as stated by the source — not a median'),typical:L('قيمة معتادة كما وردت في المصدر','typical value as stated by the source'),unstated:L('قيمة وسطية كما وردت في المصدر — المقياس غير مذكور','central figure as stated — measure not stated')}[row._central||'unstated'];
 let main;
 if(row.median!=null)main=`<span class="big">${fmt(row.median)} ${L('جنيه/شهر','EGP/month')}</span> (${centralKind})<br>${L('السنوي حسابًا','Annualised')}: ${fmt(row.median*12)} ${L('جنيه/سنة (×12، حساب صرف لا رقم مصدر)','EGP/year (×12, arithmetic only)')}`;
 else if(row.low!=null&&row.high!=null)main=`<span class="big">${fmt(row.low)} – ${fmt(row.high)} ${L('جنيه/شهر','EGP/month')}</span><br>${L('نطاق بلا رقم وسطي في المصدر — لا يُحسب وسيط أو منتصف من النطاق.','Range with no central figure in the source — no median or midpoint is computed.')}`;
 else if(row.low!=null)main=`<span class="big">${L('من','From')} ${fmt(row.low)} ${L('جنيه/شهر فأكثر','EGP/month')}</span><br>${L('حد أدنى فقط في المصدر، بلا حد أعلى مذكور.','Floor only in the source, no stated ceiling.')}`;
 else main=L('لا رقم وسطي ولا نطاق في هذه الشريحة.','No central figure or range in this segment.');
 const rangeTxt=(row.median!=null&&row.low!=null&&row.high!=null)?`<br>${L('النطاق الموثق في المصدر','Documented source range')}: ${fmt(row.low)} – ${fmt(row.high)} ${L('جنيه/شهر','EGP/month')}.`
   :(row.median!=null?`<br>${L('لا نطاق موثق في المصدر لهذه الشريحة — الرقم الوسطي وحده.','No documented range in the source for this segment — central figure only.')}`:'');
 const perTxt=row.per_m2?`<br>${L('فحص مستقل بسعر المتر (لا يحل محل الرقم الوسطي)','Separate per-m² cross-check (never replaces the central figure)')}: ${row.per_m2} ${L('جنيه/م²','EGP/m²')}${row.median?'؛ '+L('المساحة الضمنية في المصدر نحو','implied source area ≈')+' '+fmt(Math.round(row.median/row.per_m2))+' م²':''}.`:'';
 /* D436: explain the matching level and any fallback at point of use, so a
    reference figure for a different slice is never read as the requested one. */
 const levelTxt={L0:L('L0 — مطابقة تامة: الموقع والغرف والتأثيث كما اخترت.','L0 — exact match: location, rooms and furnishing as selected.'),
  L1:L('L1 — لا توجد شريحة مطابقة تمامًا لاختيارك (الموقع والغرف والتأثيث معًا)؛ الرقم المرجعي أدناه لشريحة قريبة في الموقع والغرف نفسهما لكن بتأثيث مختلف أو غير مذكور في المصدر — لا تقرأه كرقم الشريحة المطلوبة.','L1 — no segment exactly matches your selection (location, rooms and furnishing together); the reference figure below is for a nearby segment at the same location and rooms but with different or unstated furnishing — do not read it as the requested segment’s figure.'),
  L2:L('L2 — لا توجد شريحة لعدد الغرف المختار في هذا الموقع؛ الرقم المرجعي أدناه لشريحة الموقع نفسه دون تحديد غرف في المصدر — لا تقرأه كرقم غرفك.','L2 — no segment for your selected room count at this location; the reference figure below is for the same location with rooms unstated in the source — do not read it as your room count’s figure.'),
  L3:L('L3 — لا توجد شريحة مطابقة في الموقع المختار؛ الرقم المرجعي أدناه بديل من المدينة نفسها (موقع آخر فيها) — لا تقرأه كرقم موقعك المختار.','L3 — no matching segment at the selected location; the reference figure below is a same-city fallback (another location in the city) — do not read it as your selected location’s figure.')}[level]||'';
 const furnWarn=(sel.furn!=='any'&&row.furnished!==sel.furn)?`<br><span class="pill warn">${L('التأثيث غير منعكس في هذا الرقم: اخترت '+(sel.furn==='furnished'?'مفروشًا':'غير مفروش')+' والشريحة المعروضة '+(row.furnished==='furnished'?'مفروشة':row.furnished==='unfurnished'?'غير مفروشة':'غير مذكورة التأثيث في المصدر')+'؛ لا توجد شريحة '+(sel.furn==='furnished'?'مفروشة':'غير مفروشة')+' مطابقة هنا، فهذا رقم مرجعي لشريحة أخرى لا رقم طلبك.','Furnishing is not reflected in this figure: you selected '+sel.furn+' and the segment shown is '+(row.furnished==='not_stated'?'unstated in the source':row.furnished)+'; no matching '+sel.furn+' segment exists here, so this is a reference figure for another segment, not your request’s figure.')}</span>`:'';
 out.innerHTML=`<b>${L('إيجار شهري استرشادي','Indicative monthly rent')}</b> — ${level} · ${row._tier==='A'?L('شريحة مرجعية (المستوى أ)','Benchmark segment (Tier A)'):L('شريحة استشهادية (المستوى ب)','Citation-grade segment (Tier B)')}<br><span class="small muted">${levelTxt} ${L('هذا قسم الإيجار المستقل؛ اختصار الإيجار داخل قسم التقييم شريحة مختلفة من بيانات الإيجار نفسها وقد يعطي رقمًا مختلفًا بمصدر ومقياس مختلفين — كل رقم موسوم بشريحته.','This is the independent rent section; the rent shortcut inside the valuation section is a different slice of the same rent data and may give a different figure from a different source and measure — each figure is labelled with its segment.')}</span><br>${main}${rangeTxt}${perTxt}${furnWarn}
 <br>${L('الموقع','Location')}: ${esc(rentPlaceLabel(row.location))}؛ ${L('الغرف','Bedrooms')}: ${esc(rentFieldLabel(row.rooms))}؛ ${L('التأثيث في المصدر','Furnishing in source')}: ${esc(rentFieldLabel(row.furnished))}؛ ${L('فئة المساحة','Area band')}: ${esc(rentFieldLabel(row.area_band))}.
 <br>${L('المصدر','Source')}: ${esc(row.source||L('غير معروف','unknown'))}؛ ${L('الفترة','Period')}: ${esc(row.period||L('غير معروف','unknown'))}؛ ${L('العينة','Sample')}: ${esc(row.n||L('غير مذكورة','not stated'))}؛ ${L('الثقة','Confidence')}: ${esc(row.confidence||'')}.
 <br><span class="small muted">${L('إيجار معروض استرشادي من بيانات إيجار فقط؛ لا يُشتق من سعر البيع ولا يُدمج مع مصادر أخرى.','Indicative asking rent from rent data only; never derived from a sale price and never merged with other sources.')}</span>`;
 why.innerHTML=rentWhy(row,sel);
}

/* ---------------- Property types (16) ---------------- */
/* D458: type names/labels are structure; counts come from data.json type_counts. */
const TYPES16=[['Apartment','شقة'],['Villa','فيلا'],['Chalet','شاليه'],['Townhouse','تاون هاوس'],
 ['Compound Project','مشروع كمبوند'],['Commercial','تجاري'],['Twin House','توين هاوس'],['Duplex','دوبلكس'],
 ['Studio','استوديو'],['Penthouse','بنتهاوس'],['Hotel Apartment','شقة فندقية'],['Medical','طبي'],
 ['iVilla','آي فيلا'],['Building','مبنى'],['Industrial','صناعي'],['Hotel','فندقي (مستقل)']]
;
function renderTypes(){
 const el=$('applyTypes'); if(!el)return;
 el.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('أنواع العقارات الستة عشر','The sixteen property types')}</h3>
 <p class="small muted">${L('%%TYPES_BACKED%% نوعًا مدعومًا ببيانات (العدد من %%LISTINGS%% إعلانات منظفة؛ و%%UNTYPED%% إعلان بلا نوع) و%%TYPES_NODATA%% نوع مقترح بلا بيانات حاليًا. الأساس: أسعار طلب معلنة، وليست صفقات منفذة. النوع التجاري يشمل الإداري (لا بيانات تدعم الفصل). «مبنى» (%%BUILDING_N%% إعلان) بلا كود نموذج منفصل ويُعامل كغير محدد حتى إعادة تدريب موثقة. الأنواع رقيقة العينة (أقل من 20 إعلانًا، مثل الشقة الفندقية والطبي) قد تعطي تقديرات متطابقة عند المدخلات نفسها إذا لم يفرّق النموذج بينها هناك — التطابق لا يعني تساوي القيمة السوقية، ونتيجة الجهات الحكومية تُفصح عنه لكل صف.',
 '%%TYPES_BACKED%% data-backed types (counts of %%LISTINGS%% cleaned listings; %%UNTYPED%% listing has no type) and %%TYPES_NODATA%% proposed no-data types. Basis: advertised asking prices, not executed transactions. Commercial includes administrative (no data supports a split). “Building” (%%BUILDING_N%% listing) has no separate model code and is treated as unspecified until a documented retrain. Thin-sample types (under 20 listings, e.g. Hotel Apartment and Medical) can produce identical estimates at the same inputs when the model does not split on type there — that coincidence does not mean equal market value, and the government result discloses it per row.')}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('النوع','Type')}</th><th>${L('إعلانات نظيفة','Clean listings')}</th><th>${L('الحالة','Status')}</th></tr></thead><tbody>
 ${TYPES16.map(([en,ar])=>{const n=((typeof DATA!=='undefined'&&DATA&&DATA.type_counts&&DATA.type_counts.counts)||{})[en]??0;return `<tr><td>${esc(L(ar,en))}</td><td>${n} / ${dcFillNums('%%LISTINGS%%')}</td><td>${n===0?`<span class="pill warn">${L('مقترَح — بلا بيانات، لا تقدير','Proposed — no data, no estimate')}</span>`:n<20?`<span class="pill warn">${L('عينة رقيقة (<20)','Thin sample (<20)')}</span>`:`<span class="pill good">${L('مدعوم ببيانات','Data-backed')}</span>`}</td></tr>`}).join('')}
 </tbody></table></div>
 <p><b>${L('الأرض فئة أصول وليست نوع عقار في التقييم.','Land is an asset class, not a valuation type.')}</b> ${L('يلزم لتقييمها: المساحة، الواجهة، الاستخدام المسموح، المرافق، طريق الوصول. الأسعار المنشورة (%%LAND_N%% سعرًا من مصادر رسمية: %%LAND_OFF%% طرح رسمي و%%LAND_IND%% تعريفة رسمية لاستخدام صناعي) سياق فقط وليست تقييمًا.',
 'Valuing it requires area, frontage, permitted use, utilities and road access. Published prices (%%LAND_N%% official-source prices: %%LAND_OFF%% official offerings, %%LAND_IND%% official-tariff industrial) are context only, not a valuation.')}</p></div>`;
  // D245: Industrial/Hotel options labelled in all 8 languages and
  // re-labelled on every render (language switch included).
  const _noDataLabel=v=>{const M={
   Industrial:['صناعي (بلا بيانات)','Industrial (no data)','Industriel (sans données)','Промышленный (нет данных)','工业（无数据）','工業（データなし）','산업용 (데이터 없음)','Industriell (keine Daten)'],
   Hotel:['فندقي مستقل (بلا بيانات)','Hotel standalone (no data)','Hôtel indépendant (sans données)','Отдельный отель (нет данных)','独立酒店（无数据）','独立ホテル（データなし）','독립 호텔 (데이터 없음)','Eigenständiges Hotel (keine Daten)']}[v];
   return (typeof dcL==='function')?dcL(...M):L(M[0],M[1]);};
 let tries=0; const addOpts=()=>{tries++;const sel=$('ptype');
  if(sel&&sel.options.length>3){['Industrial','Hotel'].forEach(v=>{
     let o=[...sel.options].find(x=>x.value===v);
     if(!o){o=document.createElement('option');o.value=v;sel.appendChild(o);}
     o.textContent=_noDataLabel(v);});return;}
  if(tries<100)setTimeout(addOpts,150);};
 addOpts();
}
document.addEventListener('submit',e=>{
 if(!e.target||e.target.id!=='valuationForm')return;
 const t=$('ptype')&&$('ptype').value;
 if(t!=='Industrial'&&t!=='Hotel')return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 try{if(typeof state!=='undefined')state.valuation=null;}catch(err){}
 const out=$('valuationResult');
 const msg=t==='Industrial'
  ?L('لا توجد إعلانات صناعية في بياناتنا (0 إعلان من %%LISTINGS%%). لم يُدرَّب نموذج على هذا النوع، ولا يوجد رقم تقديري. للتقييم يلزم: إعلانات بيع/إيجار لمنشآت صناعية مماثلة، أو تكلفة إحلال مبانٍ صناعية، وسعر أرض المنطقة الصناعية، وحالة التراخيص والاشتراطات البيئية. الأسلوب المعمول به عند توفر البيانات: أسلوب التكلفة أساسًا مع السوق للتحقق، وفق قرار الرقابة المالية 191 لسنة 2026.',
      'No industrial listings exist in our data (0 of %%LISTINGS%%). No model is trained on this type and there is no estimate. Valuation would require comparable industrial sale/rent listings, or industrial replacement costs, industrial-zone land price, and licensing/environmental status. Applicable approach once data exists: primarily cost, with market as a check, per FRA Decision 191/2026.')
  :L('لا توجد فنادق مستقلة في بياناتنا (0 إعلان من %%LISTINGS%%). «شقة فندقية» نوع مختلف ولا تُستخدم بديلًا. لم يُدرَّب نموذج على هذا النوع، ولا يوجد رقم تقديري. للتقييم يلزم: إيرادات تشغيلية (إشغال وأسعار غرف وتكاليف تشغيل)، أو صفقات بيع فنادق مماثلة، وتصنيف الفندق وحالته. الأسلوب المعمول به عند توفر البيانات: أسلوب الدخل أساسًا، وفق قرار الرقابة المالية 191 لسنة 2026.',
      'No standalone hotels exist in our data (0 of %%LISTINGS%%). A “hotel apartment” is a different type and is not a substitute. No model is trained on this type and there is no estimate. Valuation would require operating revenue (occupancy, room rates, operating costs) or comparable hotel sales, plus classification and condition. Applicable approach once data exists: primarily income, per FRA Decision 191/2026.');
 if(out)out.innerHTML=`<span class="pill warn">${L('لا يمكن تقدير هذا النوع حاليًا','This type cannot be valued yet')}</span> ${esc(msg)}`;
 const comp=$('comparables'); if(comp)comp.innerHTML='<p>'+L('لا مماثلات — نوع بلا بيانات.','No comparables — a no-data type.')+'</p>';
 const ex=$('applyExpansion'); if(ex)ex.innerHTML='';
},true);

/* ---------------- Homogeneity index + comparables expansion ---------------- */
let HOMOG=null;
function loadHomog(){return fetch('homogeneity-index.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
 .then(j=>{HOMOG=j;renderHomog();}).catch(()=>{const el=$('applyHomog');if(el)el.innerHTML='<div class="panel"><h3>'+L('مؤشر التجانس','Homogeneity index')+'</h3><p>'+L('تعذر تحميل ملف مؤشر التجانس.','Could not load the homogeneity index file.')+'</p></div>';});}
const bandTxt=b=>({homogeneous:L('متجانسة','Homogeneous'),mixed:L('مختلطة','Mixed'),heterogeneous:L('غير متجانسة','Heterogeneous')}[b]||b);
/* D279: a band is only asserted when it is measurable — price component
   present AND n>=20. Otherwise (121/176 areas lack a price component;
   69 have n=1 and score 100 by construction) the point-of-use label says
   insufficient/indicative and names the unconfirmed band. Numeric index kept. */
function homogBandLabel(a){
 if(!a)return '';
 const priceOk=a.price_level&&a.price_level.score!=null;
 if(priceOk&&a.n_listings>=20)return bandTxt(a.band);
 return L('غير كافية للحكم — استرشادي فقط (النطاق المحسوب «','Insufficient to judge — indicative only (computed band “')
   +bandTxt(a.band)+L('» غير مؤكد','” unconfirmed')
   +(priceOk?'':L('؛ مكوّن السعر غير قابل للقياس','; price component not measurable'))
   +L('، n=',' , n=')+a.n_listings+')';
}
let homogSel={city:'Alexandria',key:'Alexandria|Smouha',filter:'all'};
function renderHomog(){
 const el=$('applyHomog'); if(!el||!HOMOG)return;
 const areas=HOMOG.areas||[];
 const cities=[...new Set(areas.map(a=>a.city))];
 if(!cities.includes(homogSel.city))homogSel.city=cities[0];
 let districts=areas.filter(a=>a.city===homogSel.city&&a.level==='district');
 if(homogSel.filter!=='all')districts=districts.filter(a=>a.band===homogSel.filter);
 if(!districts.some(a=>a.key===homogSel.key))homogSel.key=districts.length?districts[0].key:'';
 const a=areas.find(x=>x.key===homogSel.key);
 const comp=(label,c)=>c&&c.score!=null?`${label}: ${fmt2(c.score)}`:label+': '+L('غير قابل للقياس','not measurable');
 el.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('مؤشر تجانس المناطق في الأطلس','Homogeneity index in the atlas')}</h3>
 <p class="small muted">${(()=>{const _as=areas.filter(a=>a.price_level&&a.price_level.score!=null&&a.n_listings>=20);const _c=b=>_as.filter(a=>a.band===b).length;const _un=areas.filter(a=>a.n_listings>=20&&!(a.price_level&&a.price_level.score!=null)).length;const _dist=areas.filter(a=>a.level==='district').length,_roll=areas.filter(a=>a.level==='city').length,_thin=areas.filter(a=>a.n_listings<20).length;return L(areas.length+' منطقة ('+_dist+' حيًا + '+_roll+' إجمالي مدينة)؛ '+_as.length+' منطقة قابلة للحكم (مكوّن سعر قابل للقياس وn≥20: '+_c('homogeneous')+' متجانسة / '+_c('mixed')+' مختلطة / '+_c('heterogeneous')+' غير متجانسة) و'+_un+' منطقة n≥20 بلا مكوّن سعر قابل للقياس فلا يُؤكَّد نطاقها، و'+_thin+' عينة رقيقة استرشادية فقط. ثلاثة مكونات بأوزان متساوية: السعر (تشتت داخل النوع نفسه)، خليط الأنواع (Herfindahl)، المستوى العمراني (حصة الكمبوند — بديل تقريبي خشن موسوم، لا بيانات عمرانية حقيقية). النطاقات: ≥70 متجانسة، 40–69 مختلطة، <40 غير متجانسة. الأساس أسعار طلب؛ المؤشر غير متحقق مقابل صفقات. صعيد مصر صفر إعلانات فلا مؤشر. الوسيط يبقى الوسيط؛ المؤشر طبقة وصفية فوقه.',
  areas.length+' areas ('+_dist+' districts + '+_roll+' city rollups); '+_as.length+' assertable areas (measurable price component and n≥20: '+_c('homogeneous')+' homogeneous / '+_c('mixed')+' mixed / '+_c('heterogeneous')+' heterogeneous), '+_un+' area(s) with n≥20 but no measurable price component whose band is not asserted, and '+_thin+' thin, indicative-only samples. Three equal-weight components: price (within-type dispersion), type mix (Herfindahl), urban level (compound share — a labelled rough proxy, no real urban data). Bands: ≥70 homogeneous, 40–69 mixed, <40 heterogeneous. Asking-price basis; not validated against transactions. Upper Egypt has zero listings, hence no index. The median stays the median; the index is a descriptive layer above it.')})()}</p>
 <div class="row"><div><label for="homogCity">${L('المدينة','City')}</label><select id="homogCity">${cities.map(c=>`<option value="${esc(c)}" ${c===homogSel.city?'selected':''}>${esc(govCityLabel(c))}</option>`).join('')}</select></div>
 <div><label for="homogFilter">${L('النطاق المحسوب (يشمل غير المؤكد)','Computed band (including unconfirmed)')}</label><select id="homogFilter">
 <option value="all" ${homogSel.filter==='all'?'selected':''}>${L('الكل','All')}</option>
 <option value="homogeneous" ${homogSel.filter==='homogeneous'?'selected':''}>${bandTxt('homogeneous')}</option>
 <option value="mixed" ${homogSel.filter==='mixed'?'selected':''}>${bandTxt('mixed')}</option>
 <option value="heterogeneous" ${homogSel.filter==='heterogeneous'?'selected':''}>${bandTxt('heterogeneous')}</option></select></div></div>
 <label for="homogDistrict">${L('الحي','District')}</label><select id="homogDistrict" ${districts.length?'':'disabled aria-disabled="true"'}>${districts.length?districts.map(d=>`<option value="${esc(d.key)}" ${d.key===homogSel.key?'selected':''}>${esc(govDistrictLabel(d.district))} — ${fmt2(d.index)} (${esc(homogBandLabel(d))})</option>`).join(''):`<option value="">${esc(typeof dcL==='function'?dcL('لا أحياء في هذا النطاق لهذه المدينة — غيّر النطاق أو المدينة.','No districts in this band for this city — change the band or city.','Aucun quartier dans cette bande pour cette ville — changez de bande ou de ville.','В этом диапазоне для этого города нет районов — измените диапазон или город.','该城市在此等级下没有街区——请更改等级或城市。','この都市のこのバンドには地区がありません。バンドか都市を変更してください。','이 도시의 이 등급에는 지구가 없습니다. 등급이나 도시를 바꾸세요.','Keine Stadtteile in diesem Band für diese Stadt — Band oder Stadt ändern.'):L('لا أحياء في هذا النطاق لهذه المدينة.','No districts in this band for this city.'))}</option>`}</select>
 <div class="result" aria-live="polite">${a?`<b>${esc(govCityLabel(a.city))} / ${esc(govDistrictLabel(a.district))}</b> — ${L('مؤشر التجانس','Homogeneity index')} <b>${fmt2(a.index)}</b> (${esc(homogBandLabel(a))})<br>
 ${comp(L('السعر','Price'),a.price_level)} · ${comp(L('خليط الأنواع','Type mix'),a.type_mix)} · ${comp(L('المستوى العمراني (بديل حصة الكمبوند)','Urban level (compound-share proxy)'),a.urban_level)}<br>
 ${L('وسيط سعر المتر','Median EGP/m²')}: ${a.price_level&&a.price_level.median_egp_per_sqm?fmt(a.price_level.median_egp_per_sqm):'—'} · n=${a.n_listings} · ${L('أساس أسعار طلب','asking-price basis')}`:L('لا مناطق في هذا النطاق لهذه المدينة.','No areas in this band for this city.')}</div></div>`;
 $('homogCity').addEventListener('change',e=>{homogSel.city=e.target.value;homogSel.key='';renderHomog();});
 $('homogFilter').addEventListener('change',e=>{homogSel.filter=e.target.value;renderHomog();});
 $('homogDistrict').addEventListener('change',e=>{homogSel.key=e.target.value;renderHomog();});
}
function expansionCompute(city,district,type,compound){
 const N=20;
 if(typeof DATA==='undefined'||!DATA||!HOMOG)return null;
 const rowsAll=DATA.aggregates.filter(r=>r.city===city&&(typeof aggregateAllowed==='undefined'||aggregateAllowed(r)));
 const poolOf=ds=>rowsAll.filter(r=>ds.includes(r.district));
 const nOf=rows=>rows.reduce((a,r)=>a+(+r.n_listings||0),0);
 const areas=(HOMOG.areas||[]).filter(a=>a.city===city&&a.level==='district');
 const home=areas.find(a=>a.district===district);
 const homeN=nOf(poolOf([district]));
 let level,donors=[],poolDistricts=[district],poolN=homeN,confidence;
 if(homeN>=N){level=0;confidence=L('عادية','normal');}
 else{
  const solid=areas.filter(a=>a.district!==district&&a.n_listings>=N).sort((x,y)=>{
   const bx=home&&x.band===home.band?0:1,by=home&&y.band===home.band?0:1;
   if(bx!==by)return bx-by;
   const dx=home?Math.abs(x.index-home.index):0,dy=home?Math.abs(y.index-home.index):0;
   if(dx!==dy)return dx-dy;
   if(y.n_listings!==x.n_listings)return y.n_listings-x.n_listings;
   return x.district.localeCompare(y.district);});
  for(const d of solid){if(poolN>=N)break;donors.push(d);poolDistricts.push(d.district);poolN+=d.n_listings;}
  if(poolN>=N&&donors.length){level=1;confidence=L('مخفَّضة','reduced');}
  else if(nOf(rowsAll)>=N){level=2;donors=[];poolDistricts=[...new Set(rowsAll.map(r=>r.district))];poolN=nOf(rowsAll);confidence=L('منخفضة','low');}
  else{level=3;confidence=L('امتناع','abstain');}
 }
 let displayed=[];
 if(level<3){
  const pool=level===2?rowsAll:poolOf(poolDistricts);
  displayed=pool.map(r=>{let s=0;if(level<2&&r.district===district)s+=3;if(r.propertyType===type)s+=2;
   if(compound&&r.compoundName===compound)s+=4;s+=Math.min(+r.n_listings||0,10)/10;return[r,s];})
   .sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0]);
 }
 const medians=displayed.map(r=>+r.median_price_per_sqm_egp).filter(x=>x>0).sort((a,b)=>a-b);
 const compMedian=medians.length?(medians.length%2?medians[(medians.length-1)/2]:(medians[medians.length/2-1]+medians[medians.length/2])/2):null;
 return{level,donors,poolN,homeN,home,displayed,compMedian,confidence,N};
}
function expansionDistrictLabel(d){return d?govDistrictLabel(d):L('غير محدد','Unspecified');}
function expansionTypeLabel(t){const hit=TYPES16.find(([en])=>en===t)||GOV_TYPES.find(([en])=>en===t);
 return hit?L(hit[1],hit[0]):(t?String(t):L('غير محدد','Unspecified'));}
function renderExpansion(){
 const el=$('applyExpansion'); if(!el)return;
 const v=(typeof state!=='undefined'&&state)?state.valuation:null;
 if(!v||!HOMOG){el.innerHTML='';return;}
 const city=v.cityEn||($('city')&&$('city').value),district=v.district||($('district')&&$('district').value),
       type=v.ptype||($('ptype')&&$('ptype').value),compound=v.compound||($('compound')&&$('compound').value);
 const x=expansionCompute(city,district,type,compound);
 if(!x){el.innerHTML='';return;}
 let stmt;
 if(x.level===0)stmt=L(`مماثلات الحي كافية (n=${x.homeN} ≥ 20) — بلا توسيع.`,`District comparables are sufficient (n=${x.homeN} ≥ 20) — no expansion.`);
 else if(x.level===1)stmt=L(`وُسّعت المماثلات: حيّك n=${x.homeN} < 20، فأُضيفت أحياء متجانسة مشابهة في المدينة نفسها (${x.donors.map(d=>expansionDistrictLabel(d.district)).join('، ')}) حتى بلغ التجمع n=${x.poolN}. «القريب» تشابه تجانس داخل المدينة فقط، لا مسافة جغرافية ولا مدينة أخرى. الثقة مخفَّضة؛ قد تبقى أفضل الصفوف من حيّك نفسه.`,
   `Comparables expanded: your district n=${x.homeN} < 20, so similar homogeneous districts in the same city were added (${x.donors.map(d=>expansionDistrictLabel(d.district)).join(', ')}) until the pool reached n=${x.poolN}. “Nearby” means homogeneity similarity within the same city only — never geographic distance or another city. Confidence reduced; the best rows may still be your own district’s.`);
 else if(x.level===2)stmt=L(`لا مانح صلب في المدينة؛ عُرضت أفضل مماثلات المدينة كلها (تجمع n=${x.poolN}) بلا مكافأة حي. الثقة منخفضة.`,
   `No solid donor in the city; the best city-wide comparables are shown (pool n=${x.poolN}) with no district bonus. Confidence low.`);
 else stmt=L(`امتناع مسبّب: تجمع المدينة بعد الحارس أقل من 20 إعلانًا — لا مماثلات موسَّعة ولا رقم مختلق.`,
   `Reasoned abstention: the guarded city pool is below 20 listings — no expanded comparables and no invented number.`);
 const homogLine=x.home?`<br>${L('منطقة التقييم (الحي) — مؤشر التجانس','Valuation area (district) — homogeneity index')} ${fmt2(x.home.index)} (${esc(homogBandLabel(x.home))})${x.home.thin_sample?' — '+L('عينة رقيقة، التقدير أقل موثوقية لأن الحي قليل البيانات','thin sample, estimate less reliable because the district has little data'):''} · n=${x.home.n_listings}`:'';
 el.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('توسيع المماثلات (قاعدة N=20)','Comparables expansion (N=20 rule)')}</h3>
 <p>${esc(stmt)}${homogLine}</p>
 ${x.displayed.length?`<p class="small">${L('الوسيط المقارن للصفوف المعروضة','Comparative median of displayed rows')}: <b>${fmt(x.compMedian)} ${L('جنيه/م²','EGP/m²')}</b> (${L('وسيط وسائط الصفوف، تعريف المنصة القائم','median of row medians, existing platform definition')}) · ${L('الثقة','Confidence')}: ${esc(x.confidence)}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('الحي','District')}</th><th>${L('النوع','Type')}</th><th>n</th><th>${L('وسيط المتر','Median EGP/m²')}</th></tr></thead><tbody>
 ${x.displayed.map(r=>`<tr><td>${esc(expansionDistrictLabel(r.district))}</td><td>${esc(expansionTypeLabel(r.propertyType))}</td><td>${r.n_listings}</td><td>${fmt(r.median_price_per_sqm_egp)}</td></tr>`).join('')}
 </tbody></table></div>`:''}
 <p class="small muted">${L('التوسيع يغيّر تجمع الأدلة وتسمية الثقة فقط؛ لا يغيّر رقم التقدير ولا معدلات خطأ النموذج.','Expansion changes the evidence pool and confidence label only; it does not change the estimate or model error rates.')}</p></div>`;
}

/* ---------------- Method additions, sale label, print injection ---------------- */
function renderMethodAdditions(){
 const method=$('method'); if(!method||$('applyMethodAdd'))return;
 const wrap=method.querySelector('.wrap')||method;
 const div=document.createElement('div');div.id='applyMethodAdd';div.setAttribute('data-no-i18n','');
 wrap.appendChild(div); fillMethodAdd(div);
}
function fillMethodAdd(div){
 div.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('ملاحظة المراحل','Phase note')}</h3>
 <p>${L('ملاحظة المراحل: هذا العرض — الأطلس والخريطة الحرارية — نموذج أولي عامل يوضح مخرجات مرحلة تطوير الحلول (المرحلة الثانية، 10 يناير – 4 فبراير 2027)؛ أما مخرج المرحلة الأولى فهو المقترح الفني المتكامل وتصور الحل فقط.',
 'Phase note: this display — the atlas and the heatmap — is a working prototype illustrating the outputs of the solution-development phase (Phase 2, 10 January – 4 February 2027); the Phase 1 output is the integrated technical proposal and solution vision only.')}</p>
 <p><a href="known-value-test.html" target="_blank" rel="noopener">${L('اختبار القيمة المعروفة (نموذج أولي): يوضح إجراء مقارنة التقديرات بقيم مرجعية، دون ادعاء دقة معتمدة.','Known-value test (prototype): demonstrates the procedure for comparing estimates with reference values, without claiming an approved accuracy.')}</a></p>
 <p><a href="api-docs.html" target="_blank" rel="noopener">${L('توثيق واجهات برمجة التطبيقات (نموذج أولي للمرحلة الثانية — لا مخرج مرحلة أولى؛ لا شيء منشور بعد).','API documentation (Phase 2 prototype — not a Phase 1 deliverable; nothing published yet).')}</a></p>
 <p><a href="#standards">${L('المعايير المهنية — قرار الرقابة المالية 191 لسنة 2026 كإطار عام.','Professional Standards — FRA Decision 191/2026 as a general framework.')}</a> · <a href="#government">${L('مكتب الجهات الحكومية','Government Workbench')}</a> · <a href="#rent">${L('الإيجار الشهري المستقل','Independent monthly rent')}</a></p>
 <p class="small muted">${L('الإيجار: %%RENT_SEG%% شرائح (%%RENT_VALID%% صالحة) و%%RENT_ZONES%% مؤشر منطقة عبر %%RENT_GOVS%% محافظة؛ الشرائح في %%RENT_SEG_GOVS%% محافظات فقط. التغطية الجغرافية: %%GEO_GOV%% محافظة و%%GEO_CITY%% مدينة و%%GEO_DIST%% حيًا و%%GEO_VILL%% قرية.',
 'Rent: %%RENT_SEG%% segments (%%RENT_VALID%% eligible) and %%RENT_ZONES%% zone indicators across %%RENT_GOVS%% governorates; segments in only %%RENT_SEG_GOVS%% governorates. Geographic coverage: %%GEO_GOV%% governorates, %%GEO_CITY%% cities, %%GEO_DIST%% districts and %%GEO_VILL%% villages.')}</p></div>`;
}
function saleLabel(){
 const inv=$('investor'); if(!inv||$('applySaleLabel'))return;
 const p=document.createElement('p');p.id='applySaleLabel';p.className='small muted';p.setAttribute('data-no-i18n','');
 p.textContent=L('إثبات مفهوم خارج نطاق تحدي RE-01 — لا يُقدَّم كمخرج حكومي.','Proof of concept outside the scope of challenge RE-01 — not presented as a government deliverable.');
 const wrap=inv.querySelector('.wrap'); if(wrap)wrap.insertBefore(p,wrap.children[2]||null);
}
function relabelBulk(){if(window.DCGovBulk&&window.DCGovBulk.refreshChrome)window.DCGovBulk.refreshChrome();}
let printObs=null;
function injectFraPrint(){  // D265: idempotent, callable synchronously before print capture
 const pr=$('printReport'); if(!pr)return;
 if(!pr.innerHTML||pr.innerHTML.includes('applyFraPrint'))return;
 const v=(typeof state!=='undefined'&&state)?state.valuation:null;
 if(!v)return;
 const div=document.createElement('div');div.id='applyFraPrint';
 let extra=fraChecklistHTML();
 try{const x=expansionCompute(v.cityEn,v.district,v.ptype,v.compound);
  if(x)extra+=`<p>${L('المماثلات','Comparables')}: ${L('المستوى','level')} ${x.level} · ${L('تجمع الأدلة','evidence pool')} n=${x.poolN} · ${L('الثقة','confidence')} ${esc(x.confidence)}${x.donors.length?' · '+L('أحياء مانحة','donor districts')+': '+esc(x.donors.map(d=>expansionDistrictLabel(d.district)).join(', ')):''}</p>`;}catch(e){}
 if(rentLast&&rentLast.row&&rentLast.sel&&v.cityEn&&rentLast.sel.city===v.cityEn){const rr=rentLast.row;
  const rentTxt=rr.median!=null?fmt(rr.median)+' '+L('جنيه/شهر','EGP/month')
   :(rr.low!=null&&rr.high!=null)?fmt(rr.low)+' – '+fmt(rr.high)+' '+L('جنيه/شهر (نطاق بلا رقم وسطي)','EGP/month (range, no central figure)')
   :rr.low!=null?L('من ','From ')+fmt(rr.low)+' '+L('جنيه/شهر فأكثر — حد أدنى فقط في المصدر، بلا حد أعلى مذكور','EGP/month — floor only in the source, no stated ceiling')
   :rr.high!=null?L('حتى ','Up to ')+fmt(rr.high)+' '+L('جنيه/شهر — حد أعلى فقط في المصدر','EGP/month — ceiling only in the source')
   :L('لا رقم وسطي ولا نطاق في هذه الشريحة','No central figure or range in this segment');
  extra+=`<p>${L('الإيجار الشهري الاسترشادي','Indicative monthly rent')} (${esc(rentPlaceLabel(rr.location))} — ${esc(rentFieldLabel(rentLast.sel.rooms))} ${L('غرف','bedrooms')}, ${esc(rentLast.sel.area)} م²): ${rentTxt} — ${esc(rr.source||'')} (${esc(rr.period||'')})</p>`;}
 div.innerHTML=extra;pr.appendChild(div);}
window.__dcFraPrintInject=injectFraPrint;
function watchPrint(){
 const pr=$('printReport'); if(!pr||printObs)return;
 printObs=new MutationObserver(()=>{
  if(!pr.innerHTML||pr.innerHTML.includes('applyFraPrint'))return;
  const v=(typeof state!=='undefined'&&state)?state.valuation:null;
  if(!v)return;
  const div=document.createElement('div');div.id='applyFraPrint';
  let extra=fraChecklistHTML();
  try{const x=expansionCompute(v.cityEn,v.district,v.ptype,v.compound);
   if(x)extra+=`<p>${L('المماثلات','Comparables')}: ${L('المستوى','level')} ${x.level} · ${L('تجمع الأدلة','evidence pool')} n=${x.poolN} · ${L('الثقة','confidence')} ${esc(x.confidence)}${x.donors.length?' · '+L('أحياء مانحة','donor districts')+': '+esc(x.donors.map(d=>expansionDistrictLabel(d.district)).join(', ')):''}</p>`;}catch(e){}
  if(rentLast&&rentLast.row&&rentLast.sel&&v.cityEn&&rentLast.sel.city===v.cityEn){const rr=rentLast.row;
   const rentTxt=rr.median!=null?fmt(rr.median)+' '+L('جنيه/شهر','EGP/month')
    :(rr.low!=null&&rr.high!=null)?fmt(rr.low)+' – '+fmt(rr.high)+' '+L('جنيه/شهر (نطاق بلا رقم وسطي)','EGP/month (range, no central figure)')
    :rr.low!=null?L('من ','From ')+fmt(rr.low)+' '+L('جنيه/شهر فأكثر — حد أدنى فقط في المصدر، بلا حد أعلى مذكور','EGP/month — floor only in the source, no stated ceiling')
    :rr.high!=null?L('حتى ','Up to ')+fmt(rr.high)+' '+L('جنيه/شهر — حد أعلى فقط في المصدر','EGP/month — ceiling only in the source')
    :L('لا رقم وسطي ولا نطاق في هذه الشريحة','No central figure or range in this segment');
   extra+=`<p>${L('الإيجار الشهري الاسترشادي','Indicative monthly rent')} (${esc(rentPlaceLabel(rr.location))} — ${esc(rentFieldLabel(rentLast.sel.rooms))} ${L('غرف','bedrooms')}, ${esc(rentLast.sel.area)} م²): ${rentTxt} — ${esc(rr.source||'')} (${esc(rr.period||'')})</p>`;}
  div.innerHTML=extra;pr.appendChild(div);
 });
 printObs.observe(pr,{childList:true});
}
function renderAllApply(){
 captureGovSingle();
 try{if($('rentGov'))rentSel={gov:$('rentGov').value,city:$('rentCity').value,loc:$('rentLoc2').value,ptype:$('rentType').value,rooms:$('rentRooms2').value,area:(typeof window!=='undefined'&&window.dcParseNum)?window.dcParseNum($('rentArea2').value):parseFloat($('rentArea2').value),furn:$('rentFurn2').value};}catch(e){}
 renderGov();renderStandards();renderRentSection();renderTypes();renderHomog();
 renderExpansion();renderFraCheck();renderMethodAdditions();
 const ma=$('applyMethodAdd'); if(ma)fillMethodAdd(ma);
 saleLabel();relabelBulk();watchPrint();
}
document.addEventListener('dc:lang',()=>setTimeout(renderAllApply,30));
document.addEventListener('dc:clear-local',()=>{  /* D259: gov single cleared too; audit retained */
 govSingle={entity:govSingle.entity,ref:'',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:'',beds:'',baths:'',asking:''};
 govSingleLast=null;govSingleStale=false;govSingleRefusal='';govGuideNote='';govSinglePendingRestore=null;
 try{renderGov();}catch(e){console.warn('[render] renderGov failed:',e&&e.message||e)}});
document.addEventListener('submit',e=>{
 if(e.target&&e.target.id==='valuationForm')setTimeout(()=>{renderExpansion();renderFraCheck();},250);
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAllApply();loadHomog();});
else{renderAllApply();loadHomog();}
let dataTries=0;const dataWait=setInterval(()=>{dataTries++;
 if(typeof DATA!=='undefined'&&DATA){clearInterval(dataWait);captureGovSingle();renderGov();renderRentSection();renderTypes();renderStandards();const _ma=$('applyMethodAdd');if(_ma)fillMethodAdd(_ma);}
 if(dataTries>100)clearInterval(dataWait);},200);
})();
