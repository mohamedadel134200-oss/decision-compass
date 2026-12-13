/* ============================================================================
   Bulk Valuation — Government Workbench (public demo layer)
   ----------------------------------------------------------------------------
   Valuation math mirrors app.js exactly (predict / catCode / geoProfile /
   feature mapping / range q=0.5128 from model.json). No retraining, no new
   coefficients, no model change. Model: compact HistGradientBoosting,
   906 cleaned asking-price listings (NOT executed transactions).
   Validation mirrors the citizen form: area 20-2000; installment years
   1-30 + down >0-100 when not Cash; beds/baths whole numbers 0-20 (D255);
   Arabic district labels resolve within the same city (D253); files over
   5,000 data rows refused before valuation (D256); city-name district
   artifacts explicitly labelled (D292). One canonical payment vocabulary everywhere —
   Cash / Installment / Cash or Installment; legacy spellings normalise
   (D275/D281) so no valued row vanishes on export or reload.
   Reviews are keyed per row (file + ref + row index + input fingerprint);
   restored rows are fully revalidated and recomputed, never trusted
   (D257/D294). Audit trail is append-only in the UI (no clear control).
   Export: valued + refused rows with provenance; formula-neutralised CSV
   with numeric cells (incl. negative deviation) kept numeric (D282).
   ========================================================================== */
'use strict';
/* Adapted for staging apply: wrapped in IIFE, platform DATA/MODEL globals, gov* ids, dc-gov-bulk-* storage keys. Valuation math unchanged from the verified prototype. */
(function(){

/* ------------------------------------------------------------------ state */
let BMODEL = null, BDATA = null;
let valuedRows = [];    // {key, ref, input, estimate, low, high, ppsqm, reliability, notes[], status, flagReason}
let refusedRows = [];   // {ref, input, reason}
let auditTrail = [];    // {ts, operator, action, ref, detail}
let operatorName = '';
let runFileName = '', runAt = '', duplicateRefs = [];  // current run provenance (persisted, A-6)
let lastRunState = 'none';  // D224: none | ok | rejected — refused-panel wording must match what happened
let lastStatus = null;      // D219: {ar,en} so a language switch re-renders bulk status, never leaves it stale
const COVERED_CITIES = ['New Cairo','Cairo','Alexandria','6th of October','Sheikh Zayed','New Capital','North Coast','Ain Sokhna','Red Sea','Mostakbal City','Madinaty','Giza'];
const CITY_AR_FALLBACK = {'New Cairo':'القاهرة الجديدة','Cairo':'القاهرة','Alexandria':'الإسكندرية','6th of October':'6 أكتوبر','Sheikh Zayed':'الشيخ زايد','New Capital':'العاصمة الإدارية','North Coast':'الساحل الشمالي','Ain Sokhna':'العين السخنة','Red Sea':'البحر الأحمر','Mostakbal City':'المستقبل','Madinaty':'مدينتي','Giza':'الجيزة'};
const TYPE_AR = {Apartment:'شقة',Villa:'فيلا',Chalet:'شاليه',Townhouse:'تاون هاوس','Twin House':'توين هاوس',Duplex:'دوبلكس',Studio:'استوديو',Penthouse:'بنتهاوس','Hotel Apartment':'شقة فندقية',Commercial:'تجاري',Medical:'طبي',iVilla:'آي فيلا','Compound Project':'مشروع كمبوند',Building:'مبنى',Industrial:'صناعي',Hotel:'فندقي مستقل',Land:'أرض'};
const typeN = p => { const c=(BDATA&&BDATA.type_counts&&BDATA.type_counts.counts)||{}; return (p in c)?Number(c[p]):undefined; };  // D224/D458: counts from data.json type_counts
const MODEL_TYPES = ['Apartment','Chalet','Commercial','Compound Project','Duplex','Hotel Apartment','Medical','Penthouse','Studio','Townhouse','Twin House','Villa','iVilla'];
function cityLabelAr(c){
  if (BDATA && BDATA.city_ar && BDATA.city_ar[c]) return BDATA.city_ar[c];
  if (CITY_AR_FALLBACK[c]) return CITY_AR_FALLBACK[c];
  /* D269: uncovered cities (Aswan, Luxor, ...) also display in Arabic in
     Arabic mode — resolve through the governorate city lists. */
  try { for (const list of Object.values((BDATA && BDATA.cities_by_gov) || {})){
    const hit = (list || []).find(x => x && x.en === c); if (hit && hit.ar) return hit.ar; } } catch(e){}
  return c; }
function cityLabel(c){ return lang === 'ar' ? cityLabelAr(c) : c; }
function districtLabel(d){
  if (!d || lang !== 'ar') return d || '';
  try { for (const list of Object.values((BDATA && BDATA.districts_by_city) || {})){ const hit = (list || []).find(x => x.en === d); if (hit) return hit.ar; } } catch(e){}
  try { if (typeof districtAr === 'function') return districtAr(d); } catch(e){}
  return d;
}
function typeLabel(tp){ return lang === 'ar' ? (TYPE_AR[tp] || tp) : tp; }
function coveredCitiesText(){ const list = (BDATA && BDATA.city_lat) ? Object.keys(BDATA.city_lat) : COVERED_CITIES;
  return list.map(c => lang === 'ar' ? cityLabel(c) : c).join(lang === 'ar' ? '، ' : ', '); }
function cairoStamp(ts){  // D218: audit/restore times shown in Cairo time, labelled
  const d = new Date(ts); if (isNaN(d)) return String(ts || '');
  try { return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    { timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false }).format(d)
    + (lang === 'ar' ? ' (بتوقيت القاهرة)' : ' (Cairo time)'); } catch(e){ return d.toISOString(); }
}
function syncOperatorFromDOM(){  // D218: operator field exists in workspace/single area AND bulk panel
  const a = document.getElementById('govOperatorSingle'), b = document.getElementById('govOperator');
  const v = ((a && a.value.trim()) || (b && b.value.trim()) || '');
  if (v) operatorName = v;
  return operatorName;
}
function bulkEntitySel(){  // D218: requesting entity chosen in the bulk panel travels with every row/export
  const el = document.getElementById('govBulkEntity');
  if (el && el.selectedOptions && el.selectedOptions[0]){
    const o = el.selectedOptions[0];
    return { entity: o.dataset.ar || o.textContent.trim(), entityEn: o.dataset.en || o.textContent.trim() };
  }
  return { entity:'', entityEn:'' };
}

const GEO_KEYS = ['dist_transit_km','dist_main_road_km','dist_hospital_km','dist_rail_km','cnt_health_3km','cnt_school_2km','cnt_mall_3km'];
/* D215: no developer jargon in officer-facing refusals — covered cities are listed plainly (coveredCitiesText). */

/* ------------------------------------------------------------------ i18n (prototype chrome only; AR primary, EN second) */
const STR = {
  ar: { title:'تقييم جماعي — نموذج أولي لمكتب الجهات الحكومية', sub:'نسخة تحضيرية مستقلة — لا تتصل بالمنصة ولا تنشر شيئًا. تستخدم نفس منطق النموذج المدمج حرفيًا.',
    loadOk:'تم تحميل النموذج والبيانات.', loadFail:'تعذر تحميل model.json أو data.json — افتح الصفحة بعلامة --allow-file-access-from-files أو من خادم محلي.',
    run:'قيّم الملف', loadTest:'تحميل ملف الاختبار', exportCsv:'تنزيل النتائج CSV', exportAudit:'تنزيل سجل التدقيق JSON',
    summary:'الملخص', valued:'صفوف مقيّمة', refused:'صفوف مرفوضة', pending:'بانتظار المراجعة', approved:'معتمدة', flagged:'مُعلَّمة',
    audit:'سجل التدقيق', auditEmpty:'لا أحداث بعد.', colRef:'المرجع', colCity:'المدينة', colDist:'الحي', colType:'النوع', colArea:'المساحة م²',
    colEst:'التقدير (جنيه)', colLow:'الأدنى', colHigh:'الأعلى', colPpsqm:'جنيه/م²', colRel:'الموثوقية', colStatus:'الحالة', colAct:'إجراء', colReason:'سبب الرفض',
    approve:'اعتماد', flag:'تعليم', saveFlag:'حفظ التعليم', cancel:'إلغاء', flagReason:'سبب التعليم', reasonReq:'أدخل سبب التعليم قبل الحفظ.', notes:'ملاحظات', thin:'عينة رقيقة',
    modelNote:'أساس النموذج: أسعار طلب معلنة (%%LISTINGS%% إعلانات)، ليست صفقات منفذة. MAPE عشوائي %%MAPE_R%%% / حجب كمبوندات %%MAPE_C%%%. النطاق ±%%Q%%%.',
    dupWarn:'تحذير: مراجع مكررة في الملف — تُتتبَّع مراجعة كل صف على حدة: ',
    restored:'استُعيدت نتائج التشغيل السابق — الملف: ',
    operatorLabel:'اسم المشغّل (يُسجَّل في سجل التدقيق)', operatorPh:'مثال: مراجع مصلحة الضرائب العقارية',
    csvLabel:'ملف CSV — الأعمدة: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice (تُقبل الترويسات العربية أيضًا)',
    csvHelp:'المدينة والمساحة إلزاميتان. المدن المغطاة %%CITIES%% مدينة فقط. المساحة 20–2000 م²، والغرف والحمامات أعداد صحيحة بين 0 و20. الحد الأقصى 5,000 صف بيانات في الملف الواحد؛ قسّم القوائم الأكبر إلى ملفات أصغر. الحي والكمبوند اختياريان؛ النوع والتشطيب والغرف والحمامات لها افتراضيات موثقة (Apartment / Fully Finished / %%BEDS%% / %%BATHS%%). تُقبل أسماء المدن والأحياء العربية والأرقام العربية المشرقية. الصفوف غير الصالحة تُرفض بسبب معلن ولا يُختلق لها رقم.',
    resultsH:'النتائج', refusedH:'الصفوف المرفوضة', auditNote:'كل حدث يُسجَّل بالمشغّل والوقت والإجراء والمرجع، ويُحفظ في localStorage في هذا النموذج الأولي. لا يُرسَل شيء إلى أي خادم. السجل إلحاقي فقط — لا يوجد زر لمسحه في الواجهة (قرار حوكمة، 12 ديسمبر 2026).',
    limitsH:'حدود معلنة', limit2:'التقييم استرشادي — أداة مساعدة للمختصين ولجان التقييم، وليس بديلًا عن التقييم البشري المعتمد (نص الدليل الرسمي RE-01).',
    limit3:'التغطية: %%CITIES%% مدينة فقط. الجيزة عينة رقيقة (n=%%GIZA_N%%). خارج التغطية = رفض مسبّب، لا رقم.',
    limit4:'الإيجار غير مشمول في هذا النموذج الأولي — النموذج المدمج يقدّر سعر البيع فقط.',
    limit5:'النتائج وقائمة المراجعة واسم المشغّل تُحفظ محليًا وتُستعاد بعد إعادة تحميل الصفحة؛ والمراجعات تُتتبَّع لكل صف على حدة حتى مع تكرار المرجع نفسه.',
    limit6:'لا حسابات ولا إرسال ولا حفظ خادمي في هذا النموذج الأولي.', flagReasonLabel:'السبب (إلزامي)', flagReasonPh:'مثال: السعر المطلوب أعلى من النطاق بكثير — يحتاج مراجعة لجنة' },
  en: { title:'Bulk Valuation — Government Workbench prototype', sub:'Standalone preparation build — not connected to the platform, publishes nothing. Uses the demo compact-model logic verbatim.',
    loadOk:'Model and data loaded.', loadFail:'Could not load model.json or data.json — open with --allow-file-access-from-files or from a local server.',
    run:'Value file', loadTest:'Load test file', exportCsv:'Download results CSV', exportAudit:'Download audit JSON',
    summary:'Summary', valued:'Valued rows', refused:'Refused rows', pending:'Pending review', approved:'Approved', flagged:'Flagged',
    audit:'Audit trail', auditEmpty:'No events yet.', colRef:'Ref', colCity:'City', colDist:'District', colType:'Type', colArea:'Area m²',
    colEst:'Estimate (EGP)', colLow:'Low', colHigh:'High', colPpsqm:'EGP/m²', colRel:'Reliability', colStatus:'Status', colAct:'Action', colReason:'Refusal reason',
    approve:'Approve', flag:'Flag', saveFlag:'Save flag', cancel:'Cancel', flagReason:'Flag reason', reasonReq:'Enter a flag reason before saving.', notes:'Notes', thin:'Thin sample',
    modelNote:'Model basis: advertised asking prices (%%LISTINGS%% listings), not executed transactions. MAPE random %%MAPE_R%%% / compound holdout %%MAPE_C%%%. Range ±%%Q%%%.',
    dupWarn:'Warning: duplicate referenceIds in this file — each row is reviewed separately: ',
    restored:'Restored the previous run — file: ',
    operatorLabel:'Operator name (recorded in the audit trail)', operatorPh:'Example: Real Estate Taxation Authority reviewer',
    csvLabel:'CSV file — columns: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice (Arabic headers also accepted)',
    csvHelp:'City and area are required. Only %%CITIES%% covered cities. Area 20–2000 m²; bedrooms and bathrooms are whole numbers 0–20. Cap: 5,000 data rows per file; split larger lists into smaller files. District and compound are optional; type, finishing, bedrooms and bathrooms have documented defaults (Apartment / Fully Finished / %%BEDS%% / %%BATHS%%). Arabic city and district names and Arabic-Indic digits are accepted. Invalid rows are refused with a stated reason; no number is invented.',
    resultsH:'Results', refusedH:'Refused rows', auditNote:'Every event is recorded with operator, time, action and reference, and stored in localStorage in this prototype. Nothing is sent to any server. The trail is append-only — there is no clear control in the UI (governance decision, 12 Dec 2026).',
    limitsH:'Stated limits', limit2:'Valuation is indicative — a support tool for specialists and valuation committees, not a replacement for an approved human valuation (RE-01 official guide).',
    limit3:'Coverage: %%CITIES%% cities only. Giza is a thin sample (n=%%GIZA_N%%). Outside coverage = refusal with a stated reason, no number.',
    limit4:'Rent is not included in this prototype — the compact model estimates sale price only.',
    limit5:'Results, the review queue and the operator name are stored locally and restored after reload; reviews are tracked per row even when references repeat.',
    limit6:'No accounts, no sending and no server-side storage in this prototype.', flagReasonLabel:'Reason (required)', flagReasonPh:'Example: asking price far above the range — needs committee review' }
};
let lang = 'ar';
/* D458: %%TOKEN%% figures injected from data.json/model.json at render. */
function govFillNums(str){
 if(typeof str!=='string'||str.indexOf('%%')<0)return str;
 const k=(BDATA&&BDATA.kpis)||{};
 const num=v=>(v===null||v===undefined||!isFinite(Number(v)))?'—':Math.round(Number(v)).toLocaleString('en-US');
 const pct2=v=>(v===null||v===undefined||!isFinite(Number(v)))?'—':Number(v).toFixed(2);
 const tc=(BDATA&&BDATA.type_counts&&BDATA.type_counts.counts)||{};
 const map={LISTINGS:num(k.listings),CITIES:num(k.cities),
  MAPE_R:pct2(BMODEL&&BMODEL.metrics&&BMODEL.metrics.random&&BMODEL.metrics.random.mape),
  MAPE_C:pct2(BMODEL&&BMODEL.metrics&&BMODEL.metrics.compound_holdout&&BMODEL.metrics.compound_holdout.mape),
  Q:pct2(BMODEL&&isFinite(Number(BMODEL.range_relative_q))?Number(BMODEL.range_relative_q)*100:null),
  GIZA_N:num(BDATA&&BDATA.options&&BDATA.options.Giza&&BDATA.options.Giza.n),
  BUILDING_N:num(tc.Building),INDUSTRIAL_N:num(tc.Industrial),HOTEL_N:num(tc.Hotel),
  BEDS:num(BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bedrooms),
  BATHS:num(BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bathrooms)};
 return str.replace(/%%\s*([A-Z_]+)\s*%%/g,(m,key)=>key in map?String(map[key]):m);
}
const t = k => govFillNums((STR[lang] && STR[lang][k]) || STR.ar[k] || k);

/* ------------------------------------------------------------------ model (verbatim from app.js) */
function predict(features){
  let sum = BMODEL.baseline;
  for (const tree of BMODEL.trees){
    let i = 0;
    while (true){
      const n = tree[i];
      if (n[5]){ sum += n[4]; break; }
      const v = features[n[0]];
      let left;
      if (v === null || v === undefined || Number.isNaN(v)) left = n[6] === 1;
      else left = v <= n[1];
      i = left ? n[2] : n[3];
    }
  }
  return Math.expm1(sum);
}
function catCode(name, value){
  const map = (BMODEL && BMODEL.cat_maps && BMODEL.cat_maps[name]) || {};
  let v = String(value ?? 'غير محدد');
  if (name === 'compoundName'){
    if (!v || v === 'غير محدد') v = 'غير محدد';
    else if (!BDATA.top_compounds.includes(v)) v = map['أخرى'] !== undefined ? 'أخرى' : 'غير محدد';
  }
  if (map[v] !== undefined) return map[v];
  return map['غير محدد'] !== undefined ? map['غير محدد'] : -1;
}
function geoProfile(city, compound){
  const g = (BDATA && BDATA.geo) || {};
  const c = g.compound || {};
  return c[`${city}|${compound}`] || c[`${city}|غير محدد`] || (g.city || {})[city] || {};
}
/* Same field mapping as buildFeatures() in app.js; form reads -> row reads. */
function buildFeatures(r){
  const city = r.city, district = r.district || 'غير محدد', compound = r.compound || 'غير محدد';
  const geo = geoProfile(city, compound);
  const row = {
    city, district, compoundName: compound,
    propertyType: r.propertyType, finishingStatus: r.finishingStatus,
    furnished: 'غير محدد', paymentMethod: r.paymentMethod, completionStatus: 'غير محدد',
    portal: 'إدخال مباشر', sellerType: 'غير محدد',
    areaSqm: r.areaSqm, bedrooms: r.bedrooms, bathrooms: r.bathrooms,
    installmentYears: r.paymentMethod === 'Cash' ? 0 : r.installmentYears,
    downPaymentPercent: r.paymentMethod === 'Cash' ? 0 : r.downPaymentPercent,
    latitude: BDATA.city_lat[city] ?? 30, longitude: BDATA.city_lon[city] ?? 31, has_coords: 0
  };
  GEO_KEYS.forEach(k => row[k] = geo[k] === undefined ? null : geo[k]);
  return BMODEL.features.map(f => BMODEL.cats.includes(f) ? catCode(f, row[f]) : row[f]);
}
/* FIX-G1 gov PV: same contract as app.js dcCashPV; discount is an explicit
   per-row input (annualDiscountPct), never a silent default. Government
   approval basis (nominal vs PV) = DECISION-PV-3 pending Mohamed. */
function govCashPV(nominal,years,downPct,discountPct,basis){
 if(!(nominal>0)||!(years>0)||downPct===null||downPct===undefined||!(downPct>=0&&downPct<=100)||discountPct===null||discountPct===undefined||!(discountPct>=0&&discountPct<=80))return null;
 const months=Math.round(years*12),down=nominal*downPct/100,monthly=(nominal-down)/months,r=(discountPct/100)/12;
 return Math.round(r>0?down+monthly*(1-Math.pow(1+r,-months))/r:nominal);
}
function govEngineReference(){return {engine_id:(BMODEL&&BMODEL.engine_id)||'browser_published',model_version:(BMODEL&&BMODEL.model_version)||null,official_for_public_display:true,basis:'nominal_asking_price_estimate'};}
function valueRow(r){
  const est = predict(buildFeatures(r));
  const q = BMODEL.range_relative_q;                       // 0.5128, from model.json
  const low = Math.max(est * (1 - q), est * 0.02);
  const high = est * (1 + q);
  const _disc = (r.annualDiscountPct===undefined||r.annualDiscountPct===''||r.annualDiscountPct===null)?null:Number(r.annualDiscountPct);
  return { estimate: Math.round(est), low: Math.round(low), high: Math.round(high),
           ppsqm: Math.round(est / r.areaSqm),
           pvFromEstimateEGP: r.paymentMethod==='Cash'?Math.round(est):govCashPV(est,r.installmentYears,r.downPaymentPercent,_disc,'estimate_nominal'),
           pvFromAskingEGP: (r.askingPrice>0)?(r.paymentMethod==='Cash'?Math.round(r.askingPrice):govCashPV(r.askingPrice,r.installmentYears,r.downPaymentPercent,_disc,'asking_price')):null,
           pvBasisLabel:'قيمة حالية بافتراض أقساط شهرية متساوية؛ أساسان منفصلان estimate_nominal/asking_price؛ خصم صريح بلا افتراضي',
           engineReference: govEngineReference() };
}

/* ------------------------------------------------------------------ CSV parsing (quoted fields, CRLF, BOM) */
function parseCSV(text){
  parseCSV.error = '';
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const rows = []; let cur = [], field = '', inQ = false, fieldStart = true;
  const endField = () => { cur.push(field); field = ''; fieldStart = true; };
  const endRow = () => { endField(); rows.push(cur); cur = []; };
  for (let i = 0; i < text.length; i++){
    const ch = text[i];
    if (inQ){
      if (ch === '"'){ if (text[i+1] === '"'){ field += '"'; i++; } else inQ = false; }
      else field += ch;
    } else if (ch === '"' && fieldStart){ inQ = true; fieldStart = false; }  // R4: a quote only opens a quoted field at field start (RFC 4180); a stray mid-field quote is literal, never swallows later rows
    else if (ch === ','){ endField(); }
    else if (ch === '\n' || ch === '\r'){ if (ch === '\r' && text[i+1] === '\n') i++; endRow(); }
    else { field += ch; fieldStart = false; }
  }
  if (inQ) parseCSV.error = 'unterminated-quote';  // R4: malformed file — refuse whole file rather than silently losing every row after the quote
  if (field !== '' || cur.length) endRow();
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
const ALIASES = {  // R4: Arabic headers accepted alongside the English template headers
  city:['city','المدينة'], district:['district','الحي','المنطقة'], compound:['compound','الكمبوند','المجمع'],
  propertytype:['propertytype','type','نوعالعقار','النوع'], finishingstatus:['finishingstatus','finishing','التشطيب','حالةالتشطيب'],
  paymentmethod:['paymentmethod','payment','طريقةالدفع','الدفع'], installmentyears:['installmentyears','years','سنواتالتقسيط'],
  downpaymentpercent:['downpaymentpercent','down','نسبةالمقدم','المقدم'], areasqm:['areasqm','area','المساحة','المساحةم²','المساحةبالمتر'],
  bedrooms:['bedrooms','beds','الغرف','عددالغرف'], bathrooms:['bathrooms','baths','الحمامات','عددالحمامات'],
  askingprice:['askingprice','asking','السعرالمطلوب','السعر'], referenceid:['referenceid','ref','id','المرجع','الرقمالمرجعي']
};
/* R4 numeric normalisation: Arabic-Indic / Eastern digits, Arabic decimal and
   thousands separators, and thousands commas — mirroring the demo's parseMoney
   (app.js:6) while staying strict: anything else still parses to NaN and is refused. */
function numVal(v){  // D228: strict — letters/scientific notation/malformed => NaN (refused), never reinterpreted
  let x = String(v ?? '').trim()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/٫/g, '.');
  if (/^[+-]?\d{1,3}([,٬ \u00a0]\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/[,٬ \u00a0]/g, '');
  else if (/^[+-]?\d+,\d+$/.test(x)) x = x.replace(',', '.');
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(x)) return NaN;
  const n = Number(x); return isFinite(n) ? n : NaN;
}
const canonOf = (list, v) => list.find(x => x.toLowerCase() === String(v).toLowerCase()) || null;  // R4: case-insensitive canonical values
const AR_VALUES = {  // R4: Arabic value aliases -> canonical model values
  propertyType:{'شقة':'Apartment','فيلا':'Villa','شاليه':'Chalet','دوبلكس':'Duplex','تاون هاوس':'Townhouse','توين هاوس':'Twin House','بنتهاوس':'Penthouse','استوديو':'Studio','شقة فندقية':'Hotel Apartment'},
  finishingStatus:{'تشطيب كامل':'Fully Finished','سوبر لوكس':'Super Lux','نصف تشطيب':'Semi-Finished','بدون تشطيب':'Core & Shell','على الطوب':'Core & Shell'},
  paymentMethod:{'كاش':'Cash','نقدي':'Cash','تقسيط':'Installment','كاش أو تقسيط':'Cash or Installment','نقدي أو تقسيط':'Cash or Installment'}
};
function canonCity(v){
  if (v in BDATA.city_lat) return v;
  const ci = canonOf(Object.keys(BDATA.city_lat), v); if (ci) return ci;
  const extra = {'العاصمة الإدارية الجديدة':'New Capital','مدينة المستقبل':'Mostakbal City','السادس من أكتوبر':'6th of October','٦ أكتوبر':'6th of October'};
  if (extra[v]) return extra[v];
  for (const [en, ar] of Object.entries(BDATA.city_ar || {})) if (ar === v) return en;
  return null;
}
const MAX_BULK_ROWS = 5000;  // D256: disclosed per-file cap, refused before valuation
/* D253: Arabic district labels -> canonical district of the SAME city only.
   Labels come from BDATA.districts_by_city entries whose English name is a
   canonical district of this city, plus the displayed Arabic label
   (districtAr) of each canonical district. Matching is exact first, then
   Arabic-normalised (diacritics/tatweel stripped, إ/أ/آ->ا, ة->ه, ى->ي,
   whitespace collapsed). A district of another city never resolves. */
function normAr(s){ return String(s ?? '')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/\s+/g, ' ').trim().toLowerCase(); }
const _districtLabelCache = {};
function resolveDistrict(city, district){
  const list = (BDATA && BDATA.options[city] && BDATA.options[city].districts) || [];
  const dc = canonOf(list, district); if (dc) return dc;
  if (!_districtLabelCache[city]){
    const exact = {}, norm = {};
    for (const d of list){
      const labels = [];
      for (const lst of Object.values(BDATA.districts_by_city || {}))
        for (const x of (lst || [])) if (x && x.en === d && x.ar) labels.push(x.ar);
      try { if (typeof districtAr === 'function') labels.push(districtAr(d)); } catch(e){ if (typeof dcWarnOnce === 'function') dcWarnOnce('district-label', e); }
      for (const l of labels){
        if (l && !(l in exact)) exact[l] = d;
        const nl = normAr(l); if (nl && !(nl in norm)) norm[nl] = d;
      }
    }
    _districtLabelCache[city] = { exact, norm };
  }
  const cache = _districtLabelCache[city];
  return cache.exact[district] || cache.norm[normAr(district)] || null;
}
function headerIndex(header){
  const idx = {};
  header.forEach((h, i) => {
    const k = String(h || '').trim().toLowerCase().replace(/[\s_]+/g, '');
    for (const [canon, names] of Object.entries(ALIASES)) if (names.includes(k) && idx[canon] === undefined) idx[canon] = i;
  });
  return idx;
}

/* ------------------------------------------------------------------ validation (mirrors the demo submit handler) */
/* D275/D281: one canonical payment vocabulary in every door. */
const canonPayment = v => ({ 'Installments':'Installment', 'Cash or Installments':'Cash or Installment' }[v] || v);
const PAYMENT_OK = ['Cash','Installment','Cash or Installment'];
/* D292/D347: city-name district artifacts are LABELLED with a warning in
   bulk (valued as-is; refusal would change the verified 15/12 fixture and
   remains Mohamed's open decision). Madinaty/Mostakbal City under New Cairo
   remain allowed, matching the citizen guard; El Mandara only
   Alexandria/North Coast; Sawari/Sawary only Alexandria (citizen mirror).
   District equal to its own city is the same city-name artifact in every
   door: hidden from citizen/gov-single selectable lists (D236), labelled
   with a warning and valued in bulk. */
function isArtifactDistrict(city, district){
  if (!district) return false;
  if (district === 'El Mandara') return !(city === 'Alexandria' || city === 'North Coast');
  if (district === 'Sawari' || district === 'Sawary') return city !== 'Alexandria';
  if (city === 'New Cairo' && (district === 'Madinaty' || district === 'Mostakbal City')) return false;
  return COVERED_CITIES.includes(district); /* D347 own-city included */
}
const bi = (ar, en) => ({ ar, en });  // R3: row notes/reasons stored bilingually so the AR/EN toggle re-renders them
const biText = v => govFillNums((v && typeof v === 'object') ? (v[document.documentElement.lang] || v[lang] || v.en || v.ar || '') : String(v ?? '')); /* D336 */
function validateRow(raw, idx){
  const ref = raw.referenceid || ('ROW-' + (idx + 1));
  const notes = [];
  const refuse = (reason, suffix) => ({ ok:false, ref, input:raw,
    reason: (reason && typeof reason === 'object') ? bi(reason.ar + (suffix || ''), reason.en + (suffix || '')) : reason });
  // city — required, must be one of the 12 covered cities (BDATA.city_lat keys)
  if (!raw.city) return refuse(bi('المدينة مفقودة.', 'City missing.'));
  const city = canonCity(raw.city.trim());
  if (!city) return { ok:false, ref, input:raw, reason: bi(
    'مدينة خارج تغطية النموذج: ' + cityLabelAr(raw.city.trim()) + '. المدن المغطاة (%%CITIES%% مدينة): ' + coveredCitiesText() + '. لا رقم لهذه المدينة — تُحال إلى تقييم ميداني/لجنة.',
    'City outside model coverage: ' + raw.city + '. Covered cities (%%CITIES%%): ' + coveredCitiesText() + '. No number for this city — refer to field/committee valuation.') };
  // district — empty = unspecified (demo default 'غير محدد'); given value must exist for that city
  let district = (raw.district || '').trim();
  if (district === 'غير محدد') district = '';  // A-2: the demo's own default district — same as empty
  if (!district) notes.push(bi('الحي فارغ/غير محدد — استُخدم الافتراضي: غير محدد.', 'District empty/unspecified — default used: unspecified.'));
  if (district === 'Sawari') district = 'Sawary'; /* D347 spelling alias, artifact guard below */
  if (district && BDATA.options[city]){
    const dc = resolveDistrict(city, district);  // D253: English or Arabic label, same city only
    if (dc) district = dc;
  }
  /* D381: an Arabic label of an artifact district (e.g. صواري) resolves to its
     canonical name for the artifact check, exactly as the English spelling
     does; ordinary other-city districts still refuse below. */
  if (district && !(BDATA.options[city] && BDATA.options[city].districts.includes(district))){
    const _cc = canonCity(district);
    if (_cc && isArtifactDistrict(city, _cc)) district = _cc;
    else for (const _oc of Object.keys(BDATA.options || {})){
      if (_oc === city) continue;
      const _dc = resolveDistrict(_oc, district);
      if (_dc && isArtifactDistrict(city, _dc)){ district = _dc; break; }
    }
  }
  const _knownSomewhere = district && BDATA && Object.values(BDATA.options || {}).some(o => (o.districts || []).includes(district));
  if (district && !(BDATA.options[city] && BDATA.options[city].districts.includes(district))
      && !(isArtifactDistrict(city, district) && _knownSomewhere)) /* D347: artifact labelled/valued, not unknown-refused */
    return refuse(bi('حي غير معروف في هذه المدينة: ', 'Unknown district for this city: '), district);
  if (district && isArtifactDistrict(city, district))  // D292: labelled, not silently accepted.
    // (Refusal would change the verified 15 valued / 12 refused fixture,
    // whose REF-012 carries district "Cairo" under Mostakbal City; the row
    // is valued with an explicit artifact warning instead — see FIX-REPORT.)
    notes.push(district === city
      ? bi('تنبيه: الحي «' + district + '» هو اسم المدينة نفسه (أثر تصنيف تخفيه واجهتا المواطن والفردي الحكومي)؛ قُيّم الصف كما هو مع هذا التحذير — راجع الحي قبل الاعتماد.',
           'Warning: district “' + district + '” is the city name itself (a classification artifact the citizen and gov-single forms hide); the row was valued as-is with this warning — verify the district before approval.')
      : bi('تنبيه: الحي «' + district + '» منسوب في البيانات الأصلية إلى مدينة أخرى (أثر تصنيف تخفيه واجهتا المواطن والفردي الحكومي)؛ قُيّم الصف كما هو مع هذا التحذير — راجع الحي قبل الاعتماد.',
           'Warning: district “' + district + '” is attributed in the source data to another city (a classification artifact the citizen and gov-single forms hide); the row was valued as-is with this warning — verify the district before approval.'));
  // compound — empty/غير محدد = unspecified (R2); any compound outside
  // BDATA.top_compounds is valued as 'أخرى' by catCode — including compounds
  // that ARE in the city list (231 of 261) — so the note must fire for every
  // non-top compound, not only unlisted ones (R3).
  let compound = (raw.compound || '').trim();
  if (compound === 'غير محدد') compound = '';
  if (!compound) notes.push(bi('الكمبوند فارغ/غير محدد — استُخدم الافتراضي: غير محدد.', 'Compound empty/unspecified — default used: unspecified.'));
  else { const cc = canonOf(BDATA.top_compounds, compound) || canonOf((BDATA.options[city] || {}).compounds || [], compound); if (cc) compound = cc; }
  if (compound && !BDATA.top_compounds.includes(compound))
    notes.push(bi('الكمبوند ليس ضمن الكمبوندات الرئيسة في النموذج — قُيّم كـ«أخرى».', 'Compound is not among the model\'s top compounds — valued as “other”.'));
  // property type — empty/غير محدد = Apartment default (R3: غير محدد means
  // unspecified, exactly as for district/compound — never a silent category);
  // unknown = refuse
  let ptype = (raw.propertytype || '').trim();
  if (!ptype || ptype === 'غير محدد'){ ptype = 'Apartment'; notes.push(bi('النوع فارغ/غير محدد — استُخدم الافتراضي: شقة.', 'Type empty/unspecified — default used: Apartment.')); }
  else { ptype = AR_VALUES.propertyType[ptype] || canonOf(Object.keys(BMODEL.cat_maps.propertyType), ptype) || ptype;
    // D214: Building/Industrial/Hotel/Land are known asset kinds with no usable
    // model data — honest no-data refusal with referral, never "unknown type".
    const NO_DATA_TYPES = { Building:['مبنى','%%BUILDING_N%% إعلان فقط في البيانات (%%BUILDING_N%% من %%LISTINGS%%) ولا كود نموذج منفصل له','only %%BUILDING_N%% listing in the data (%%BUILDING_N%% of %%LISTINGS%%) and no separate model code'],
      Industrial:['صناعي','%%INDUSTRIAL_N%% إعلانات صناعية في البيانات (%%INDUSTRIAL_N%% من %%LISTINGS%%)','%%INDUSTRIAL_N%% industrial listings in the data (%%INDUSTRIAL_N%% of %%LISTINGS%%)'],
      Hotel:['فندقي مستقل','%%HOTEL_N%% فنادق مستقلة في البيانات (%%HOTEL_N%% من %%LISTINGS%%)، والشقة الفندقية نوع مختلف لا تُستخدم بديلًا','%%HOTEL_N%% standalone hotels in the data (%%HOTEL_N%% of %%LISTINGS%%); a hotel apartment is a different type and is not a substitute'],
      Land:['أرض','الأرض فئة أصول وليست نوع عقار في هذا النموذج','land is an asset class, not a property type in this model'] };
    const ndKey = NO_DATA_TYPES[ptype] ? ptype : ({'مبنى':'Building','صناعي':'Industrial','فندقي':'Hotel','فندقي مستقل':'Hotel','أرض':'Land'})[ptype];
    if (ndKey){ const nd = NO_DATA_TYPES[ndKey]; return { ok:false, ref, input:raw, reason: bi(
      'لا بيانات كافية لتقدير نوع «' + nd[0] + '» — ' + nd[1] + '. لا رقم؛ يُحال إلى تقييم ميداني/لجنة معتمدة (للمبنى/الأرض: مساحة وواجهة واستخدام مسموح ومرافق وطريق وصول؛ للصناعي: تراخيص وتكلفة إحلال؛ للفندقي: إيرادات تشغيل).',
      'Not enough data to value type “' + ndKey + '” — ' + nd[2] + '. No number; refer to field/approved-committee valuation (building/land: area, frontage, permitted use, utilities, road access; industrial: licensing and replacement cost; hotel: operating revenue).') }; }
    if (!(ptype in BMODEL.cat_maps.propertyType)) return refuse(bi('نوع عقار غير معروف: ', 'Unknown property type: '), ptype); }
  // D224: thin-type types can yield estimates identical to another type when the
  // model does not split on type at these inputs — disclose, never imply equal value.
  if (typeN(ptype) !== undefined && typeN(ptype) < 20)
    notes.push(bi('نوع بعينة رقيقة (' + typeN(ptype) + ' من %%LISTINGS%% إعلانات)؛ قد يتطابق هذا التقدير مع تقدير نوع آخر عند المدخلات نفسها إذا لم يفرّق النموذج بينهما هنا — التطابق لا يعني تساوي القيمة السوقية.',
                  'Thin-sample type (' + typeN(ptype) + ' of %%LISTINGS%% listings); this estimate may coincide with another type at the same inputs if the model does not split on type here — coincidence does not mean equal market value.'));
  // finishing — empty/غير محدد = Fully Finished default; unknown = refuse
  let fin = (raw.finishingstatus || '').trim();
  if (!fin || fin === 'غير محدد'){ fin = 'Fully Finished'; notes.push(bi('التشطيب فارغ/غير محدد — استُخدم الافتراضي: تشطيب كامل.', 'Finishing empty/unspecified — default used: Fully Finished.')); }
  else { fin = AR_VALUES.finishingStatus[fin] || canonOf(Object.keys(BMODEL.cat_maps.finishingStatus), fin) || fin;
    if (!(fin in BMODEL.cat_maps.finishingStatus)) return refuse(bi('تشطيب غير معروف: ', 'Unknown finishing status: '), fin); }
  // payment — empty/غير محدد = Cash; unknown = refuse; installment rules mirror the demo
  let pay = (raw.paymentmethod || '').trim();
  if (!pay || pay === 'غير محدد'){ pay = 'Cash'; notes.push(bi('طريقة الدفع فارغة/غير محددة — استُخدم الافتراضي: كاش.', 'Payment method empty/unspecified — default used: Cash.')); }
  else { pay = AR_VALUES.paymentMethod[pay] || (/^cash\s*\/\s*installments?$/i.test(pay) ? 'Cash or Installment' : null) || canonOf(Object.keys(BMODEL.cat_maps.paymentMethod), pay) || pay; /* D337 Cash/Installment canonical */
    if (!(pay in BMODEL.cat_maps.paymentMethod)) return refuse(bi('طريقة دفع غير معروفة: ', 'Unknown payment method: '), pay);
    pay = canonPayment(pay); }  // D275/D281: Installments -> Installment etc.
  const years = raw.installmentyears === '' ? 0 : numVal(raw.installmentyears);
  const down = raw.downpaymentpercent === '' ? 0 : numVal(raw.downpaymentpercent);
  if (pay !== 'Cash'){
    if (!(Number.isInteger(years) && years >= 1 && years <= 30)) return refuse(bi('سنوات التقسيط غير صالحة مع الدفع بالتقسيط (يجب سنوات صحيحة 1–30): ', 'Installment years invalid with installment payment (must be whole years 1–30): '), raw.installmentyears);
    if (!(down > 0 && down <= 100)) return refuse(bi('نسبة المقدم غير صالحة مع الدفع بالتقسيط (يجب >0–100): ', 'Down-payment % invalid with installment payment (must be >0–100): '), raw.downpaymentpercent);
  } else if ((raw.installmentyears !== '' && years !== 0) || (raw.downpaymentpercent !== '' && down !== 0)){
    notes.push(bi('سنوات/مقدم التقسيط تُجاهلت لأن الدفع كاش (كما في المنصة).', 'Installment years/down ignored because payment is Cash (as in the demo).'));
  }
  // area — required, numeric, 20–2000 (demo rule, NOT clamped)
  const area = numVal(raw.areasqm);
  if (raw.areasqm === '' || raw.areasqm === undefined || !isFinite(area)) return refuse(bi('المساحة مفقودة أو غير رقمية (المُدخل: ', 'Area missing or not numeric (entered: '), (String(raw.areasqm ?? '').trim() || (lang === 'ar' ? 'فارغ' : 'empty')) + ')');
  if (!(area >= 20 && area <= 2000)) return refuse(bi('مساحة خارج النطاق المسموح 20–2000 م²: ', 'Area outside the allowed 20–2000 m² range: '), raw.areasqm);
  // beds / baths — empty = defaults 3 / 2 (data.json num_defaults);
  // D255: whole numbers 0-20 only; fractional/negative/>20 refused with the
  // entered value stated, never clamped silently.
  const bb = (v, def, nameAr, nameEn) => {
    if (v === '' || v === undefined) { notes.push(bi(nameAr + ' فارغ — استُخدم الافتراضي: ' + def + '.', nameEn + ' empty — default used: ' + def + '.')); return def; }
    const n = numVal(v);
    if (!isFinite(n) || !Number.isInteger(n) || n < 0 || n > 20)
      return { err: bi(nameAr + ' يجب أن يكون عددًا صحيحًا بين 0 و20 (المُدخل: ' + v + ').', nameEn + ' must be a whole number between 0 and 20 (entered: ' + v + ').') };
    return n;
  };
  const beds = bb(raw.bedrooms, (BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bedrooms)??3, 'الغرف', 'Bedrooms');
  if (beds && beds.err) return refuse(beds.err);
  const baths = bb(raw.bathrooms, (BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bathrooms)??2, 'الحمامات', 'Bathrooms');
  if (baths && baths.err) return refuse(baths.err);
  // asking price — optional; if present must be a finite number >= 0
  let asking = null;
  if (raw.askingprice !== '' && raw.askingprice !== undefined){
    asking = numVal(raw.askingprice);
    // D216: asking 0/negative is a data error in a government list — refused with
    // a reason (leave the field empty if unknown); never a -100% deviation.
    if (!isFinite(asking) || asking <= 0) return refuse(bi('السعر المطلوب/المصرّح به يجب أن يكون أكبر من صفر أو يُترك فارغًا (المُدخل: ', 'Asking/declared price must be above zero or left empty (entered: '), raw.askingprice + ')');
  }
  notes.push((typeof window !== 'undefined' && window.dcAreaModelNoteTexts) ? Object.assign({}, window.dcAreaModelNoteTexts)
    : bi('تنبيه نموذج: نموذج شجري — قد يثبت التقدير عند المساحات الكبيرة (تشبّع) بدل الزيادة المنتظمة؛ لا يُقرأ سعر المتر عندها كسعر خطي.', 'Model note: a tree model — the estimate can stay flat at large areas (saturation) instead of rising steadily; the per-m² figure there is not a linear price.')); /* D336 */
  return { ok:true, ref, notes, row: {
    city, district, compound, propertyType: ptype, finishingStatus: fin,
    paymentMethod: pay, installmentYears: years, downPaymentPercent: down,
    areaSqm: area, bedrooms: beds, bathrooms: baths, askingPrice: asking } };
}

/* ------------------------------------------------------------------ reliability (honest, sourced) */
function reliability(city){
  const n = (BDATA.options[city] && BDATA.options[city].n) || 0;
  // Model error is fixed and published: MAPE 30.39% random / 36.75% compound holdout.
  // Reliability here = city sample size only; thin if n < 20 (same threshold as the demo).
  return { n, thin: n < 20 };
}
function reliabilityLabel(rel){  // R3: label rendered in the CURRENT language, never frozen at run time
  if (!rel || typeof rel.n !== 'number') return '';
  // D224: sample size only — never "adequate" reassurance beside a ±51.28% range.
  return govFillNums(lang === 'ar'
    ? (rel.thin ? 'عينة رقيقة' : 'حجم عينة المدينة') + ' n=' + rel.n + ' — النطاق ±%%Q%%% وMAPE %%MAPE_R%%% لا يتقلصان بحجم العينة'
    : (rel.thin ? 'Thin sample' : 'City sample size') + ' n=' + rel.n + ' — the ±%%Q%%% range and %%MAPE_R%%% MAPE do not shrink with sample size');
}

/* ------------------------------------------------------------------ audit trail */
let storageWarned = false;
function storageWarn(){  // R4: never lose persistence silently (quota / corrupted store)
  if (storageWarned) return; storageWarned = true;
  const rn = document.getElementById('govRestoreNote');
  if (rn) rn.textContent = lang === 'ar' ? 'تحذير: تعذر حفظ النتائج/السجل محليًا (مساحة التخزين ممتلئة أو تالفة) — صدّر النتائج وسجل التدقيق قبل إغلاق الصفحة.' : 'Warning: results/audit could not be saved locally (storage full or corrupted) — export results and audit trail before closing the page.';
}
function audit(action, ref, detail){
  syncOperatorFromDOM();
  const d = (detail && typeof detail === 'object') ? detail : { ar: detail || '', en: detail || '' };
  const ev = { ts: new Date().toISOString(), operator: operatorName || 'مشغّل غير مسمّى (unnamed operator)', action, ref: ref || '',
               detail: d.en || d.ar || '', detailAr: d.ar || d.en || '' };
  auditTrail.push(ev);
  try { localStorage.setItem('dc-gov-bulk-audit-v1', JSON.stringify(auditTrail)); } catch(e){ storageWarn(); }
  renderAudit();
}
function loadAudit(){  // R4: a corrupted/non-array store must never crash boot
  try { const v = JSON.parse(localStorage.getItem('dc-gov-bulk-audit-v1') || '[]');
    /* D294: full entry validation like valued rows — parseable timestamp,
       known action vocabulary, every string length-capped. */
    const ACTIONS = ['run','file-rejected','approve','flag','export-results','export-audit','single-valuation','single-added-to-queue'];
    const cap = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
    auditTrail = Array.isArray(v) ? v.filter(e => e && typeof e === 'object' && !Array.isArray(e)
      && typeof e.ts === 'string' && e.ts.length <= 64 && !isNaN(Date.parse(e.ts)) && ACTIONS.includes(e.action)).slice(-5000).map(e => ({
        ts:e.ts, operator: cap(e.operator, 200) && e.operator !== 'operator' ? cap(e.operator, 200) : 'مشغّل غير مسمّى (unnamed operator)', action:e.action,
        ref: cap(e.ref, 200), detail: cap(e.detail, 2000),
        detailAr: cap(e.detailAr, 2000) || cap(e.detail, 2000) })) : []; }
  catch(e){ auditTrail = []; }
}
function rowFingerprint(r){ return JSON.stringify(r.input || {}); }
function saveReviews(){
  try {
    // R3: merge with previously stored decisions instead of overwriting them —
    // approving a row in file B must not erase file A's stored decisions.
    // Each decision also carries the row-input fingerprint, so an edited file
    // reusing name+ref+row (even with a coincidentally identical estimate)
    // can never inherit another row's approval/flag.
    let prev = []; try { prev = JSON.parse(localStorage.getItem('dc-gov-bulk-reviews-v1') || '[]'); } catch(e){ prev = []; } if (!Array.isArray(prev)) prev = [];
    const byKey = {}; prev.forEach(s => byKey[s.key || s.ref] = s);
    valuedRows.forEach(r => byKey[r.key] = { key:r.key, ref:r.ref, status:r.status, flagReason:r.flagReason || '', estimate:r.estimate, fp: rowFingerprint(r) });
    localStorage.setItem('dc-gov-bulk-reviews-v1', JSON.stringify(Object.values(byKey)));
  } catch(e){ storageWarn(); }
  saveResults();  // A-6: a review decision is part of the persisted run
}
function loadReviews(){
  try {
    let saved = JSON.parse(localStorage.getItem('dc-gov-bulk-reviews-v1') || '[]'); if (!Array.isArray(saved)) saved = [];
    const byKey = {}; saved.forEach(s => byKey[s.key || s.ref] = s);  // A-3: keyed by row, never by ref alone
    // R1-1 (12 Dec 2026): a stored decision is restored only for the same
    // file AND the same estimate — a different file (or an edited file)
    // reusing ref+row must never inherit another row's approval/flag.
    valuedRows.forEach(r => { const sv = byKey[r.key];
      if (sv && typeof sv === 'object' && (sv.fp === undefined || sv.fp === rowFingerprint(r)) && (sv.estimate === undefined || sv.estimate === r.estimate)){
        r.status = ['pending','approved','flagged'].includes(sv.status) ? sv.status : 'pending'; /* D342 whitelist */
        r.flagReason = typeof sv.flagReason === 'string' ? sv.flagReason.slice(0, 500) : ''; } });
  } catch(e){ console.warn('[state] review restore failed:', e && e.message || e); }
}
/* A-6: persist the run itself (results + operator) so the queue survives reload. */
function saveResults(){
  try { localStorage.setItem('dc-gov-bulk-results-v1', JSON.stringify({ fileName: runFileName, runAt, valuedRows, refusedRows, duplicateRefs })); }
  catch(e){ storageWarn(); }
}
/* D257: a restored row is never trusted. Every stored input field is
   validated with the live-validator bounds and the estimate/range/ppsqm/
   deviation/reliability are recomputed from the stored input through the
   same model. Invalid fields discard the row; a stored estimate that does
   not match the recomputation downgrades any approved/flagged status to
   pending with a bilingual note — it never displays/exports as approved. */
const FINISHING_OK = ['Fully Finished','Super Lux','Semi-Finished','Core & Shell'];
function validateStoredInput(inp){
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
  if (!inp || typeof inp !== 'object' || Array.isArray(inp)) return null;
  if (typeof inp.city !== 'string' || !COVERED_CITIES.includes(inp.city)) return null;
  if (typeof inp.propertyType !== 'string' || !MODEL_TYPES.includes(inp.propertyType)) return null;
  const district = (typeof inp.district === 'string' && inp.district.length <= 200) ? (inp.district === 'Sawari' ? 'Sawary' : inp.district) : null; /* D347 alias */
  if (district === null) return null;
  if (district && BDATA && BDATA.options[inp.city] && !BDATA.options[inp.city].districts.includes(district)
      && !(isArtifactDistrict(inp.city, district) && Object.values(BDATA.options || {}).some(o => (o.districts || []).includes(district)))) return null; /* D347 restore parity */
  if (typeof inp.compound !== 'string' || inp.compound.length > 200) return null; /* D348 */
  if (!FINISHING_OK.includes(inp.finishingStatus)) return null;
  const payCanon = canonPayment(inp.paymentMethod);  // D275: legacy spellings restore, never vanish
  if (!PAYMENT_OK.includes(payCanon)) return null;
  const years = num(inp.installmentYears), down = num(inp.downPaymentPercent);
  if (years === null || down === null || years < 0 || years > 30 || down < 0 || down > 100) return null;
  if (payCanon !== 'Cash' && (!(Number.isInteger(years) && years >= 1 && years <= 30) || !(down > 0 && down <= 100))) return null;
  const area = num(inp.areaSqm);
  if (area === null || area < 20 || area > 2000) return null;
  const beds = (inp.bedrooms === null || inp.bedrooms === undefined) ? ((BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bedrooms)??3) : num(inp.bedrooms);
  const baths = (inp.bathrooms === null || inp.bathrooms === undefined) ? ((BDATA&&BDATA.num_defaults&&BDATA.num_defaults.bathrooms)??2) : num(inp.bathrooms);
  if (beds === null || baths === null || !Number.isInteger(beds) || !Number.isInteger(baths)
      || beds < 0 || beds > 20 || baths < 0 || baths > 20) return null;
  const asking = (inp.askingPrice === null || inp.askingPrice === undefined) ? null : num(inp.askingPrice);
  if (inp.askingPrice !== null && inp.askingPrice !== undefined && (asking === null || asking <= 0)) return null;
  return { city: inp.city, district, compound: inp.compound, propertyType: inp.propertyType,
    finishingStatus: inp.finishingStatus, paymentMethod: payCanon,
    installmentYears: years, downPaymentPercent: down, areaSqm: area,
    bedrooms: beds, bathrooms: baths, askingPrice: asking };
}
function recomputeStored(inp){  // shared with apply.js gov-single restore (D257)
  if (!BMODEL || !BDATA) return null;
  const v = validateStoredInput(inp); if (!v) return null;
  const res = valueRow(v);
  return { input: v, ...res, reliability: reliability(v.city),
    askingDev: v.askingPrice !== null ? ((v.askingPrice - res.estimate) / res.estimate * 100) : null };
}
function sanitizeStoredRow(r){
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
  if (!r || typeof r !== 'object' || !r.input || typeof r.input !== 'object') return null;
  if (typeof r.ref !== 'string' || !r.ref || r.ref.length > 200) return null; /* D348 */
  if (!['pending','approved','flagged'].includes(r.status)) return null;
  if (!Array.isArray(r.notes)) return null;
  /* D348/D379: over-cap notes truncate below, never wholesale-reject the row */
  const notes = [];
  for (const n of r.notes.slice(0, 50)){
    if (typeof n === 'string'){ if (n.length > 2000) return null; notes.push(n); }
    else if (n && typeof n === 'object' && typeof n.ar === 'string' && typeof n.en === 'string'){
      const o = {}; for (const k of ['ar','en','fr','ru','zh','ja','ko','de'])
        if (typeof n[k] === 'string'){ if (n[k].length > 2000) return null; o[k] = n[k]; }
      notes.push(o); }
    else return null;
  }
  /* D336: restored/exported rows always carry the saturation disclosure. */
  const _isSat = n => /تشبّع|saturation|Sättigung|饱和|飽和|포화|насыщение/i.test(typeof n === 'string' ? n : (n.ar || '') + (n.en || ''));
  const _hasSat = notes.some(_isSat);
  if (notes.length > (_hasSat ? 49 : 48)) notes.length = _hasSat ? 49 : 48; /* D379: room for saturation + restore notice */
  /* D406: truncation itself can drop the saturation note (exactly 50 notes,
     saturation last at index 49) — re-check after the cut and re-add it,
     reserving room for the restore notice pushed below (total stays <=50). */
  if (!notes.some(_isSat)) {
    if (notes.length > 48) notes.length = 48;
    notes.push((typeof window !== 'undefined' && window.dcAreaModelNoteTexts) ? Object.assign({}, window.dcAreaModelNoteTexts)
      : { ar:'تنبيه نموذج: نموذج شجري — قد يثبت التقدير عند المساحات الكبيرة (تشبّع) بدل الزيادة المنتظمة؛ لا يُقرأ سعر المتر عندها كسعر خطي.',
          en:'Model note: a tree model — the estimate can stay flat at large areas (saturation) instead of rising steadily; the per-m² figure there is not a linear price.' });
  }
  const rec = recomputeStored(r.input);  // null when model not ready or any field invalid
  if (!rec) return null;
  const storedEst = num(r.estimate);
  let status = r.status, flagReason = typeof r.flagReason === 'string' ? r.flagReason.slice(0, 500) : '';
  if (storedEst === null || Math.abs(Math.round(storedEst) - rec.estimate) > 1){
    if (status !== 'pending'){ status = 'pending'; flagReason = ''; }
    notes.push({ ar:'تنبيه استعادة: التقدير المحفوظ لم يطابق إعادة الحساب من المدخلات المحفوظة، فاستُبدل بالقيمة المعاد حسابها وأُعيدت حالة المراجعة إلى «بانتظار المراجعة».',
                 en:'Restore notice: the stored estimate did not match recomputation from the stored inputs, so it was replaced by the recomputed value and review status was reset to pending.' });
  }
  const str = v => (typeof v === 'string' ? v : '');
  return { key: (str(r.key) || ('stored|' + r.ref)).slice(0, 500), ref: r.ref, input: rec.input,
    estimate: rec.estimate, low: rec.low, high: rec.high, ppsqm: rec.ppsqm,
    reliability: rec.reliability, notes, status, flagReason,
    askingDev: rec.askingDev,
    source: r.source === 'single' ? 'single' : 'bulk',
    entity: str(r.entity).slice(0,200), entityEn: str(r.entityEn).slice(0,200), operator: str(r.operator).slice(0,200),
    runAt: str(r.runAt).slice(0,64), sourceFile: str(r.sourceFile).slice(0,300) };  // D294 length caps
}
function loadResults(){
  try {
    const saved = JSON.parse(localStorage.getItem('dc-gov-bulk-results-v1') || 'null');
    if (!saved || !Array.isArray(saved.valuedRows)) return false;
    // D209: invalid rows are dropped, valid rows keep working; ranges recomputed.
    valuedRows = saved.valuedRows.slice(0, 10000).map(sanitizeStoredRow).filter(Boolean); /* D348 */
    /* D294: refused rows restored with full validation (D257 pattern) —
       whitelisted input keys with capped string values, capped reason and
       provenance strings; anything else is dropped, never rendered/exported. */
    const _capS = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
    const _INPUT_KEYS = ['referenceid','city','district','compound','propertytype','finishingstatus','paymentmethod','installmentyears','downpaymentpercent','areasqm','bedrooms','bathrooms','askingprice'];
    const _cleanRefused = r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
      if (typeof r.ref !== 'string' || !r.ref || r.ref.length > 200) return null;
      if (!r.input || typeof r.input !== 'object' || Array.isArray(r.input)) return null;
      const input = {};
      for (const k of _INPUT_KEYS){ const v = r.input[k];
        if (v === undefined) continue;
        if (typeof v !== 'string' || v.length > 500 || /[<>\u0000-\u001F\u007F]/.test(v)) return null;
        input[k] = v; }
      let reason = null;
      if (typeof r.reason === 'string' && r.reason.length <= 2000) reason = r.reason;
      else if (r.reason && typeof r.reason.ar === 'string' && typeof r.reason.en === 'string'
               && r.reason.ar.length <= 2000 && r.reason.en.length <= 2000)
        reason = { ar:r.reason.ar, en:r.reason.en };
      if (!reason) return null;
      return { ref:r.ref, input, reason,
        entity:_capS(r.entity,200), entityEn:_capS(r.entityEn,200),
        operator:_capS(r.operator,200), runAt:_capS(r.runAt,64),
        sourceFile:_capS(r.sourceFile,300), source:'bulk' };
    };
    refusedRows = Array.isArray(saved.refusedRows)
      ? saved.refusedRows.slice(0, 5000).map(_cleanRefused).filter(Boolean) : [];
    duplicateRefs = Array.isArray(saved.duplicateRefs) ? saved.duplicateRefs.filter(x => typeof x === 'string' && x.length <= 200).slice(0, 5000) : [];
    runFileName = typeof saved.fileName === 'string' ? saved.fileName.slice(0, 300) : '';
    runAt = (typeof saved.runAt === 'string' && saved.runAt.length <= 64 && !isNaN(Date.parse(saved.runAt))) ? saved.runAt : '';
    lastRunState = (valuedRows.length || refusedRows.length) ? 'ok' : 'none';
    loadReviews();
    return valuedRows.length > 0 || refusedRows.length > 0;
  } catch(e){ return false; }
}
function saveOperator(){
  try { localStorage.setItem('dc-gov-bulk-operator-v1', operatorName); } catch(e){ storageWarn(); }
}
function loadOperator(){
  try { operatorName = String(localStorage.getItem('dc-gov-bulk-operator-v1') || '').slice(0, 200); } catch(e){ operatorName = ''; }
  ['govOperator','govOperatorSingle'].forEach(id => { const el = document.getElementById(id); if (el) el.value = operatorName; });
}

/* ------------------------------------------------------------------ run */
function runCSV(text, fileName){
  if (!BMODEL || !BDATA){ setStatus(t('loadFail')); return; }  // R2: never crash / clear results before model load
  // D217: a bulk run replaces only prior BULK rows; queued singles are preserved
  // (merged) and labelled by source. A rejected file leaves the whole queue intact.
  const keptSingles = valuedRows.filter(r => r.source === 'single');
  const rejectRun = (ar, en, auditEn) => {
    lastRunState = 'rejected'; renderAll();
    setStatus({ ar: ar + ' لم تتغير قائمة المراجعة الحالية (بما فيها الصفوف المرفوضة السابقة).',
                en: en + ' The current review queue (including earlier refused rows) is unchanged.' });
    audit('file-rejected', fileName || '', { ar: ar + ' لم تتغير قائمة المراجعة الحالية.', en: auditEn + ' The current review queue was left unchanged.' });
    saveResults();
  };
  const rn = document.getElementById('govRestoreNote'); if (rn) rn.textContent = '';
  const parsed = parseCSV(text);
  if (parseCSV.error){ rejectRun('ملف CSV غير سليم: علامة اقتباس غير مغلقة — رُفض الملف كله حتى لا تضيع صفوف بصمت.',
    'Malformed CSV: unterminated quoted field — whole file refused so no rows are silently lost.',
    'Malformed CSV: unterminated quoted field.'); return; }
  if (!parsed.length){ rejectRun('الملف فارغ أو بلا صفوف صالحة.', 'File is empty or has no valid rows.', 'Empty file (0 rows).'); return; }
  const idx = headerIndex(parsed[0]);
  if (idx.city === undefined || idx.areasqm === undefined){ rejectRun(
    'خطأ في الترويسة: عمودا المدينة (city) والمساحة (areaSqm) إلزاميان.',
    'Header error: city and areaSqm columns are required.', 'Missing required columns city / areaSqm.'); return; }
  const dataRows = parsed.slice(1);
  if (!dataRows.length){ rejectRun('الملف يحتوي على الترويسة فقط — لا صفوف بيانات للتقييم.',
    'File contains only the header row — no data rows to value.', 'Header-only file (0 data rows).'); return; }
  if (dataRows.length > MAX_BULK_ROWS){ rejectRun(  // D256: cap refused before any valuation
    'الملف يحتوي على ' + dataRows.length + ' صف بيانات، والحد الأقصى المعلن هو 5,000 صف في الملف الواحد — رُفض الملف قبل التقييم. قسّم القائمة إلى ملفات لا يتجاوز كل منها 5,000 صف وارفعها تباعًا.',
    'File contains ' + dataRows.length + ' data rows; the disclosed cap is 5,000 rows per file — refused before valuation. Split the list into files of at most 5,000 rows and upload them in turn.',
    'File refused: ' + dataRows.length + ' data rows exceed the disclosed 5,000-row per-file cap.'); return; }
  // Valid file: now replace prior bulk rows only (D217).
  valuedRows = keptSingles.slice(); refusedRows = []; duplicateRefs = [];
  runFileName = fileName || ''; runAt = new Date().toISOString(); lastRunState = 'ok';
  const ent = bulkEntitySel(); syncOperatorFromDOM();
  // A-3: detect duplicate referenceIds up front — reviews are keyed per row
  // (file name + ref + row index, R1-1) with an estimate match, so no
  // decision can ever be overwritten by another row with the same ref,
  // and no decision can leak into a different file reusing the same ref.
  const seenRefs = {};
  dataRows.forEach((cells, i) => {
    const r = (cells[idx.referenceid] ?? '').trim() || ('ROW-' + (i + 1));
    if (seenRefs[r]){ if (!duplicateRefs.includes(r)) duplicateRefs.push(r); }
    seenRefs[r] = true;
  });
  dataRows.forEach((cells, i) => {
    const raw = {};
    for (const [canon, ci] of Object.entries(idx)) raw[canon] = (cells[ci] ?? '').trim();
    const v = validateRow(raw, i);
    if (!v.ok){ refusedRows.push({ ...v, source:'bulk', entity: ent.entity, entityEn: ent.entityEn,
      operator: operatorName, runAt, sourceFile: runFileName }); return; }
    const res = valueRow(v.row);
    const rel = reliability(v.row.city);
    valuedRows.push({ key: runFileName + '|' + v.ref + '#' + i, ref: v.ref, input: v.row, ...res, reliability: rel, notes: v.notes,
      status: 'pending', flagReason: '', source:'bulk', entity: ent.entity, entityEn: ent.entityEn,
      operator: operatorName, runAt, sourceFile: runFileName,
      askingDev: v.row.askingPrice !== null && v.row.askingPrice !== undefined ? ((v.row.askingPrice - res.estimate) / res.estimate * 100) : null });
  });
  loadReviews();
  const bulkValued = valuedRows.filter(r => r.source !== 'single').length;
  audit('run', fileName || '', {
    ar: 'قيّم ' + bulkValued + ' صفًا جماعيًا؛ رُفض ' + refusedRows.length + ' صفًا؛ وحُفظ ' + keptSingles.length + ' صف فردي سابق في القائمة.' + (ent.entity ? ' الجهة: ' + ent.entity + '.' : '') + (duplicateRefs.length ? ' مراجع مكررة: ' + duplicateRefs.join('، ') : ''),
    en: 'Valued ' + bulkValued + ' bulk rows; refused ' + refusedRows.length + ' rows; preserved ' + keptSingles.length + ' earlier single rows in the queue.' + (ent.entityEn ? ' Entity: ' + ent.entityEn + '.' : '') + (duplicateRefs.length ? ' Duplicate refs: ' + duplicateRefs.join(', ') : '') });
  renderAll({ complete:true, keptSingles: keptSingles.length });
  saveResults();
}
function setStatus(msg){  // D219: bilingual status survives language switches
  lastStatus = (msg && typeof msg === 'object') ? msg : { ar: String(msg || ''), en: String(msg || '') };
  const el = document.getElementById('govBulkStatus');
  if (el) el.textContent = lang === 'ar' ? lastStatus.ar : lastStatus.en;
}

/* ------------------------------------------------------------------ rendering */
const fmtN = n => Math.round(Number(n || 0)).toLocaleString('en-US');
function esc(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }  // D285: single-quote escape aligned
function renderAll(opts){
  const s = document.getElementById('govBulkSummary'); if (!s) return;
  const counts = { pending:0, approved:0, flagged:0 };
  valuedRows.forEach(r => counts[r.status] = (counts[r.status] || 0) + 1);
  const singles = valuedRows.filter(r => r.source === 'single').length;
  const bulkN = valuedRows.length - singles;
  s.innerHTML = `<b>${t('summary')}:</b> ${t('valued')} <b>${valuedRows.length}</b>` +
    (singles ? ` (${lang === 'ar' ? 'جماعي' : 'bulk'} ${bulkN} + ${lang === 'ar' ? 'فردي محفوظ' : 'preserved single'} ${singles})` : '') +
    ` · ${t('refused')} <b>${refusedRows.length}</b> · ` +
    `${t('pending')} <b>${counts.pending}</b> · ${t('approved')} <b>${counts.approved}</b> · ${t('flagged')} <b>${counts.flagged}</b>` +
    (duplicateRefs.length ? `<br><span class="warn">${esc(t('dupWarn'))}${duplicateRefs.map(esc).join(', ')}</span>` : '');
  const col = { ref:t('colRef'), city:t('colCity'), dist:t('colDist'), type:t('colType'), area:t('colArea'),
    est:t('colEst'), low:t('colLow'), high:t('colHigh'), ppsqm:t('colPpsqm'), rel:t('colRel'),
    notes:t('notes'), status:t('colStatus'), act:t('colAct') };
  const tb = document.getElementById('govBulkResults'); if (!tb) return;
  tb.innerHTML = valuedRows.map((r, i) => {
    const asking = r.input.askingPrice;
    const pill = (typeof asking === 'number' && asking > 0 && typeof r.askingDev === 'number')
      ? `<br><span class="pill ${asking > r.high ? 'warn' : asking < r.low ? 'info' : 'good'}">${lang === 'ar' ? 'السعر المطلوب/المصرّح به' : 'Asking/declared'} ${(r.askingDev >= 0 ? '+' : '-') + (Math.abs(r.askingDev) > 1000000 ? '>1,000,000' : Math.abs(r.askingDev).toLocaleString('en-US', {minimumFractionDigits:1, maximumFractionDigits:1}))}% — ${asking > r.high ? (lang === 'ar' ? 'أعلى من النطاق' : 'above range') : asking < r.low ? (lang === 'ar' ? 'أقل من النطاق' : 'below range') : (lang === 'ar' ? 'داخل النطاق' : 'inside range')}</span>` : '';
    const prov = `<br><span class="small muted">${r.source === 'single' ? (lang === 'ar' ? 'فردي' : 'Single') : (lang === 'ar' ? 'جماعي' : 'Bulk')}` +
      `${(lang === 'ar' ? r.entity : (r.entityEn || r.entity)) ? ' · ' + esc(lang === 'ar' ? r.entity : (r.entityEn || r.entity)) : ''}` +
      `${r.sourceFile ? ' · ' + esc(r.sourceFile) : ''}${r.operator ? ' · ' + esc(r.operator) : ''}</span>`;
    const notesHtml = r.notes.length
      ? `<details><summary>${lang === 'ar' ? 'ملاحظات' : 'Notes'} (${r.notes.length})</summary>${esc(r.notes.map(biText).join(' '))}</details>` : '—';
    return `<tr>
    <td data-label="${esc(col.ref)}"><b>${esc(r.ref)}</b>${prov}</td>
    <td data-label="${esc(col.city)}">${esc(cityLabel(r.input.city))}</td>
    <td data-label="${esc(col.dist)}">${esc(districtLabel(r.input.district) || '—')}</td>
    <td data-label="${esc(col.type)}">${esc(typeLabel(r.input.propertyType))}</td>
    <td data-label="${esc(col.area)}">${esc(r.input.areaSqm)}</td>
    <td data-label="${esc(col.est)}"><b>${fmtN(r.estimate)}</b></td>
    <td data-label="${esc(col.low)}">${fmtN(r.low)}</td>
    <td data-label="${esc(col.high)}">${fmtN(r.high)}</td>
    <td data-label="${esc(col.ppsqm)}">${fmtN(r.ppsqm)}</td>
    <td data-label="${esc(col.rel)}">${esc(reliabilityLabel(r.reliability))}${pill}</td>
    <td data-label="${esc(col.notes)}">${notesHtml}</td>
    <td data-label="${esc(col.status)}" data-status="${esc(r.status)}">${r.status === 'pending' ? t('pending') : r.status === 'approved' ? t('approved') : t('flagged') + (r.flagReason ? ': ' + esc(r.flagReason) : '')}</td>
    <td data-label="${esc(col.act)}"><button data-act="approve" data-i="${i}" aria-label="${esc(t('approve') + ' — ' + r.ref)}">${t('approve')}</button>
        <button data-act="flag" data-i="${i}" aria-label="${esc(t('flag') + ' — ' + r.ref)}">${t('flag')}</button></td></tr>`;
  }).join('');
  const rb = document.getElementById('govBulkRefused');
  if (rb) rb.innerHTML = refusedRows.map(r => `<tr>
    <td data-label="${esc(col.ref)}"><b>${esc(r.ref)}</b>${(lang === 'ar' ? r.entity : (r.entityEn || r.entity)) ? '<br><span class="small muted">' + esc(lang === 'ar' ? r.entity : (r.entityEn || r.entity)) + '</span>' : ''}</td>
    <td data-label="${esc(col.city)}">${esc(r.input.city ? cityLabel(r.input.city) : '—')}</td>
    <td data-label="${esc(col.area)}">${esc(r.input.areasqm || '—')}</td>
    <td data-label="${esc(t('colReason'))}">${esc(biText(r.reason))}</td></tr>`).join('') ||
    `<tr><td colspan="4">${lastRunState === 'rejected'
      ? (lang === 'ar' ? 'رُفض الملف نفسه — انظر رسالة الحالة أعلاه؛ لا صفوف مرفوضة معروضة من هذا التشغيل وقائمة المراجعة السابقة لم تتغير.'
                       : 'The file itself was rejected — see the status message above; no refused rows from this run, and the previous queue is unchanged.')
      : lastRunState === 'none'
      ? (lang === 'ar' ? 'لم يُشغَّل تقييم جماعي بعد.' : 'No bulk valuation run yet.')
      : (lang === 'ar' ? 'لا صفوف مرفوضة.' : 'No refused rows.')}</td></tr>`;
  if (!(opts && opts.keepFlag)){
    const fb = document.getElementById('govFlagBox'); if (fb) fb.style.display = 'none';
    flagTarget = null;  // R2: a re-render/re-run must not leave a stale flag target from a previous file
  }
  if (opts && opts.complete) setStatus({
    ar: 'اكتمل التقييم.' + (opts.keptSingles ? ' حُفظ ' + opts.keptSingles + ' صف فردي سابق في قائمة المراجعة (موسوم «فردي»)، واستُبدلت صفوف الجماعي السابقة فقط.' : ''),
    en: 'Valuation complete.' + (opts.keptSingles ? ' Preserved ' + opts.keptSingles + ' earlier single row(s) in the queue (labelled “Single”); only prior bulk rows were replaced.' : '') });
}
const AUDIT_ACTION_AR = { 'run':'تشغيل تقييم جماعي', 'file-rejected':'رفض ملف', 'approve':'اعتماد صف',
  'flag':'تعليم صف', 'export-results':'تنزيل النتائج CSV', 'export-audit':'تنزيل سجل التدقيق',
  'single-valuation':'تقييم فردي', 'single-added-to-queue':'إضافة فردي إلى قائمة المراجعة' };
function renderAudit(){
  const el = document.getElementById('govAuditList');
  if (!el) return;
  const fEl = document.getElementById('govAuditFilter');
  const f = fEl ? fEl.value.trim().toLowerCase() : '';
  const rows = auditTrail.slice().reverse().filter(e => !f ||
    [e.operator, e.action, AUDIT_ACTION_AR[e.action] || '', e.ref, e.detail, e.detailAr].join(' ').toLowerCase().includes(f));
  el.innerHTML = rows.length ? rows.map(e =>
    `<li><code>${esc(cairoStamp(e.ts))}</code> — <b>${esc(e.operator)}</b> — ${esc(lang === 'ar' ? (AUDIT_ACTION_AR[e.action] || e.action) : e.action)}${e.ref ? ' — ' + esc(e.ref) : ''}${(lang === 'ar' ? e.detailAr : e.detail) ? ' — ' + esc(lang === 'ar' ? e.detailAr : e.detail) : ''}</li>`).join('')
    : `<li>${f ? (lang === 'ar' ? 'لا أحداث مطابقة لعامل التصفية.' : 'No events match the filter.') : t('auditEmpty')}</li>`;
}
let flagTarget = null;
function bindUI(){
  document.getElementById('govBulkRun').addEventListener('click', () => {
    const f = document.getElementById('govBulkUpload').files[0];
    if (!f){ setStatus({ ar:'اختر ملف CSV أولًا.', en:'Choose a CSV file first.' }); return; }
    const rd = new FileReader();
    rd.onload = () => runCSV(String(rd.result || ''), f.name);
    rd.onerror = () => { lastRunState = 'rejected'; renderAll();  // D217: queue preserved on read failure
      setStatus({ ar:'تعذر قراءة الملف المختار — لم تتغير قائمة المراجعة الحالية.', en:'Could not read the selected file — the current review queue is unchanged.' });
      audit('file-rejected', f.name || '', { ar:'خطأ قراءة ملف.', en:'FileReader error: ' + (rd.error ? rd.error.message : 'unknown') }); };
    rd.readAsText(f, 'UTF-8');
  });
  ['govOperator','govOperatorSingle'].forEach(id => { const el = document.getElementById(id); if (!el) return;
    el.addEventListener('input', e => { operatorName = e.target.value.trim().slice(0, 200); saveOperator();
      ['govOperator','govOperatorSingle'].forEach(o => { const x = document.getElementById(o); if (x && x !== e.target) x.value = operatorName; }); }); });
  const _af = document.getElementById('govAuditFilter');
  if (_af) _af.addEventListener('input', renderAudit);
  const _be = document.getElementById('govBulkEntity');
  if (_be) _be.addEventListener('change', () => { try { localStorage.setItem('dc-gov-bulk-entity-v1', _be.value); } catch(e){ storageWarn(); } });
  const _up = document.getElementById('govBulkUpload');
  if (_up) _up.addEventListener('change', () => {
    const fn = document.getElementById('govBulkFileName');
    const f = _up.files && _up.files[0];
    if (fn) fn.textContent = f ? f.name : (lang === 'ar' ? 'لم يتم اختيار ملف بعد' : 'No file chosen yet');
    if (f) setStatus({ ar:'تم اختيار الملف: ' + f.name + ' — اضغط «قيّم الملف» لتشغيل التقييم.',
                       en:'File chosen: ' + f.name + ' — press “Value file” to run the valuation.' });
  });
  const _ex = document.getElementById('govBulkExample');
  if (_ex) _ex.addEventListener('click', () => {
    const csv = 'referenceId,city,district,compound,propertyType,finishingStatus,paymentMethod,installmentYears,downPaymentPercent,areaSqm,bedrooms,bathrooms,askingPrice\n'
      + 'EXAMPLE-001,New Cairo,,,Apartment,Fully Finished,Cash,,,120,3,2,12000000\n'
      + 'EXAMPLE-002,Alexandria,Smouha,,Apartment,Fully Finished,Cash,,,140,3,2,\n'
      + 'EXAMPLE-003,Giza,,,Apartment,Fully Finished,Cash,,,100,2,1,\n'
      + 'EXAMPLE-004,Aswan,,,Apartment,Fully Finished,Cash,,,120,3,2,\n';
    runCSV(csv, 'worked-example.csv');
    const fn = document.getElementById('govBulkFileName'); if (fn) fn.textContent = 'worked-example.csv';
    const kept = valuedRows.filter(r => r.source === 'single').length;
    setStatus({ ar:'مثال عملي (بيانات تجريبية للتوضيح فقط): اكتمل التقييم — راجع النتائج وقائمة المراجعة والصفوف المرفوضة وسجل التدقيق.' + (kept ? ' حُفظ ' + kept + ' صف فردي سابق في القائمة.' : ''),
                en:'Worked example (illustrative sample data only): valuation complete — see results, review queue, refused rows and audit trail.' + (kept ? ' Preserved ' + kept + ' earlier single row(s).' : '') });
  });
  document.getElementById('govBulkResults').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const r = valuedRows[+b.dataset.i]; if (!r) return;
    if (b.dataset.act === 'approve'){
      r.status = 'approved'; r.flagReason = '';
      audit('approve', r.ref, { ar:'اعتُمد صف ' + r.key + ' — التقدير ' + fmtN(r.estimate) + ' جنيه' + (r.entity ? ' — الجهة: ' + r.entity : '') + '.',
                                en:'Row ' + r.key + ' — estimate ' + fmtN(r.estimate) + ' EGP approved' + (r.entityEn ? ' — entity: ' + r.entityEn : '') + '.' });
      saveReviews(); renderAll();
      const nb = document.querySelector('#govBulkResults button[data-act="approve"][data-i="' + b.dataset.i + '"]'); if (nb) nb.focus();
    } else {
      flagTarget = r;
      const box = document.getElementById('govFlagBox');
      box.style.display = 'block';
      /* D274: flagging an APPROVED row removes its approval — say so
         explicitly before the officer saves, never silently. */
      let warn = document.getElementById('govFlagWarn');
      if (!warn){ warn = document.createElement('p'); warn.id = 'govFlagWarn'; warn.className = 'pill warn';
        warn.setAttribute('role', 'alert'); box.insertBefore(warn, box.children[1] || null); }
      if (r.status === 'approved'){
        warn.style.display = '';
        warn.textContent = lang === 'ar'
          ? 'تنبيه: هذا الصف معتمد حاليًا — حفظ التعليم سيزيل الاعتماد ويحوّله إلى مُعلَّم. ألغِ إذا لم تقصد ذلك.'
          : 'Warning: this row is currently APPROVED — saving the flag will remove the approval and mark it flagged. Cancel if that is not intended.';
      } else warn.style.display = 'none';
      document.getElementById('govFlagRef').textContent = r.ref;
      document.getElementById('govFlagReason').value = '';
      document.getElementById('govFlagReason').focus();
    }
  });
  document.getElementById('govFlagSave').addEventListener('click', () => {
    const reason = document.getElementById('govFlagReason').value.trim();
    if (!flagTarget || !valuedRows.includes(flagTarget)){ flagTarget = null; document.getElementById('govFlagBox').style.display = 'none'; return; }  // R2 stale-target guard
    if (!reason){  // D224: inline error, never a native alert
      let err = document.getElementById('govFlagError');
      if (!err){ err = document.createElement('p'); err.id = 'govFlagError'; err.className = 'pill warn';
        err.setAttribute('role', 'alert'); document.getElementById('govFlagReason').after(err); }
      err.textContent = t('reasonReq'); document.getElementById('govFlagReason').focus(); return; }
    const _fe = document.getElementById('govFlagError'); if (_fe) _fe.textContent = '';
    const _wasApproved = flagTarget.status === 'approved';  // D274
    flagTarget.status = 'flagged'; flagTarget.flagReason = reason.slice(0, 500);
    audit('flag', flagTarget.ref, { ar:'عُلّم صف ' + flagTarget.key + (_wasApproved ? ' (أُزيل اعتماده السابق)' : '') + ' — ' + reason, en:'Row ' + flagTarget.key + (_wasApproved ? ' (previous approval removed)' : '') + ' — ' + reason });
    if (_wasApproved) setStatus({ ar:'عُلّم الصف وأُزيل اعتماده السابق كما نُبّه قبل الحفظ.', en:'Row flagged and its previous approval removed, as warned before saving.' });
    const _fi = valuedRows.indexOf(flagTarget);
    flagTarget = null; saveReviews(); renderAll();
    const _fb = document.querySelector('#govBulkResults button[data-act="flag"][data-i="' + _fi + '"]'); if (_fb) _fb.focus();
  });
  document.getElementById('govFlagCancel').addEventListener('click', () => { const _fi = flagTarget ? valuedRows.indexOf(flagTarget) : -1; flagTarget = null; document.getElementById('govFlagBox').style.display = 'none'; const _fb = document.querySelector('#govBulkResults button[data-act="flag"][data-i="' + _fi + '"]'); if (_fb) _fb.focus(); });
  document.getElementById('govExportCsv').addEventListener('click', () => {
    if (!valuedRows.length && !refusedRows.length){ setStatus({ ar:'لا نتائج للتنزيل.', en:'No results to download.' }); return; }
    const _beforeExport = valuedRows.length;
    valuedRows = valuedRows.map(r => sanitizeStoredRow(r)).filter(Boolean);  // D257: recomputed from inputs before export; invalid rows never export
    if (valuedRows.length < _beforeExport)  // D275: never drop rows silently
      setStatus({ ar:'تنبيه تصدير: ' + (_beforeExport - valuedRows.length) + ' صفًا لم يجتز إعادة التحقق فلم يُصدَّر — راجع القائمة.',
                  en:'Export notice: ' + (_beforeExport - valuedRows.length) + ' row(s) failed revalidation and were not exported — review the queue.' });
    // A-7: one exportable record — valued rows AND refused rows (with reasons),
    // plus asking price + asking deviation for valued rows. rowKind tells them apart.
    const head = 'referenceId,rowKind,sourceKind,entity,entityEn,operator,runAtCairo,sourceFile,city,district,compound,propertyType,finishingStatus,paymentMethod,installmentYears,downPaymentPercent,areaSqm,bedrooms,bathrooms,askingPriceEGP,askingDeviationPct,estimateEGP,lowEGP,highEGP,ppsqmEGP,pvFromEstimateEGP,pvFromAskingEGP,engineId,modelVersion,reliability,status,flagReason,notes,refusalReason\n';  // D218 provenance columns
    const q = v => { let s = String(v ?? '').replace(/[\u202A-\u202E\u2066-\u2069]/g, '');  // D258 guard; D282: pure numbers (incl. negative deviation) stay numeric
      if (/^-?(\d+(\.\d+)?|\.\d+)$/.test(s.trim())) return s.trim();
      if (/^[\s\u0000-\u001F\u007F]*[=+\-@|%\uFF1D\uFF0B\uFF0D\uFF20\uFF5C\uFF05]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"'; };
    const valued = valuedRows.map(r => [r.ref, 'valued', r.source || 'bulk', r.entity || '', r.entityEn || '', r.operator || operatorName || '', r.runAt ? cairoStamp(r.runAt) : '', r.sourceFile || '', r.input.city, r.input.district, r.input.compound, r.input.propertyType, r.input.finishingStatus, r.input.paymentMethod, r.input.installmentYears, r.input.downPaymentPercent, r.input.areaSqm, r.input.bedrooms, r.input.bathrooms, r.input.askingPrice ?? '', r.askingDev !== null ? r.askingDev.toFixed(1) : '', r.estimate, r.low, r.high, r.ppsqm, (r.input.paymentMethod==='Cash'?r.estimate:govCashPV(r.estimate,r.input.installmentYears,r.input.downPaymentPercent,(r.input.annualDiscountPct===undefined||r.input.annualDiscountPct===''||r.input.annualDiscountPct===null)?null:Number(r.input.annualDiscountPct),'estimate_nominal')) ?? '', (r.input.askingPrice>0?(r.input.paymentMethod==='Cash'?r.input.askingPrice:govCashPV(r.input.askingPrice,r.input.installmentYears,r.input.downPaymentPercent,(r.input.annualDiscountPct===undefined||r.input.annualDiscountPct===''||r.input.annualDiscountPct===null)?null:Number(r.input.annualDiscountPct),'asking_price')):'') ?? '', govEngineReference().engine_id, govEngineReference().model_version || '', reliabilityLabel(r.reliability), r.status, r.flagReason, r.notes.map(biText).join(' '), ''].map(q).join(','));
    const refused = refusedRows.map(r => [r.ref, 'refused', 'bulk', r.entity || '', r.entityEn || '', r.operator || operatorName || '', r.runAt ? cairoStamp(r.runAt) : '', r.sourceFile || '', r.input.city || '', r.input.district || '', r.input.compound || '', r.input.propertytype || '', r.input.finishingstatus || '', r.input.paymentmethod || '', r.input.installmentyears || '', r.input.downpaymentpercent || '', r.input.areasqm || '', r.input.bedrooms || '', r.input.bathrooms || '', r.input.askingprice || '', '', '', '', '', '', '', '', '', '', biText(r.reason)].map(q).join(','));  // R4: refused rows export their full original input, not blanks
    audit('export-results', '', { ar:'نُزّلت ' + valuedRows.length + ' صفًا مقيّمًا و' + refusedRows.length + ' صفًا مرفوضًا بصيغة CSV مع الجهة والمشغّل ووقت التشغيل والمصدر.',
                                  en:'Exported ' + valuedRows.length + ' valued rows and ' + refusedRows.length + ' refused rows as CSV with entity/operator/run-time/source provenance.' });
    download('bulk-valuation-results.csv', '\uFEFF' + head + valued.concat(refused).join('\n'), 'text/csv');  // BOM so Excel reads the Arabic notes/reasons as UTF-8 (R3)
  });
  const exportAudit = () => {
    audit('export-audit', '', { ar:'نُزّل سجل التدقيق (' + (auditTrail.length + 1) + ' حدثًا).',
                                en:'Audit trail exported (' + (auditTrail.length + 1) + ' events).' });
    download('bulk-valuation-audit.json', JSON.stringify(auditTrail, null, 2), 'application/json');
  };
  document.getElementById('govExportAudit').addEventListener('click', exportAudit);
  const _ea2 = document.getElementById('govExportAudit2');  // D224: export also inside the audit panel
  if (_ea2) _ea2.addEventListener('click', exportAudit);
  // A-4: NO clear-audit control. The audit trail is append-only in the UI —
  // a government review trail must not be deletable from the interface.
  // (The old clearAuditBtn button + handler were removed, 12 Dec 2026.)
}
function download(name, content, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function applyStrings(){
  document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.dataset.i18n; if (STR[lang][k] !== undefined) el.textContent = t(k); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { const k = el.dataset.i18nPh; if (STR[lang][k] !== undefined) el.placeholder = t(k); });
}

/* ------------------------------------------------- single valuation (D191)
   Same validation + engine as bulk; used by the practical government
   single-property form in apply.js. */
function valueSingle(raw, entityLabel, entityEn){
  if (!BMODEL || !BDATA) return { ok:false, ref:(raw && raw.referenceid) || '', reason: lang === 'ar' ? 'النموذج والبيانات لم يُحمّلا بعد — انتظر لحظة ثم أعد المحاولة.' : 'Model and data not loaded yet — wait a moment and retry.' };
  const v = validateRow(raw, 0);
  if (!v.ok) return { ok:false, ref:v.ref, reason: biText(v.reason) };
  const res = valueRow(v.row);
  const rel = reliability(v.row.city);
  const askingDev = (v.row.askingPrice !== null && v.row.askingPrice !== undefined) ? ((v.row.askingPrice - res.estimate) / res.estimate * 100) : null;
  syncOperatorFromDOM();
  audit('single-valuation', v.ref, {
    ar: (entityLabel ? entityLabel + ' — ' : '') + 'التقدير ' + fmtN(res.estimate) + ' جنيه لـ' + cityLabel(v.row.city) + ' ' + v.row.areaSqm + ' م².',
    en: ((entityEn || entityLabel) ? (entityEn || entityLabel) + ' — ' : '') + 'Estimate ' + fmtN(res.estimate) + ' EGP for ' + v.row.city + ' ' + v.row.areaSqm + ' m².' });
  return { ok:true, ref:v.ref, input:v.row, ...res, reliability:rel, notes:v.notes, askingDev,
           entity: entityLabel || '', entityEn: entityEn || '', operator: operatorName,
           runAt: new Date().toISOString(), sourceFile: '', source:'single' };
}
function addSingleToQueue(result, entityLabel, entityEn){
  if (!result || !result.ok) return false;
  /* D225: repeated queue clicks never duplicate the same single result. */
  const _fp = JSON.stringify(result.input || {});
  if (valuedRows.some(r => r.source === 'single' && r.ref === result.ref
      && JSON.stringify(r.input || {}) === _fp && r.estimate === result.estimate)) return true;
  const notes = (result.notes || []).slice();
  syncOperatorFromDOM();
  valuedRows.push({ key:'single|' + result.ref + '|' + Date.now(), ref:result.ref, input:result.input,
    estimate:result.estimate, low:result.low, high:result.high, ppsqm:result.ppsqm,
    reliability:result.reliability, notes, status:'pending', flagReason:'', askingDev:result.askingDev,
    source:'single', entity: entityLabel || result.entity || '', entityEn: entityEn || result.entityEn || '',
    operator: operatorName || result.operator || '', runAt: result.runAt || new Date().toISOString(), sourceFile:'' });
  audit('single-added-to-queue', result.ref, {
    ar: (entityLabel ? entityLabel + ' — ' : '') + 'أُضيف التقييم الفردي إلى قائمة المراجعة (التقدير ' + fmtN(result.estimate) + ' جنيه).',
    en: ((entityEn || entityLabel) ? (entityEn || entityLabel) + ' — ' : '') + 'Single valuation added to the review queue (estimate ' + fmtN(result.estimate) + ' EGP).' });
  saveReviews(); renderAll();
  return true;
}
function refreshChrome(){  // D219: kept bulk/audit panels re-labelled on every language switch
  const set = (id, ar, en) => { const e = document.getElementById(id); if (e) e.textContent = lang === 'ar' ? ar : en; };
  set('govBulkTitle','التقييم الجماعي وقائمة المراجعة','Bulk valuation and review queue');
  set('govRefusedTitle','الصفوف المرفوضة','Refused rows');
  set('govAuditTitle','سجل التدقيق','Audit trail');
  set('govBulkChoose','اختر ملف CSV','Choose CSV file');
  set('govBulkRun','قيّم الملف','Value file');
  set('govBulkTemplate','تنزيل قالب CSV (إنجليزي)','Download CSV template (English)');
  set('govBulkTemplateAr','تنزيل قالب CSV (عربي)','Download CSV template (Arabic)');
  set('govBulkExample','تشغيل مثال عملي','Run worked example');
  set('govExportCsv','تنزيل النتائج CSV','Download results CSV');
  set('govExportAudit','تنزيل سجل التدقيق JSON','Download audit JSON');
  set('govExportAudit2','تنزيل سجل التدقيق JSON','Download audit JSON');
  set('govFlagSave','حفظ التعليم','Save flag');
  set('govFlagCancel','إلغاء','Cancel');
  const lab = (forId, ar, en) => { const e = document.querySelector('label[for="' + forId + '"]'); if (e) e.textContent = lang === 'ar' ? ar : en; };
  lab('govOperator','اسم المشغّل (يُسجَّل في سجل التدقيق)','Operator name (recorded in the audit trail)');
  lab('govBulkEntity','الجهة الطالبة (للتقييم الجماعي والتصدير)','Requesting entity (for bulk valuation and export)');
  lab('govBulkUpload','ملف CSV','CSV file');
  lab('govFlagReason','سبب التعليم (إلزامي) — اكتبه ثم اضغط «حفظ التعليم»','Flag reason (required) — type it, then press “Save flag”');
  lab('govAuditFilter','تصفية سجل التدقيق (مشغّل/إجراء/مرجع/نص)','Filter audit trail (operator/action/ref/text)');
  const cols = { ref:t('colRef'), city:t('colCity'), dist:t('colDist'), type:t('colType'), area:t('colArea'),
    est:t('colEst'), low:t('colLow'), high:t('colHigh'), ppsqm:t('colPpsqm'), rel:t('colRel'),
    notes:t('notes'), status:t('colStatus'), act:t('colAct'), reason:t('colReason') };
  document.querySelectorAll('[data-gov-col]').forEach(th => { const k = th.dataset.govCol; if (cols[k]) th.textContent = cols[k]; });
  const be = document.getElementById('govBulkEntity');
  if (be) [...be.options].forEach(o => { o.textContent = lang === 'ar' ? (o.dataset.ar || o.textContent) : (o.dataset.en || o.textContent); });
  const fn = document.getElementById('govBulkFileName');
  const up = document.getElementById('govBulkUpload');
  if (fn && !(up && up.files && up.files[0]) && !/\.csv/i.test(fn.textContent))
    fn.textContent = lang === 'ar' ? 'لم يتم اختيار ملف بعد' : 'No file chosen yet';
  if (lastStatus) setStatus(lastStatus);
  renderAll({ keepFlag:true }); renderAudit();
}
window.DCGovBulk = { valueSingle, addSingleToQueue, refreshChrome, recomputeStored, resolveDistrict, maxBulkRows: MAX_BULK_ROWS,
  setBulkEntity: i => { const be = document.getElementById('govBulkEntity');
    if (be && be.options[i]){ be.value = String(i); try { localStorage.setItem('dc-gov-bulk-entity-v1', String(i)); } catch(e){ storageWarn(); } } },
  ready: () => !!(BMODEL && BDATA) };

/* D259: the account clear-local action removes gov operational keys; mirror
   that in memory so the queue/single/operator do not linger on screen. The
   audit trail is retained for integrity and stays exportable. */
document.addEventListener('dc:clear-local', () => {
  valuedRows = []; refusedRows = []; duplicateRefs = []; operatorName = '';
  runFileName = ''; runAt = ''; lastRunState = 'none'; lastStatus = null; flagTarget = null;
  ['govOperator','govOperatorSingle'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const rn = document.getElementById('govRestoreNote'); if (rn) rn.textContent = '';
  renderAll(); renderAudit();
});

/* ------------------------------------------------------------------ boot */
function boot(){
  bindUI(); loadAudit(); loadOperator(); applyStrings();
  try { const be = document.getElementById('govBulkEntity'); const savedEnt = localStorage.getItem('dc-gov-bulk-entity-v1');
    if (be && savedEnt !== null && be.options[+savedEnt]) be.value = savedEnt; } catch(e){}
  let _restored = false;
  const doRestore = () => {  // D257: restore only once recomputation is possible
    if (_restored) return; _restored = true;
    if (loadResults()){ renderAll(); const rn = document.getElementById('govRestoreNote');
      const singles = valuedRows.filter(r => r.source === 'single').length;
      if (rn) rn.textContent = t('restored') + (runFileName || '—') + (runAt ? ' — ' + cairoStamp(runAt) : '') + '.'
        + (singles ? (lang === 'ar' ? ' منها ' + singles + ' صف فردي محفوظ.' : ' Including ' + singles + ' preserved single row(s).') : '')
        + (lang === 'ar' ? ' أُعيد حساب التقديرات والنطاقات من المدخلات المحفوظة عند الاستعادة.' : ' Estimates and ranges were recomputed from the stored inputs on restore.'); }
  };
  if (typeof DATA !== 'undefined' && DATA && typeof MODEL !== 'undefined' && MODEL){ BDATA = DATA; BMODEL = MODEL; doRestore(); }
  refreshChrome();
  let tries = 0;
  const wait = () => { tries++;
    if (typeof DATA !== 'undefined' && DATA && typeof MODEL !== 'undefined' && MODEL){
      BDATA = DATA; BMODEL = MODEL;
      doRestore();  // D257: recompute-on-restore
      valuedRows.forEach(r => { r.reliability = reliability(r.input.city); });
      if (valuedRows.length) renderAll({ keepFlag:true });
      setStatus({ ar:'تم تحميل النموذج والبيانات. ' + govFillNums(STR.ar.modelNote), en:'Model and data loaded. ' + govFillNums(STR.en.modelNote) });
      window.__GOV_BULK_READY__ = true; return; }
    if (tries < 200) setTimeout(wait, 100); else setStatus(t('loadFail')); };
  wait();
  document.addEventListener('dc:lang', () => { lang = (typeof currentLang !== 'undefined' && currentLang !== 'ar') ? 'en' : 'ar'; applyStrings(); refreshChrome(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

})();
