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
const L=(ar,en)=>isAr()?ar:en;
const draftNote=()=>['ar','en'].includes(lang())?'':`<p class="small muted">(${esc(lang().toUpperCase())}: unreviewed machine-draft section — English text shown pending human translation review.)</p>`;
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
  dataAr:'وسيط سعر المتر لكل منطقة/نوع من 906 إعلانات طلب (لا صفقات منفذة) · التقدير والنطاق لكل وحدة · المماثلات · حجم العينة',
  dataEn:'Median EGP/m² per area/type from 906 asking listings (no executed transactions) · Estimate and range per unit · Comparables · Sample size',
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
  useAr:'قبل التصرف في عقارات حكومية تُرفع قائمة الأصول؛ ما يقع خارج التغطية (12 مدينة) يُرفض مسبّبًا ويُحال إلى تقييم ميداني بدل اختلاق رقم.',
  useEn:'Before disposing of government property the asset list is uploaded; anything outside coverage (12 cities) is refused with a reason and referred to field valuation instead of inventing a number.'}
];
const EST_INPUTS=[
 ['N','عدد طلبات التقييم سنويًا','Valuation requests per year',[16000,50000,150000],'scenario'],
 ['a','حصة المعالَجة عبر المنظومة %','Share processed through the system %',[30,60,90],'scenario'],
 ['tm','زمن التقييم اليدوي (ساعة)','Manual valuation time (hours)',[4,8,16],'scenario'],
 ['ta','زمن التقييم بمساعدة المنظومة (ساعة)','System-assisted time (hours)',[0.5,1,2],'scenario'],
 ['d0','معدل المنازعات/التظلمات %','Dispute/appeal rate %',[5,10,15],'scenario'],
 ['r','الخفض النسبي في المنازعات %','Relative dispute reduction %',[10,25,40],'scenario'],
 ['c','تكلفة ساعة العمل (جنيه) — CAPMAS 2024','Hourly labour cost (EGP) — CAPMAS 2024',[29,78,91],'capmas']];
let estVals=null;
function estCompute(v){
 const pct=x=>Math.min(100,Math.max(0,Number(x)||0))/100;
 const num=x=>Math.max(0,Number(x)||0);
 return [0,1,2].map(i=>{
  const processed=num(v.N[i])*pct(v.a[i]);
  const tm=num(v.tm[i]),ta=Math.min(num(v.ta[i]),tm);  // D194: impossible times never yield negative savings
  const hours=processed*(tm-ta);
  return {processed,hours,years:hours/2244,disputes:processed*pct(v.d0[i])*pct(v.r[i]),value:hours*num(v.c[i])};});
}
let govSingle={entity:0,ref:'GOV-001',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:5,down:20,area:120,beds:3,baths:2,asking:12000000};
let govSingleLast=null;
const GOV_TYPES=[['Apartment','شقة'],['Villa','فيلا'],['Chalet','شاليه'],['Townhouse','تاون هاوس'],['Twin House','توين هاوس'],['Duplex','دوبلكس'],['Studio','استوديو'],['Penthouse','بنتهاوس'],['Hotel Apartment','شقة فندقية'],['Commercial','تجاري'],['Medical','طبي'],['iVilla','آي فيلا'],['Compound Project','مشروع كمبوند'],['Building','مبنى']];
function govCities(){try{if(typeof DATA!=='undefined'&&DATA&&DATA.city_lat)return Object.keys(DATA.city_lat);}catch(e){}return ['New Cairo','Cairo','Alexandria','6th of October','Sheikh Zayed','New Capital','North Coast','Ain Sokhna','Red Sea','Mostakbal City','Madinaty','Giza'];}
function govDistricts(city){try{if(typeof DATA!=='undefined'&&DATA&&DATA.options&&DATA.options[city])return DATA.options[city].districts||[];}catch(e){}return [];}
function captureGovSingle(){const g=id=>$(id);if(!g('govSingleCity'))return;
 govSingle={entity:+g('govSingleEntity').value,ref:g('govSingleRef').value,city:g('govSingleCity').value,district:g('govSingleDistrict').value,compound:g('govSingleCompound').value,ptype:g('govSingleType').value,finishing:g('govSingleFinishing').value,payment:g('govSinglePayment').value,years:g('govSingleYears').value,down:g('govSingleDown').value,area:g('govSingleArea').value,beds:g('govSingleBeds').value,baths:g('govSingleBaths').value,asking:g('govSingleAsking').value};}
function renderGov(){
 const el=$('applyGov'); if(!el) return;
 const _keepBulk=$('govReviewQueue'),_keepAudit=$('govAuditPanel');
 if(!estVals){estVals={};EST_INPUTS.forEach(([k,,,d])=>estVals[k]=d.slice());}
 const cards=ENTITIES.map((e,ei)=>`<article class="card"><h3>${ei+1}. ${esc(L(e.ar,e.en))}</h3><p class="small muted">${esc(isAr()?e.en:e.ar)}</p>
  <p><b>${L('ماذا تفعل بالمنصة:','What it does with the platform:')}</b> ${esc(L(e.doesAr,e.doesEn))}</p>
  <p><b>${L('الأدوات العملية:','Practical tools:')}</b> ${esc(L(e.toolsAr,e.toolsEn))}</p>
  <details><summary>${L('الأساس والبيانات وحالة الاستخدام','Basis, data and use case')}</summary>
  <p><b>${L('الأساس:','Basis:')}</b> ${esc(L(e.basisAr,e.basisEn))}</p>
  <p><b>${L('البيانات التي تراها:','Data it sees:')}</b> ${esc(L(e.dataAr,e.dataEn))}</p>
  <p><b>${L('حالة استخدام:','Use case:')}</b> ${esc(L(e.useAr,e.useEn))}</p></details>
  <div class="actions"><button class="btn-gold" type="button" data-gov-single="${ei}">${L('قيّم عقارًا لهذه الجهة','Value a property for this entity')}</button>
  <button class="btn-soft" type="button" data-gov-tool="bulk">${L('التقييم الجماعي CSV','Bulk CSV valuation')}</button></div></article>`).join('');
 const estRows=EST_INPUTS.map(([k,ar,en,,src])=>`<tr><td>${esc(L(ar,en))} <span class="pill ${src==='capmas'?'info':'warn'}">${src==='capmas'?'CAPMAS 2024':L('افتراض سيناريو','scenario assumption')}</span></td>${[0,1,2].map(i=>`<td><input type="number" step="any" min="0" data-est="${k}" data-i="${i}" value="${estVals[k][i]}" aria-label="${esc(L(ar,en))} — ${[L('منخفض','Low'),L('أوسط','Base'),L('مرتفع','High')][i]}"></td>`).join('')}</tr>`).join('');
 el.innerHTML=`
 <div class="kicker">${L('للجهات الحكومية','For government bodies')}</div><h2>${L('مكتب الجهات الحكومية','Government Workbench')}</h2>${draftNote()}
 <p class="muted">${L('منظومة حكومية أولًا لدعم الجهات الأربع المستهدفة في تحدي RE-01. التقييم استرشادي دائمًا وأداة مساعدة للمختصين ولجان التقييم، وليس بديلًا عن التقييم البشري المعتمد. لا تقدير لأي قيمة ضريبية هنا، ولا بيانات حكومية مُدّعاة: كل ما يظهر هو بيانات المنصة المنشورة (906 إعلانات طلب) — لا صفقات منفذة، لا ملفات ضريبية، لا سجلات ملكية. والمواطن يستخدم واجهة استعلام عامة بنفس المحرك، وليس مستفيدًا مستهدفًا.',
 'A government-first system supporting the four RE-01 target bodies. Valuation is always indicative, a support tool for specialists and valuation committees, not a replacement for approved human valuation. No tax value is estimated here and no government data is claimed: everything shown is the platform’s published data (906 asking listings) — no executed transactions, tax files or ownership records. Citizens use a public query interface on the same engine and are not a target beneficiary.')}</p>
 <div class="panel" id="govWorkspace"><h3>${L('مساحة العمل العملية — ابدأ من هنا','Practical workspace — start here')}</h3>
 <p class="small muted">${L('ثلاث أدوات عملية بنفس محرك التقييم: عقار واحد بملء الحقول، أو قائمة كاملة بملف CSV، ثم مراجعة النتائج واعتمادها أو تعليمها مع سجل تدقيق.','Three practical tools on the same valuation engine: one property by filling the fields, a full list by CSV file, then reviewing, approving or flagging results with an audit trail.')}</p>
 <div class="actions"><button class="btn-gold" type="button" id="govGoSingle">${L('1) تقييم عقار واحد','1) Value one property')}</button>
 <button class="btn-gold" type="button" id="govGoBulk">${L('2) التقييم الجماعي CSV','2) Bulk CSV valuation')}</button>
 <button class="btn-soft" type="button" id="govGoReview">${L('3) قائمة المراجعة وسجل التدقيق','3) Review queue & audit trail')}</button></div></div>
 <form class="panel" id="govSingleForm" novalidate style="margin-top:16px"><h3>${L('تقييم عقار واحد — للجهة الحكومية','Single-property valuation — for the government entity')}</h3>
 <p class="small muted">${L('املأ الحقول كما في قسم التقييم العقاري؛ الحساب بنفس النموذج والتحقق والرفض المسبّب عند غياب البيانات. الأساس أسعار طلب معلنة (906 إعلانات)، ليست صفقات منفذة، والتقدير استرشادي.','Fill the fields as in the valuation section; computed with the same model, validation and reasoned refusal where data is absent. Basis: advertised asking prices (906 listings), not executed transactions; the estimate is indicative.')}</p>
 <div class="row"><div><label for="govSingleEntity">${L('الجهة الطالبة','Requesting entity')}</label><select id="govSingleEntity">${ENTITIES.map((e,ei)=>`<option value="${ei}" ${govSingle.entity===ei?'selected':''}>${esc(L(e.ar,e.en))}</option>`).join('')}</select></div>
 <div><label for="govSingleRef">${L('الرقم المرجعي','Reference ID')}</label><input id="govSingleRef" type="text" value="${esc(govSingle.ref)}"></div></div>
 <div class="row"><div><label for="govSingleCity">${L('المدينة (12 مدينة مغطاة)','City (12 covered cities)')}</label><select id="govSingleCity">${govCities().map(c=>`<option value="${esc(c)}" ${govSingle.city===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
 <div><label for="govSingleDistrict">${L('الحي','District')}</label><select id="govSingleDistrict"><option value="">${L('غير محدد','Unspecified')}</option>${govDistricts(govSingle.city).map(d=>`<option value="${esc(d)}" ${govSingle.district===d?'selected':''}>${esc(d)}</option>`).join('')}</select></div></div>
 <div class="row"><div><label for="govSingleCompound">${L('الكمبوند (اختياري)','Compound (optional)')}</label><input id="govSingleCompound" type="text" value="${esc(govSingle.compound)}"></div>
 <div><label for="govSingleType">${L('نوع العقار','Property type')}</label><select id="govSingleType">${GOV_TYPES.map(([v,ar])=>`<option value="${esc(v)}" ${govSingle.ptype===v?'selected':''}>${esc(L(ar,v))}</option>`).join('')}</select></div></div>
 <div class="row"><div><label for="govSingleArea">${L('المساحة م² (20–2000)','Area m² (20–2000)')}</label><input id="govSingleArea" type="number" min="20" max="2000" value="${esc(govSingle.area)}"></div>
 <div><label for="govSingleAsking">${L('السعر المطلوب/المصرّح به (جنيه، اختياري)','Asking/declared price (EGP, optional)')}</label><input id="govSingleAsking" type="number" min="0" value="${esc(govSingle.asking)}"></div></div>
 <div class="row"><div><label for="govSingleBeds">${L('الغرف','Bedrooms')}</label><input id="govSingleBeds" type="number" min="0" max="20" value="${esc(govSingle.beds)}"></div>
 <div><label for="govSingleBaths">${L('الحمامات','Bathrooms')}</label><input id="govSingleBaths" type="number" min="0" max="20" value="${esc(govSingle.baths)}"></div></div>
 <div class="row"><div><label for="govSingleFinishing">${L('التشطيب','Finishing')}</label><select id="govSingleFinishing">${[['Fully Finished','تشطيب كامل'],['Super Lux','سوبر لوكس'],['Semi-Finished','نصف تشطيب'],['Core & Shell','بدون تشطيب']].map(([v,ar])=>`<option value="${esc(v)}" ${govSingle.finishing===v?'selected':''}>${esc(L(ar,v))}</option>`).join('')}</select></div>
 <div><label for="govSinglePayment">${L('طريقة الدفع','Payment method')}</label><select id="govSinglePayment"><option value="Cash" ${govSingle.payment==='Cash'?'selected':''}>${L('كاش','Cash')}</option><option value="Installment" ${govSingle.payment==='Installment'?'selected':''}>${L('تقسيط','Installment')}</option></select></div></div>
 <div class="row"><div><label for="govSingleYears">${L('سنوات التقسيط (عند التقسيط)','Installment years (if installment)')}</label><input id="govSingleYears" type="number" min="1" max="30" value="${esc(govSingle.years)}"></div>
 <div><label for="govSingleDown">${L('نسبة المقدم % (عند التقسيط)','Down payment % (if installment)')}</label><input id="govSingleDown" type="number" min="0" max="100" value="${esc(govSingle.down)}"></div></div>
 <div class="actions"><button class="btn-gold" type="submit" id="govSingleGo">${L('احسب التقييم','Calculate valuation')}</button>
 <button class="btn-soft" type="button" id="govSingleExample">${L('مثال عملي','Worked example')}</button>
 <button class="btn-soft" type="button" id="govSingleClear">${L('مسح الحقول','Clear fields')}</button>
 <button class="btn-soft" type="button" id="govSingleQueue" disabled>${L('أضف النتيجة إلى قائمة المراجعة','Add result to review queue')}</button></div>
 <div id="govSingleResult" class="result" aria-live="polite">${L('لم يُحسب تقييم فردي بعد.','No single valuation calculated yet.')}</div></form>
 <h3 style="margin-top:16px">${L('الجهات الأربع المستهدفة وأدوات كل جهة','The four target entities and each entity’s tools')}</h3>
 <div class="grid2" id="govEntityTabs">${cards}</div>
 <div class="panel" id="govReviewQueue" style="margin-top:16px"><h3>${L('التقييم الجماعي وقائمة المراجعة','Bulk valuation and review queue')}</h3>
 <p class="small muted">${L('ارفع ملف CSV — الأعمدة: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice. المدينة والمساحة إلزاميتان؛ تُقبل الترويسات والقيم العربية. الصفوف غير الصالحة تُرفض بسبب معلن ولا يُختلق لها رقم. أساس النموذج: أسعار طلب معلنة (906 إعلانات)، ليست صفقات منفذة؛ MAPE عشوائي 30.39% / حجب كمبوندات 36.75%؛ النطاق ±51.28%.',
 'Upload a CSV — columns: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice. City and area are required; Arabic headers/values are accepted. Invalid rows are refused with a stated reason; no number is invented. Model basis: advertised asking prices (906 listings), not executed transactions; MAPE 30.39% random / 36.75% compound holdout; range ±51.28%.')}</p>
 <label for="govOperator">${L('اسم المشغّل (يُسجَّل في سجل التدقيق)','Operator name (recorded in the audit trail)')}</label>
 <input type="text" id="govOperator" placeholder="${L('مثال: مراجع مصلحة الضرائب العقارية','Example: Real Estate Taxation Authority reviewer')}">
 <p class="small"><b>${L('الخطوات:','Steps:')}</b> ${L('1) نزّل القالب أو شغّل المثال العملي. 2) اختر ملف CSV وسيظهر اسمه. 3) اضغط «قيّم الملف». 4) راجع النتائج: اعتماد أو تعليم بسبب، والصفوف المرفوضة مسبّبة، وكل حدث في سجل التدقيق.','1) Download the template or run the worked example. 2) Choose a CSV file — its name will show. 3) Press “Value file”. 4) Review results: approve or flag with a reason; refused rows carry reasons; every event is in the audit trail.')}</p>
 <label for="govBulkUpload">${L('ملف CSV','CSV file')}</label>
 <div class="actions"><button class="btn-soft" type="button" id="govBulkChoose">${L('اختر ملف CSV','Choose CSV file')}</button>
 <span id="govBulkFileName" class="small muted">${L('لم يتم اختيار ملف بعد','No file chosen yet')}</span>
 <button class="btn-gold" type="button" id="govBulkRun">${L('قيّم الملف','Value file')}</button>
 <button class="btn-soft" type="button" id="govBulkTemplate">${L('تنزيل قالب CSV','Download CSV template')}</button>
 <button class="btn-soft" type="button" id="govBulkExample">${L('تشغيل مثال عملي','Run worked example')}</button>
 <input type="file" id="govBulkUpload" accept=".csv,text/csv" style="display:none">
 <button class="btn-soft" type="button" id="govExportCsv">${L('تنزيل النتائج CSV','Download results CSV')}</button>
 <button class="btn-soft" type="button" id="govExportAudit">${L('تنزيل سجل التدقيق JSON','Download audit JSON')}</button></div>
 <div id="govBulkStatus" class="result" aria-live="polite"></div><div id="govRestoreNote" class="small muted"></div>
 <div id="govBulkSummary" class="result" aria-live="polite">${L('لم يُشغَّل تقييم جماعي بعد.','No bulk valuation run yet.')}</div>
 <div class="table-scroll"><table><thead><tr><th>${L('المرجع','Ref')}</th><th>${L('المدينة','City')}</th><th>${L('الحي','District')}</th><th>${L('النوع','Type')}</th><th>${L('المساحة م²','Area m²')}</th><th>${L('التقدير (جنيه)','Estimate (EGP)')}</th><th>${L('الأدنى','Low')}</th><th>${L('الأعلى','High')}</th><th>${L('جنيه/م²','EGP/m²')}</th><th>${L('الموثوقية','Reliability')}</th><th>${L('ملاحظات','Notes')}</th><th>${L('الحالة','Status')}</th><th>${L('إجراء','Action')}</th></tr></thead><tbody id="govBulkResults"></tbody></table></div>
 <div id="govFlagBox" style="display:none"><p><b>${L('تعليم الصف','Flag row')} <span id="govFlagRef"></span></b></p>
 <label for="govFlagReason">${L('سبب التعليم (إلزامي) — اكتبه ثم اضغط «حفظ التعليم»','Flag reason (required) — type it, then press “Save flag”')}</label><input type="text" id="govFlagReason" placeholder="${L('مثال: السعر أعلى من النطاق — يحتاج مراجعة لجنة','Example: price above range — needs committee review')}">
 <div class="actions"><button class="btn-gold" type="button" id="govFlagSave">${L('حفظ التعليم','Save flag')}</button><button class="btn-soft" type="button" id="govFlagCancel">${L('إلغاء','Cancel')}</button></div></div>
 <h3 style="margin-top:16px">${L('الصفوف المرفوضة','Refused rows')}</h3>
 <div class="table-scroll"><table><thead><tr><th>${L('المرجع','Ref')}</th><th>${L('المدينة','City')}</th><th>${L('المساحة م²','Area m²')}</th><th>${L('سبب الرفض','Refusal reason')}</th></tr></thead><tbody id="govBulkRefused"></tbody></table></div></div>
 <div class="panel" style="margin-top:16px"><h3>${L('الخريطة السعرية للمناطق المتجانسة','Homogeneous-area price map')}</h3>
 <p>${L('وسيط سعر المتر لكل منطقة بحسب نوع الاستخدام من الأطلس، مع مؤشر تجانس لكل منطقة (السعر + خليط الأنواع + المستوى العمراني).','Median EGP/m² per area by use type from the atlas, with a homogeneity index per area (price + type mix + urban level).')} <a href="#valuation">${L('افتح الأطلس ومؤشر التجانس في قسم التقييم','Open the atlas and homogeneity index in Valuation')}</a></p></div>
 <div class="panel" style="margin-top:16px"><h3>${L('تقدير الأثر على أداء وزارة المالية (سيناريوهات)','Ministry of Finance impact estimator (scenarios)')}</h3>
 <p class="small muted">${L('لا خط أساس رسمي (الدليل الرسمي RE-01)؛ ستة مدخلات افتراضات سيناريو موسومة بلا مصدر عام، وتكلفة الساعة من CAPMAS 2024. المخرجات نطاقات دائمًا لا رقم منفرد، وقيمة الوقت المحرَّر ليست توفيرًا نقديًا (لا تكاليف مخصومة). الحد الأدنى لعدد الطلبات 16,000 حد أعلى تقريبي لا تقدير طلب. سنة العمل = 2,244 ساعة (187×12، قطاع عام).',
 'No official baseline exists (RE-01 guide); six inputs are labelled scenario assumptions with no public source, hourly cost is CAPMAS 2024. Outputs are always ranges, never a single figure, and freed-time value is not a cash saving (no costs deducted). The 16,000 low request count is an approximate upper bound, not a demand estimate. One staff-year = 2,244 hours (187×12, public sector).')}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('المدخل','Input')}</th><th>${L('منخفض','Low')}</th><th>${L('أوسط','Base')}</th><th>${L('مرتفع','High')}</th></tr></thead><tbody>${estRows}</tbody></table></div>
 <div class="actions"><button class="btn-soft" type="button" id="estReset">${L('إعادة القيم الافتراضية','Reset defaults')}</button></div>
 <div id="estOut" class="result" aria-live="polite"></div></div>
 <div class="panel" id="govAuditPanel" style="margin-top:16px"><h3>${L('سجل التدقيق','Audit trail')}</h3>
 <p class="small muted">${L('كل حدث يُسجَّل بالمشغّل والوقت والإجراء والمرجع. في نسخة العرض يُحفظ محليًا (localStorage) ولا يُرسَل إلى أي خادم. السجل إلحاقي فقط — لا يوجد زر لمسحه في الواجهة.','Every event is recorded with operator, time, action and reference. In this demo it is stored locally (localStorage) and sent to no server. Append-only — there is no clear control in the UI.')}</p>
 <ul class="audit" id="govAuditList"><li>${L('لا أحداث بعد.','No events yet.')}</li></ul></div>
 <div class="panel" style="margin-top:16px"><h3>${L('ما لا يراه موظف الجهة','What a government officer does not see')}</h3>
 <p>${L('لا صفقات منفذة، لا ملفات ضريبية، لا سجلات ملكية، لا بيانات شخصية، لا تكامل حي مع أنظمة الجهات (الربط عبر APIs مخرج مرحلة ثانية). كل قيمة استرشادية تخضع لمراجعة بشرية ولجنة، ولا تحل المنصة محل التقييم المعتمد.','No executed transactions, tax files, ownership records, personal data, or live integration with government systems (API linking is a Phase 2 output). Every value is indicative, subject to human/committee review; the platform does not replace an approved valuation.')}</p>
 <p class="small"><a href="api-docs.html">${L('توثيق واجهات برمجة التطبيقات (نموذج أولي للمرحلة الثانية)','API documentation (Phase 2 prototype)')}</a> · <a href="known-value-test.html">${L('اختبار القيمة المعروفة (نموذج أولي)','Known-value test (prototype)')}</a> · <a href="#standards">${L('المعايير المهنية','Professional Standards')}</a></p></div>`;
 if(_keepBulk){const _nb=$('govReviewQueue');if(_nb)_nb.replaceWith(_keepBulk);}
 if(_keepAudit){const _na=$('govAuditPanel');if(_na)_na.replaceWith(_keepAudit);}
 const choose=$('govBulkChoose'),up=$('govBulkUpload');
 if(choose&&up)choose.addEventListener('click',()=>up.click());
 const tpl=$('govBulkTemplate');
 if(tpl)tpl.addEventListener('click',()=>{
  const csv='\uFEFFreferenceId,city,district,compound,propertyType,finishingStatus,paymentMethod,installmentYears,downPaymentPercent,areaSqm,bedrooms,bathrooms,askingPrice\nEXAMPLE-001,New Cairo,,,Apartment,Fully Finished,Cash,,,120,3,2,12000000\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='bulk-valuation-template.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);});
 el.querySelectorAll('[data-gov-tool]').forEach(a=>a.addEventListener('click',()=>{const q=$('govReviewQueue');if(q){q.scrollIntoView({behavior:'smooth'});const b=$('govBulkChoose');if(b)b.focus({preventScroll:true});}}));
 const _scrollTo=(id,focusId)=>{const t=$(id);if(t)t.scrollIntoView({behavior:'smooth'});const f=focusId&&$(focusId);if(f)f.focus({preventScroll:true});};
 const _gs=$('govGoSingle'); if(_gs)_gs.addEventListener('click',()=>_scrollTo('govSingleForm','govSingleEntity'));
 const _gb=$('govGoBulk'); if(_gb)_gb.addEventListener('click',()=>_scrollTo('govReviewQueue','govBulkChoose'));
 const _gr=$('govGoReview'); if(_gr)_gr.addEventListener('click',()=>_scrollTo('govReviewQueue','govBulkChoose'));
 el.querySelectorAll('[data-gov-single]').forEach(b=>b.addEventListener('click',()=>{captureGovSingle();govSingle.entity=+b.dataset.govSingle;renderGov();_scrollTo('govSingleForm','govSingleRef');}));
 const _city=$('govSingleCity');
 if(_city)_city.addEventListener('change',()=>{captureGovSingle();govSingle.district='';renderGov();const d=$('govSingleDistrict');if(d)d.focus({preventScroll:true});});
 const _form=$('govSingleForm');
 if(_form)_form.addEventListener('submit',e=>{e.preventDefault();captureGovSingle();
  const out=$('govSingleResult'),queueBtn=$('govSingleQueue');
  const ent=ENTITIES[govSingle.entity]||ENTITIES[0];
  const raw={referenceid:String(govSingle.ref||'').trim(),city:govSingle.city,district:govSingle.district,compound:String(govSingle.compound||'').trim(),propertytype:govSingle.ptype,finishingstatus:govSingle.finishing,paymentmethod:govSingle.payment,installmentyears:String(govSingle.years),downpaymentpercent:String(govSingle.down),areasqm:String(govSingle.area),bedrooms:String(govSingle.beds),bathrooms:String(govSingle.baths),askingprice:String(govSingle.asking)};
  if(!window.DCGovBulk){out.textContent=L('محرك التقييم لم يُحمّل بعد — انتظر لحظة ثم أعد المحاولة.','Valuation engine not loaded yet — wait a moment and retry.');return;}
  const r=window.DCGovBulk.valueSingle(raw,L(ent.ar,ent.en));
  govSingleLast=r.ok?r:null; if(queueBtn)queueBtn.disabled=!r.ok;
  if(!r.ok){out.innerHTML=`<span class="pill warn">${L('رفض مسبّب — لا رقم','Reasoned refusal — no number')}</span> ${esc(r.reason)}`;return;}
  const rel=r.reliability&&r.reliability.thin?L('عينة رقيقة','Thin sample')+' (n='+(r.reliability.n||0)+')':L('عينة كافية','Adequate sample')+' (n='+((r.reliability&&r.reliability.n)||0)+')';
  out.innerHTML=`<b>${L('التقدير الاسترشادي','Indicative estimate')}: <span class="big">${fmt(r.estimate)} ${L('جنيه','EGP')}</span></b> — ${esc(L(ent.ar,ent.en))} · ${esc(r.ref)}<br>
  ${L('النطاق','Range')}: ${fmt(r.low)} – ${fmt(r.high)} ${L('جنيه','EGP')} · ${fmt(r.ppsqm)} ${L('جنيه/م²','EGP/m²')} · ${L('الموثوقية','Reliability')}: ${esc(rel)}<br>
  ${r.askingDev!==null&&r.askingDev!==undefined?L('انحراف السعر المطلوب/المصرّح به عن التقدير','Asking/declared price deviation from estimate')+': '+(r.askingDev>=0?'+':'')+r.askingDev.toFixed(1)+'%<br>':''}
  ${r.notes&&r.notes.length?'<span class="small muted">'+esc(r.notes.map(n=>typeof n==='object'?(isAr()?n.ar:n.en):n).join(' '))+'</span><br>':''}
  <span class="small muted">${L('أساس أسعار طلب معلنة (906 إعلانات)، ليست صفقات منفذة؛ يخضع لمراجعة بشرية ولجنة. أضفه إلى قائمة المراجعة للاعتماد أو التعليم مع سجل تدقيق.','Asking-price basis (906 listings), not executed transactions; subject to human/committee review. Add it to the review queue to approve or flag it with an audit trail.')}</span>`;});
 const _exBtn=$('govSingleExample');
 if(_exBtn)_exBtn.addEventListener('click',()=>{govSingle={entity:govSingle.entity,ref:'GOV-EXAMPLE',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:5,down:20,area:120,beds:3,baths:2,asking:12000000};renderGov();const f=$('govSingleForm');if(f)f.requestSubmit();});
 const _clr=$('govSingleClear');
 if(_clr)_clr.addEventListener('click',()=>{govSingle={entity:govSingle.entity,ref:'',city:'New Cairo',district:'',compound:'',ptype:'Apartment',finishing:'Fully Finished',payment:'Cash',years:'',down:'',area:'',beds:'',baths:'',asking:''};govSingleLast=null;renderGov();const r=$('govSingleRef');if(r)r.focus({preventScroll:true});});
 const _qb=$('govSingleQueue');
 if(_qb)_qb.addEventListener('click',()=>{if(!govSingleLast||!window.DCGovBulk)return;const ent=ENTITIES[govSingle.entity]||ENTITIES[0];
  if(window.DCGovBulk.addSingleToQueue(govSingleLast,L(ent.ar,ent.en))){_qb.disabled=true;const out=$('govSingleResult');if(out)out.innerHTML+=`<br><span class="pill good">${L('أُضيفت النتيجة إلى قائمة المراجعة بالأسفل — اعتماد أو تعليم من هناك.','Result added to the review queue below — approve or flag it there.')}</span>`;_scrollTo('govReviewQueue','govBulkChoose');}});
 el.querySelectorAll('[data-est]').forEach(inp=>inp.addEventListener('input',()=>{estVals[inp.dataset.est][+inp.dataset.i]=parseFloat(inp.value);renderEst();}));
 const rs=$('estReset'); if(rs)rs.addEventListener('click',()=>{estVals=null;renderGov();});
 renderEst();
}
function renderEst(){
 const out=$('estOut'); if(!out||!estVals)return;
 const r=estCompute(estVals);
 const row=(ar,en,f)=>`<tr><td>${L(ar,en)}</td><td>${f(r[0])}</td><td>${f(r[1])}</td><td>${f(r[2])}</td><td><b>${f(r[0])} – ${f(r[2])}</b></td></tr>`;
 const _bad=[0,1,2].some(i=>!(Number(estVals.tm[i])>=0)||!(Number(estVals.ta[i])>=0)||Number(estVals.ta[i])>Number(estVals.tm[i]));
 out.innerHTML=(_bad?`<p><span class="pill warn">${L('تنبيه: زمن بمساعدة المنظومة أكبر من الزمن اليدوي أو قيمة سالبة — عولجت القيم المستحيلة بحيث لا يظهر توفير سالب؛ راجع المدخلات.','Warning: assisted time exceeds manual time or a value is negative — impossible values were clamped so no negative saving is shown; check the inputs.')}</span></p>`:'')
 +`<div class="table-scroll"><table><thead><tr><th>${L('المخرج','Output')}</th><th>${L('منخفض','Low')}</th><th>${L('أوسط (داخل النطاق)','Base (inside range)')}</th><th>${L('مرتفع','High')}</th><th>${L('النطاق القابل للاستشهاد','Citable range')}</th></tr></thead><tbody>
 ${row('طلبات معالَجة (طلب/سنة)','Processed requests (/year)',x=>fmt(x.processed))}
 ${row('وقت موفر (ساعة/سنة)','Time saved (hours/year)',x=>fmt(x.hours))}
 ${row('وقت موفر (سنة عمل/سنة)','Time saved (staff-years/year)',x=>fmt2(x.years))}
 ${row('منازعات متفاداة (حالة/سنة)','Disputes avoided (cases/year)',x=>fmt(x.disputes))}
 ${row('قيمة وقت عمل محرَّر (جنيه/سنة) — ليست توفيرًا نقديًا','Freed staff-time value (EGP/year) — not a cash saving',x=>fmt(x.value))}
 </tbody></table></div><p class="small muted">${L('يُستشهد بالنطاق كاملًا فقط، والسيناريو الأوسط داخل النطاق لا بدلًا منه. الأثر صفر عند تبنٍّ صفر.','Cite the full range only; the base scenario sits inside the range, never instead of it. Impact is zero at zero adoption.')}</p>`;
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
  R('البيانات ومصادرها','Data and sources',thin?'partial':'covered','906 إعلانات طلب منظفة؛ أحدث شهر 2026-11.','906 cleaned asking listings; latest month 2026-11.'),
  R('العوامل البيئية والاجتماعية والحوكمة','ESG factors','not'),
  R('الحقوق والقيمة الإيجارية','Rights and market rent','partial','فحوص الملكية إرشادية فقط؛ الإيجار استرشادي منفصل.','Title checks are guidance only; rent is a separate indicative figure.'),
  R('المنهجية والخطأ معلنان','Method and error disclosed','covered','الأساس أسعار طلب؛ MAPE المدمج 30.39% عشوائي / 36.75% حجب كمبوندات.','Asking-price basis; compact-model MAPE 30.39% random / 36.75% compound holdout.'),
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
 el.innerHTML=`<div class="kicker">FRA 191/2026</div><h2>${L('المعايير المهنية','Professional Standards')}</h2>${draftNote()}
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
 <li>${L('الأخطاء المعلنة محسوبة مقابل أسعار الطلب في 906 إعلانات منظفة، لا مقابل صفقات منفذة ولا قيم مرجعية معتمدة. لا توجد لدينا بيانات صفقات منفذة.','Published errors are measured against asking prices in 906 cleaned listings, not executed transactions or approved reference values. We hold no executed-transaction data.')}</li>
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

let rentSel={gov:'Cairo',city:'New Cairo',loc:'New Cairo - city centre',ptype:'Apartment',rooms:'3',area:120,furn:'any'};
let rentLast=null;
function rentSegments(){
 if(typeof DATA==='undefined'||!DATA||!DATA.bundle)return [];
 return (DATA.bundle.rent_segments||[]).map((r,i)=>Object.assign({},r,{_row:i,_gov:(RENT_META[i]||[])[0],_city:(RENT_META[i]||[])[1],_tier:(RENT_META[i]||[])[2],_central:(RENT_META[i]||[])[3],_eligible:!!(RENT_META[i]||[])[4]}));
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
 el.innerHTML=`<div class="kicker">${L('الإيجار بذات الأهمية','Rent as an equal section')}</div><h2>${L('الإيجار الشهري','Monthly Rent')}</h2>${draftNote()}
 <p class="muted">${L('كل أرقام الإيجار هنا استرشادية، من بيانات إيجار فقط، ولا تُشتق أبدًا من سعر البيع. تنبيه: قسم التقييم فيه أيضًا اختصار سريع لشريحة إيجار؛ البابان من بيانات الإيجار نفسها لكن بشرائح مختلفة (مثلًا وسيط القاهرة الجديدة 24,000 هناك مقابل متوسط وسط المدينة 3 غرف 28,500 هنا)، فتختلف الأرقام بحسب الشريحة والمصدر والمقياس — وكل رقم موسوم. لا يوجد نموذج إيجار مدرّب. الرقم هو الرقم الوسطي لشريحة واحدة مطابقة (وسيط أو متوسط أو قيمة معتادة كما يصفه مصدره)، وصفوف المستوى ب الاستشهادية تُنتج أرقامًا موسومة بدرجتها ومصدرها وفترتها.',
 'Every rent figure here is indicative, from rent data only, and is never derived from a sale price. Note: the valuation section also has a quick rent-slice shortcut; both doors use the same rent data but different segment slices (e.g. New Cairo median 24,000 there vs centre 3-room average 28,500 here), so figures differ by segment, source and measure — each is labelled. There is no trained rent model. The figure is the central figure of one matching segment (median, average or typical, as its source describes it); Tier B citation-grade rows produce figures labelled by tier, source and period.')}</p>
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
 <label for="rentArea2">${L('المساحة م²','Area m²')}</label><input id="rentArea2" type="number" min="1" max="2000" value="${rentSel.area}">
 <div class="actions"><button class="btn-gold" type="submit" id="rentGo">${L('اعرض الإيجار الاسترشادي','Show indicative rent')}</button></div>
 <div id="applyRentResult" class="result" aria-live="polite"></div><div id="applyRentWhy"></div></form>
 <div class="panel"><h3>${L('بطاقة المنهجية — الإيجار الاسترشادي','Methodology card — indicative rent')}</h3>
 <p>${L('المصدر: 92 شريحة صالحة من أصل 107 شرائح إيجار في بيانات المنصة (15 مستبعدة أبدًا ولا تُعرض كأرقام) + 58 مؤشر منطقة. كل شريحة تحمل مصدرها وفترتها كما وردت. القاعدة: الرقم الوسطي لشريحة واحدة مطابقة بسلّم مطابقة موسوم المستوى (L0 مطابقة تامة ← L3 بديل في المدينة نفسها ← مؤشر منطقة منفصل ← لا بيانات)؛ لا نموذج مدرّب، ولا اشتقاق من سعر البيع، ولا متوسط بين مصادر، ولا وسيط محسوب من نطاق. النطاق هو نطاق المصدر الموثق للشريحة نفسها؛ إن غاب قيل «لا نطاق موثق». الحدود: لا صفقات منفذة؛ لا شريحة مفروشة برقم وسطي؛ المساحة بلا أثر إلا في 3 شرائح من دليل بوابة واحدة؛ الاستوديو نطاق فقط؛ الشرائح تغطي 7 محافظات فقط وبقية المحافظات مؤشرات مناطق استرشادية منفصلة.',
 'Sources: 92 eligible segments of 107 rent segments in the platform data (15 always excluded, never shown as figures) + 58 zone indicators. Every segment carries its source and period as stated. Rule: the central figure of one matching segment down a labelled matching ladder (L0 exact → L3 same-city fallback → separate zone indicator → no data); no trained model, never derived from a sale price, never averaged across sources, never a median computed from a range. The range is the source’s documented range for that segment; if absent, the page says so. Limits: no executed transactions; no furnished segment carries a central figure; area matters in only 3 segments from one portal guide; studio is range-only; segments cover only 7 governorates, the rest have separate indicative zone indicators.')}</p></div>`;
 const upd=()=>{rentSel={gov:$('rentGov').value,city:$('rentCity').value,loc:$('rentLoc2').value,ptype:$('rentType').value,rooms:$('rentRooms2').value,area:parseFloat($('rentArea2').value),furn:$('rentFurn2').value};};
 $('rentGov').addEventListener('change',()=>{upd();rentSel.city='';rentSel.loc='';renderRentSection();});
 $('rentCity').addEventListener('change',()=>{upd();rentSel.loc='';renderRentSection();});
 $('applyRentForm').addEventListener('submit',e=>{e.preventDefault();upd();showRent();});
 if(rentLast)showRent(true);
}
function showRent(keep){
 const out=$('applyRentResult'),why=$('applyRentWhy'); if(!out)return;
 const sel=rentSel;
 if(!(sel.area>0&&sel.area<=2000)){rentLast=null;out.textContent=L('أدخل مساحة صالحة أكبر من صفر وحتى 2000 م²؛ لم يُحسب أي إيجار.','Enter a valid area above 0 and up to 2000 m²; no rent was calculated.');why.innerHTML='';return;}
 if(sel.ptype!=='Apartment'){out.innerHTML=`<b>${L('لا بيانات كافية — لا رقم','Not enough data — no figure')}</b><br>${L('كل شرائح الإيجار الـ107 شقق؛ لا رقم مستعار من نوع آخر.','All 107 rent segments are apartments; no figure is borrowed from another type.')}`;why.innerHTML='';rentLast=null;return;}
 const {level,row}=rentEstimate(sel);
 if(!row){
  const zones=(typeof DATA!=='undefined'&&DATA&&DATA.rent_zones)||[];
  const z=zones.map((x,i)=>Object.assign({},x,{_gov:RENT_ZONE_GOV[i]})).find(x=>x._gov===sel.gov);
  out.innerHTML=`<b>${L('لا بيانات كافية — لا رقم','Not enough data — no figure')}</b>`+(z?`<br>${L('مؤشر منطقة (منفصل — ليس رقم الشريحة)','Zone indicator (separate — not the segment figure)')}: ${esc(isAr()?z.ar:z.en)} — ${z.per?fmt(z.per*sel.area)+' '+L('جنيه شهريًا','EGP/month')+' ('+z.per+' '+L('جنيه/م²','EGP/m²')+' × '+sel.area+' م²)':fmt(z.low)+' – '+fmt(z.high)+' '+L('جنيه شهريًا','EGP/month')+(z.mid?' ('+L('وسطي','mid')+' '+fmt(z.mid)+')':'')}. ${L('المصدر','Source')}: ${esc(z.src||'')}؛ ${L('الفترة','Period')}: ${esc(z.period||'')}.`:'');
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
 const furnWarn=(sel.furn!=='any'&&row.furnished!==sel.furn)?`<br><span class="pill warn">${L('التأثيث غير منعكس في هذا الرقم','Furnishing is not reflected in this figure')}</span>`:'';
 out.innerHTML=`<b>${L('إيجار شهري استرشادي','Indicative monthly rent')}</b> — ${level} · ${row._tier==='A'?L('شريحة مرجعية (المستوى أ)','Benchmark segment (Tier A)'):L('شريحة استشهادية (المستوى ب)','Citation-grade segment (Tier B)')}<br>${main}${rangeTxt}${perTxt}${furnWarn}
 <br>${L('الموقع','Location')}: ${esc(rentPlaceLabel(row.location))}؛ ${L('الغرف','Bedrooms')}: ${esc(rentFieldLabel(row.rooms))}؛ ${L('التأثيث في المصدر','Furnishing in source')}: ${esc(rentFieldLabel(row.furnished))}؛ ${L('فئة المساحة','Area band')}: ${esc(rentFieldLabel(row.area_band))}.
 <br>${L('المصدر','Source')}: ${esc(row.source||L('غير معروف','unknown'))}؛ ${L('الفترة','Period')}: ${esc(row.period||L('غير معروف','unknown'))}؛ ${L('العينة','Sample')}: ${esc(row.n||L('غير مذكورة','not stated'))}؛ ${L('الثقة','Confidence')}: ${esc(row.confidence||'')}.
 <br><span class="small muted">${L('إيجار معروض استرشادي من بيانات إيجار فقط؛ لا يُشتق من سعر البيع ولا يُدمج مع مصادر أخرى.','Indicative asking rent from rent data only; never derived from a sale price and never merged with other sources.')}</span>`;
 why.innerHTML=rentWhy(row,sel);
}

/* ---------------- Property types (16) ---------------- */
const TYPES16=[['Apartment','شقة',521],['Villa','فيلا',117],['Chalet','شاليه',80],['Townhouse','تاون هاوس',51],
 ['Compound Project','مشروع كمبوند',44],['Commercial','تجاري',26],['Twin House','توين هاوس',20],['Duplex','دوبلكس',18],
 ['Studio','استوديو',9],['Penthouse','بنتهاوس',5],['Hotel Apartment','شقة فندقية',5],['Medical','طبي',4],
 ['iVilla','آي فيلا',4],['Building','مبنى',1],['Industrial','صناعي',0],['Hotel','فندقي (مستقل)',0]];
function renderTypes(){
 const el=$('applyTypes'); if(!el)return;
 el.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('أنواع العقارات الستة عشر','The sixteen property types')}</h3>
 <p class="small muted">${L('14 نوعًا مدعومًا ببيانات (العدد من 906 إعلانات منظفة؛ وإعلان واحد بلا نوع) ونوعان مقترحان بلا بيانات حاليًا. الأساس: أسعار طلب معلنة، وليست صفقات منفذة. النوع التجاري يشمل الإداري (لا بيانات تدعم الفصل). «مبنى» (إعلان واحد) بلا كود نموذج منفصل ويُعامل كغير محدد حتى إعادة تدريب موثقة.',
 '14 data-backed types (counts of 906 cleaned listings; one listing has no type) and two proposed no-data types. Basis: advertised asking prices, not executed transactions. Commercial includes administrative (no data supports a split). “Building” (1 listing) has no separate model code and is treated as unspecified until a documented retrain.')}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('النوع','Type')}</th><th>${L('إعلانات نظيفة','Clean listings')}</th><th>${L('الحالة','Status')}</th></tr></thead><tbody>
 ${TYPES16.map(([en,ar,n])=>`<tr><td>${esc(L(ar,en))}</td><td>${n} / 906</td><td>${n===0?`<span class="pill warn">${L('مقترَح — بلا بيانات، لا تقدير','Proposed — no data, no estimate')}</span>`:n<20?`<span class="pill warn">${L('عينة رقيقة (<20)','Thin sample (<20)')}</span>`:`<span class="pill good">${L('مدعوم ببيانات','Data-backed')}</span>`}</td></tr>`).join('')}
 </tbody></table></div>
 <p><b>${L('الأرض فئة أصول وليست نوع عقار في التقييم.','Land is an asset class, not a valuation type.')}</b> ${L('يلزم لتقييمها: المساحة، الواجهة، الاستخدام المسموح، المرافق، طريق الوصول. الأسعار المنشورة (23 سعرًا من مصادر رسمية: 3 طرح رسمي و20 تعريفة رسمية لاستخدام صناعي) سياق فقط وليست تقييمًا.',
 'Valuing it requires area, frontage, permitted use, utilities and road access. Published prices (23 official-source prices: 3 official offerings, 20 official-tariff industrial) are context only, not a valuation.')}</p></div>`;
 // add Industrial/Hotel to selector once options exist
 let tries=0; const addOpts=()=>{tries++;const sel=$('ptype');
  if(sel&&sel.options.length>3){['Industrial','Hotel'].forEach(v=>{if(![...sel.options].some(o=>o.value===v)){
    const o=document.createElement('option');o.value=v;o.textContent=v==='Industrial'?L('صناعي (بلا بيانات)','Industrial (no data)'):L('فندقي مستقل (بلا بيانات)','Hotel standalone (no data)');sel.appendChild(o);}});return;}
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
  ?L('لا توجد إعلانات صناعية في بياناتنا (0 إعلان من 906). لم يُدرَّب نموذج على هذا النوع، ولا يوجد رقم تقديري. للتقييم يلزم: إعلانات بيع/إيجار لمنشآت صناعية مماثلة، أو تكلفة إحلال مبانٍ صناعية، وسعر أرض المنطقة الصناعية، وحالة التراخيص والاشتراطات البيئية. الأسلوب المعمول به عند توفر البيانات: أسلوب التكلفة أساسًا مع السوق للتحقق، وفق قرار الرقابة المالية 191 لسنة 2026.',
      'No industrial listings exist in our data (0 of 906). No model is trained on this type and there is no estimate. Valuation would require comparable industrial sale/rent listings, or industrial replacement costs, industrial-zone land price, and licensing/environmental status. Applicable approach once data exists: primarily cost, with market as a check, per FRA Decision 191/2026.')
  :L('لا توجد فنادق مستقلة في بياناتنا (0 إعلان من 906). «شقة فندقية» نوع مختلف ولا تُستخدم بديلًا. لم يُدرَّب نموذج على هذا النوع، ولا يوجد رقم تقديري. للتقييم يلزم: إيرادات تشغيلية (إشغال وأسعار غرف وتكاليف تشغيل)، أو صفقات بيع فنادق مماثلة، وتصنيف الفندق وحالته. الأسلوب المعمول به عند توفر البيانات: أسلوب الدخل أساسًا، وفق قرار الرقابة المالية 191 لسنة 2026.',
      'No standalone hotels exist in our data (0 of 906). A “hotel apartment” is a different type and is not a substitute. No model is trained on this type and there is no estimate. Valuation would require operating revenue (occupancy, room rates, operating costs) or comparable hotel sales, plus classification and condition. Applicable approach once data exists: primarily income, per FRA Decision 191/2026.');
 if(out)out.innerHTML=`<span class="pill warn">${L('لا يمكن تقدير هذا النوع حاليًا','This type cannot be valued yet')}</span> ${esc(msg)}`;
 const comp=$('comparables'); if(comp)comp.innerHTML='<p>'+L('لا مماثلات — نوع بلا بيانات.','No comparables — a no-data type.')+'</p>';
 const ex=$('applyExpansion'); if(ex)ex.innerHTML='';
},true);

/* ---------------- Homogeneity index + comparables expansion ---------------- */
let HOMOG=null;
function loadHomog(){return fetch('homogeneity-index.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
 .then(j=>{HOMOG=j;renderHomog();}).catch(()=>{const el=$('applyHomog');if(el)el.innerHTML='<div class="panel"><h3>'+L('مؤشر التجانس','Homogeneity index')+'</h3><p>'+L('تعذر تحميل ملف مؤشر التجانس.','Could not load the homogeneity index file.')+'</p></div>';});}
const bandTxt=b=>({homogeneous:L('متجانسة','Homogeneous'),mixed:L('مختلطة','Mixed'),heterogeneous:L('غير متجانسة','Heterogeneous')}[b]||b);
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
 <p class="small muted">${L('176 منطقة (164 حيًا + 12 إجمالي مدينة)؛ 26 منطقة صلبة (n≥20: 6 متجانسة / 18 مختلطة / 2 غير متجانسة) و150 عينة رقيقة استرشادية فقط. ثلاثة مكونات بأوزان متساوية: السعر (تشتت داخل النوع نفسه)، خليط الأنواع (Herfindahl)، المستوى العمراني (حصة الكمبوند — بديل تقريبي خشن موسوم، لا بيانات عمرانية حقيقية). النطاقات: ≥70 متجانسة، 40–69 مختلطة، <40 غير متجانسة. الأساس أسعار طلب؛ المؤشر غير متحقق مقابل صفقات. صعيد مصر صفر إعلانات فلا مؤشر. الوسيط يبقى الوسيط؛ المؤشر طبقة وصفية فوقه.',
 '176 areas (164 districts + 12 city rollups); 26 solid areas (n≥20: 6 homogeneous / 18 mixed / 2 heterogeneous) and 150 thin, indicative-only samples. Three equal-weight components: price (within-type dispersion), type mix (Herfindahl), urban level (compound share — a labelled rough proxy, no real urban data). Bands: ≥70 homogeneous, 40–69 mixed, <40 heterogeneous. Asking-price basis; not validated against transactions. Upper Egypt has zero listings, hence no index. The median stays the median; the index is a descriptive layer above it.')}</p>
 <div class="row"><div><label for="homogCity">${L('المدينة','City')}</label><select id="homogCity">${cities.map(c=>`<option ${c===homogSel.city?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
 <div><label for="homogFilter">${L('النطاق','Band')}</label><select id="homogFilter">
 <option value="all" ${homogSel.filter==='all'?'selected':''}>${L('الكل','All')}</option>
 <option value="homogeneous" ${homogSel.filter==='homogeneous'?'selected':''}>${bandTxt('homogeneous')}</option>
 <option value="mixed" ${homogSel.filter==='mixed'?'selected':''}>${bandTxt('mixed')}</option>
 <option value="heterogeneous" ${homogSel.filter==='heterogeneous'?'selected':''}>${bandTxt('heterogeneous')}</option></select></div></div>
 <label for="homogDistrict">${L('الحي','District')}</label><select id="homogDistrict">${districts.map(d=>`<option value="${esc(d.key)}" ${d.key===homogSel.key?'selected':''}>${esc(d.district)} — ${fmt2(d.index)} (${bandTxt(d.band)}${d.thin_sample?', '+L('عينة رقيقة','thin'):''}, n=${d.n_listings})</option>`).join('')}</select>
 <div class="result" aria-live="polite">${a?`<b>${esc(a.city)} / ${esc(a.district)}</b> — ${L('مؤشر التجانس','Homogeneity index')} <b>${fmt2(a.index)}</b> (${bandTxt(a.band)})${a.thin_sample?' — <span class="pill warn">'+L('عينة رقيقة — استرشادي فقط','Thin sample — indicative only')+'</span>':''}<br>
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
 else if(x.level===1)stmt=L(`وُسّعت المماثلات: حيّك n=${x.homeN} < 20، فأُضيفت أحياء متجانسة مشابهة في المدينة نفسها (${x.donors.map(d=>d.district).join('، ')}) حتى بلغ التجمع n=${x.poolN}. «القريب» تشابه تجانس داخل المدينة فقط، لا مسافة جغرافية ولا مدينة أخرى. الثقة مخفَّضة؛ قد تبقى أفضل الصفوف من حيّك نفسه.`,
   `Comparables expanded: your district n=${x.homeN} < 20, so similar homogeneous districts in the same city were added (${x.donors.map(d=>d.district).join(', ')}) until the pool reached n=${x.poolN}. “Nearby” means homogeneity similarity within the same city only — never geographic distance or another city. Confidence reduced; the best rows may still be your own district’s.`);
 else if(x.level===2)stmt=L(`لا مانح صلب في المدينة؛ عُرضت أفضل مماثلات المدينة كلها (تجمع n=${x.poolN}) بلا مكافأة حي. الثقة منخفضة.`,
   `No solid donor in the city; the best city-wide comparables are shown (pool n=${x.poolN}) with no district bonus. Confidence low.`);
 else stmt=L(`امتناع مسبّب: تجمع المدينة بعد الحارس أقل من 20 إعلانًا — لا مماثلات موسَّعة ولا رقم مختلق.`,
   `Reasoned abstention: the guarded city pool is below 20 listings — no expanded comparables and no invented number.`);
 const homogLine=x.home?`<br>${L('منطقة التقييم (الحي) — مؤشر التجانس','Valuation area (district) — homogeneity index')} ${fmt2(x.home.index)} (${bandTxt(x.home.band)})${x.home.thin_sample?' — '+L('عينة رقيقة، التقدير أقل موثوقية لأن الحي قليل البيانات','thin sample, estimate less reliable because the district has little data'):''} · n=${x.home.n_listings}`:'';
 el.innerHTML=`<div class="panel" style="margin-top:16px"><h3>${L('توسيع المماثلات (قاعدة N=20)','Comparables expansion (N=20 rule)')}</h3>
 <p>${esc(stmt)}${homogLine}</p>
 ${x.displayed.length?`<p class="small">${L('الوسيط المقارن للصفوف المعروضة','Comparative median of displayed rows')}: <b>${fmt(x.compMedian)} ${L('جنيه/م²','EGP/m²')}</b> (${L('وسيط وسائط الصفوف، تعريف المنصة القائم','median of row medians, existing platform definition')}) · ${L('الثقة','Confidence')}: ${esc(x.confidence)}</p>
 <div class="table-scroll"><table><thead><tr><th>${L('الحي','District')}</th><th>${L('النوع','Type')}</th><th>n</th><th>${L('وسيط المتر','Median EGP/m²')}</th></tr></thead><tbody>
 ${x.displayed.map(r=>`<tr><td>${esc(r.district)}</td><td>${esc(r.propertyType)}</td><td>${r.n_listings}</td><td>${fmt(r.median_price_per_sqm_egp)}</td></tr>`).join('')}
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
 <p><a href="known-value-test.html">${L('اختبار القيمة المعروفة (نموذج أولي): يوضح إجراء مقارنة التقديرات بقيم مرجعية، دون ادعاء دقة معتمدة.','Known-value test (prototype): demonstrates the procedure for comparing estimates with reference values, without claiming an approved accuracy.')}</a></p>
 <p><a href="api-docs.html">${L('توثيق واجهات برمجة التطبيقات (نموذج أولي للمرحلة الثانية — لا مخرج مرحلة أولى؛ لا شيء منشور بعد).','API documentation (Phase 2 prototype — not a Phase 1 deliverable; nothing published yet).')}</a></p>
 <p><a href="#standards">${L('المعايير المهنية — قرار الرقابة المالية 191 لسنة 2026 كإطار عام.','Professional Standards — FRA Decision 191/2026 as a general framework.')}</a> · <a href="#government">${L('مكتب الجهات الحكومية','Government Workbench')}</a> · <a href="#rent">${L('الإيجار الشهري المستقل','Independent monthly rent')}</a></p>
 <p class="small muted">${L('الإيجار: 107 شرائح (92 صالحة) و58 مؤشر منطقة عبر 27 محافظة؛ الشرائح في 7 محافظات فقط. التغطية الجغرافية: 27 محافظة و321 مدينة و224 حيًا و9,007 قرية.',
 'Rent: 107 segments (92 eligible) and 58 zone indicators across 27 governorates; segments in only 7 governorates. Geographic coverage: 27 governorates, 321 cities, 224 districts and 9,007 villages.')}</p></div>`;
}
function saleLabel(){
 const inv=$('investor'); if(!inv||$('applySaleLabel'))return;
 const p=document.createElement('p');p.id='applySaleLabel';p.className='small muted';p.setAttribute('data-no-i18n','');
 p.textContent=L('إثبات مفهوم خارج نطاق تحدي RE-01 — لا يُقدَّم كمخرج حكومي.','Proof of concept outside the scope of challenge RE-01 — not presented as a government deliverable.');
 const wrap=inv.querySelector('.wrap'); if(wrap)wrap.insertBefore(p,wrap.children[2]||null);
}
function relabelBulk(){
 const set=(id,ar,en)=>{const e=$(id);if(e)e.textContent=L(ar,en);};
 set('govBulkChoose','اختر ملف CSV','Choose CSV file');set('govBulkRun','قيّم الملف','Value file');
 set('govBulkTemplate','تنزيل قالب CSV','Download CSV template');set('govExportCsv','تنزيل النتائج CSV','Download results CSV');
 set('govExportAudit','تنزيل سجل التدقيق JSON','Download audit JSON');
 const bh=document.querySelector('#govReviewQueue h3');if(bh)bh.textContent=L('التقييم الجماعي وقائمة المراجعة','Bulk valuation and review queue');
 const rh=[...document.querySelectorAll('#govReviewQueue h3')][1];if(rh)rh.textContent=L('الصفوف المرفوضة','Refused rows');
 const lab=document.querySelector('label[for="govOperator"]');if(lab)lab.textContent=L('اسم المشغّل (يُسجَّل في سجل التدقيق)','Operator name (recorded in the audit trail)');
}
let printObs=null;
function watchPrint(){
 const pr=$('printReport'); if(!pr||printObs)return;
 printObs=new MutationObserver(()=>{
  if(!pr.innerHTML||pr.innerHTML.includes('applyFraPrint'))return;
  const v=(typeof state!=='undefined'&&state)?state.valuation:null;
  if(!v)return;
  const div=document.createElement('div');div.id='applyFraPrint';
  let extra=fraChecklistHTML();
  try{const x=expansionCompute(v.cityEn,v.district,v.ptype,v.compound);
   if(x)extra+=`<p>${L('المماثلات','Comparables')}: ${L('المستوى','level')} ${x.level} · ${L('تجمع الأدلة','evidence pool')} n=${x.poolN} · ${L('الثقة','confidence')} ${esc(x.confidence)}${x.donors.length?' · '+L('أحياء مانحة','donor districts')+': '+esc(x.donors.map(d=>d.district).join(', ')):''}</p>`;}catch(e){}
  if(rentLast&&rentLast.row&&rentLast.sel&&v.cityEn&&rentLast.sel.city===v.cityEn)extra+=`<p>${L('الإيجار الشهري الاسترشادي','Indicative monthly rent')} (${esc(rentLast.row.location)} — ${esc(rentLast.sel.rooms)} ${L('غرف','bedrooms')}, ${esc(rentLast.sel.area)} م²): ${rentLast.row.median!=null?fmt(rentLast.row.median)+' '+L('جنيه/شهر','EGP/month'):fmt(rentLast.row.low)+' – '+fmt(rentLast.row.high)} — ${esc(rentLast.row.source||'')} (${esc(rentLast.row.period||'')})</p>`;
  div.innerHTML=extra;pr.appendChild(div);
 });
 printObs.observe(pr,{childList:true});
}
function renderAllApply(){
 captureGovSingle();
 try{if($('rentGov'))rentSel={gov:$('rentGov').value,city:$('rentCity').value,loc:$('rentLoc2').value,ptype:$('rentType').value,rooms:$('rentRooms2').value,area:parseFloat($('rentArea2').value),furn:$('rentFurn2').value};}catch(e){}
 renderGov();renderStandards();renderRentSection();renderTypes();renderHomog();
 renderExpansion();renderFraCheck();renderMethodAdditions();
 const ma=$('applyMethodAdd'); if(ma)fillMethodAdd(ma);
 saleLabel();relabelBulk();watchPrint();
}
document.addEventListener('dc:lang',()=>setTimeout(renderAllApply,30));
document.addEventListener('submit',e=>{
 if(e.target&&e.target.id==='valuationForm')setTimeout(()=>{renderExpansion();renderFraCheck();},250);
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAllApply();loadHomog();});
else{renderAllApply();loadHomog();}
let dataTries=0;const dataWait=setInterval(()=>{dataTries++;
 if(typeof DATA!=='undefined'&&DATA){clearInterval(dataWait);captureGovSingle();renderGov();renderRentSection();renderTypes();}
 if(dataTries>100)clearInterval(dataWait);},200);
})();
