/* ============================================================================
   Bulk Valuation Prototype — Government Workbench (PREPARATION ONLY)
   ----------------------------------------------------------------------------
   Replicates the demo's valuation math EXACTLY. No retraining, no new
   coefficients, no model change. Sources (read-only, demo folder untouched):
     - predict()        <- app.js line 180 (verbatim logic)
     - catCode()        <- app.js line 178 (verbatim logic)
     - geoProfile()     <- app.js line 179 (verbatim logic)
     - buildFeatures()  <- app.js lines 181-186 (same field mapping; the
                           form reads are replaced by CSV-row reads)
     - range            <- app.js line ~306: q = BMODEL.range_relative_q
                           (0.5128); low = max(est*(1-q), est*0.02);
                           high = est*(1+q)
     - rounding         <- app.js: fmt = Math.round(n).toLocaleString(...)
     - validation       <- app.js valuation submit handler: area 20-2000;
                           installment years 1-30 + down >0-100 when not
                           Cash; beds/baths: non-integers and NEGATIVES
                           refused (prototype rule, stricter than the demo
                           for negatives — see SPEC §4); integers >20
                           clamped to 20 with a note, as in the demo.
   - reviews          <- keyed by row (file name + ref + data-row index) so
                           duplicate referenceIds can never overwrite each
                           other, and a stored decision is restored only
                           when the row's estimate still matches (R1-1:
                           a different file reusing ref+row must never
                           inherit another row's approval/flag);
                           results + operator persist in localStorage and
                           are restored on reload (A-6).
   - audit trail      <- append-only in the UI: there is NO clear-audit
                           control (A-4); every event is recorded, incl.
                           file rejections.
   - export           <- one CSV: valued rows AND refused rows (with
                           reasons), plus asking price + asking deviation
                           (A-7); the audit JSON includes its own
                           export-audit event.
   Model file: model.json (browser-compact-hist-gradient-boosting, 906 rows,
   baseline 16.088976022339725, target log1p(priceEgp), basis: asking
   listings, NOT executed transactions).
   Data file: data.json (city_lat/city_lon, geo profiles, options, aggregates).
   Both files are COPIES in this folder; the demo folder is never touched.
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

const GEO_KEYS = ['dist_transit_km','dist_main_road_km','dist_hospital_km','dist_rail_km','cnt_health_3km','cnt_school_2km','cnt_mall_3km'];
const COVERED_NOTE = 'Covered cities = keys of BDATA.city_lat (12 cities).';

/* ------------------------------------------------------------------ i18n (prototype chrome only; AR primary, EN second) */
const STR = {
  ar: { title:'تقييم جماعي — نموذج أولي لمكتب الجهات الحكومية', sub:'نسخة تحضيرية مستقلة — لا تتصل بالمنصة ولا تنشر شيئًا. تستخدم نفس منطق النموذج المدمج حرفيًا.',
    loadOk:'تم تحميل النموذج والبيانات.', loadFail:'تعذر تحميل model.json أو data.json — افتح الصفحة بعلامة --allow-file-access-from-files أو من خادم محلي.',
    run:'قيّم الملف', loadTest:'تحميل ملف الاختبار', exportCsv:'تنزيل النتائج CSV', exportAudit:'تنزيل سجل التدقيق JSON',
    summary:'الملخص', valued:'صفوف مقيّمة', refused:'صفوف مرفوضة', pending:'بانتظار المراجعة', approved:'معتمدة', flagged:'مُعلَّمة',
    audit:'سجل التدقيق', auditEmpty:'لا أحداث بعد.', colRef:'المرجع', colCity:'المدينة', colDist:'الحي', colType:'النوع', colArea:'المساحة م²',
    colEst:'التقدير (جنيه)', colLow:'الأدنى', colHigh:'الأعلى', colPpsqm:'جنيه/م²', colRel:'الموثوقية', colStatus:'الحالة', colAct:'إجراء', colReason:'سبب الرفض',
    approve:'اعتماد', flag:'تعليم', saveFlag:'حفظ التعليم', cancel:'إلغاء', flagReason:'سبب التعليم', reasonReq:'أدخل سبب التعليم قبل الحفظ.', notes:'ملاحظات', thin:'عينة رقيقة',
    modelNote:'أساس النموذج: أسعار طلب معلنة (906 إعلانات)، ليست صفقات منفذة. MAPE عشوائي 30.39% / حجب كمبوندات 36.75%. النطاق ±51.28%.',
    dupWarn:'تحذير: مراجع مكررة في الملف — تُتتبَّع مراجعة كل صف على حدة: ',
    restored:'استُعيدت نتائج التشغيل السابق — الملف: ',
    operatorLabel:'اسم المشغّل (يُسجَّل في سجل التدقيق)', operatorPh:'مثال: مراجع مصلحة الضرائب العقارية',
    csvLabel:'ملف CSV — الأعمدة: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice (تُقبل الترويسات العربية أيضًا)',
    csvHelp:'المدينة والمساحة إلزاميتان. المدن المغطاة 12 مدينة فقط. المساحة 20–2000 م². الحي والكمبوند اختياريان؛ النوع والتشطيب والغرف والحمامات لها افتراضيات موثقة (Apartment / Fully Finished / 3 / 2). تُقبل أسماء المدن العربية والأرقام العربية المشرقية. الصفوف غير الصالحة تُرفض بسبب معلن ولا يُختلق لها رقم.',
    resultsH:'النتائج', refusedH:'الصفوف المرفوضة', auditNote:'كل حدث يُسجَّل بالمشغّل والوقت والإجراء والمرجع، ويُحفظ في localStorage في هذا النموذج الأولي. لا يُرسَل شيء إلى أي خادم. السجل إلحاقي فقط — لا يوجد زر لمسحه في الواجهة (قرار حوكمة، 12 ديسمبر 2026).',
    limitsH:'حدود معلنة', limit2:'التقييم استرشادي — أداة مساعدة للمختصين ولجان التقييم، وليس بديلًا عن التقييم البشري المعتمد (نص الدليل الرسمي RE-01).',
    limit3:'التغطية: 12 مدينة فقط. الجيزة عينة رقيقة (n=3). خارج التغطية = رفض مسبّب، لا رقم.',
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
    modelNote:'Model basis: advertised asking prices (906 listings), not executed transactions. MAPE random 30.39% / compound holdout 36.75%. Range ±51.28%.',
    dupWarn:'Warning: duplicate referenceIds in this file — each row is reviewed separately: ',
    restored:'Restored the previous run — file: ',
    operatorLabel:'Operator name (recorded in the audit trail)', operatorPh:'Example: Real Estate Taxation Authority reviewer',
    csvLabel:'CSV file — columns: referenceId, city, district, compound, propertyType, finishingStatus, paymentMethod, installmentYears, downPaymentPercent, areaSqm, bedrooms, bathrooms, askingPrice (Arabic headers also accepted)',
    csvHelp:'City and area are required. Only 12 covered cities. Area 20–2000 m². District and compound are optional; type, finishing, bedrooms and bathrooms have documented defaults (Apartment / Fully Finished / 3 / 2). Arabic city names and Arabic-Indic digits are accepted. Invalid rows are refused with a stated reason; no number is invented.',
    resultsH:'Results', refusedH:'Refused rows', auditNote:'Every event is recorded with operator, time, action and reference, and stored in localStorage in this prototype. Nothing is sent to any server. The trail is append-only — there is no clear control in the UI (governance decision, 12 Dec 2026).',
    limitsH:'Stated limits', limit2:'Valuation is indicative — a support tool for specialists and valuation committees, not a replacement for an approved human valuation (RE-01 official guide).',
    limit3:'Coverage: 12 cities only. Giza is a thin sample (n=3). Outside coverage = refusal with a stated reason, no number.',
    limit4:'Rent is not included in this prototype — the compact model estimates sale price only.',
    limit5:'Results, the review queue and the operator name are stored locally and restored after reload; reviews are tracked per row even when references repeat.',
    limit6:'No accounts, no sending and no server-side storage in this prototype.', flagReasonLabel:'Reason (required)', flagReasonPh:'Example: asking price far above the range — needs committee review' }
};
let lang = 'ar';
const t = k => (STR[lang] && STR[lang][k]) || STR.ar[k] || k;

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
function valueRow(r){
  const est = predict(buildFeatures(r));
  const q = BMODEL.range_relative_q;                       // 0.5128, from model.json
  const low = Math.max(est * (1 - q), est * 0.02);
  const high = est * (1 + q);
  return { estimate: Math.round(est), low: Math.round(low), high: Math.round(high),
           ppsqm: Math.round(est / r.areaSqm) };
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
function numVal(v){
  let x = String(v ?? '').trim()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/٫/g, '.').replace(/٬/g, '');
  if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/,/g, '');
  if (/^[+-]?\d{1,3}([ \u00a0]\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/[ \u00a0]/g, '');
  return Number(x);
}
const canonOf = (list, v) => list.find(x => x.toLowerCase() === String(v).toLowerCase()) || null;  // R4: case-insensitive canonical values
const AR_VALUES = {  // R4: Arabic value aliases -> canonical model values
  propertyType:{'شقة':'Apartment','فيلا':'Villa','شاليه':'Chalet','دوبلكس':'Duplex','تاون هاوس':'Townhouse','توين هاوس':'Twin House','بنتهاوس':'Penthouse','استوديو':'Studio','شقة فندقية':'Hotel Apartment'},
  finishingStatus:{'تشطيب كامل':'Fully Finished','سوبر لوكس':'Super Lux','نصف تشطيب':'Semi-Finished','بدون تشطيب':'Core & Shell','على الطوب':'Core & Shell'},
  paymentMethod:{'كاش':'Cash','تقسيط':'Installment'}
};
function canonCity(v){
  if (v in BDATA.city_lat) return v;
  const ci = canonOf(Object.keys(BDATA.city_lat), v); if (ci) return ci;
  const extra = {'العاصمة الإدارية الجديدة':'New Capital','مدينة المستقبل':'Mostakbal City','السادس من أكتوبر':'6th of October','٦ أكتوبر':'6th of October'};
  if (extra[v]) return extra[v];
  for (const [en, ar] of Object.entries(BDATA.city_ar || {})) if (ar === v) return en;
  return null;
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
const bi = (ar, en) => ({ ar, en });  // R3: row notes/reasons stored bilingually so the AR/EN toggle re-renders them
const biText = v => (v && typeof v === 'object') ? (v[lang] || v.ar || '') : String(v ?? '');
function validateRow(raw, idx){
  const ref = raw.referenceid || ('ROW-' + (idx + 1));
  const notes = [];
  const refuse = (reason, suffix) => ({ ok:false, ref, input:raw,
    reason: (reason && typeof reason === 'object') ? bi(reason.ar + (suffix || ''), reason.en + (suffix || '')) : reason });
  // city — required, must be one of the 12 covered cities (BDATA.city_lat keys)
  if (!raw.city) return refuse(bi('المدينة مفقودة.', 'City missing.'));
  const city = canonCity(raw.city.trim());
  if (!city) return refuse(bi('مدينة غير مغطاة بالنموذج: ', 'City not covered by the model: '), raw.city + ' — ' + COVERED_NOTE);
  // district — empty = unspecified (demo default 'غير محدد'); given value must exist for that city
  let district = (raw.district || '').trim();
  if (district === 'غير محدد') district = '';  // A-2: the demo's own default district — same as empty
  if (!district) notes.push(bi('الحي فارغ/غير محدد — استُخدم الافتراضي: غير محدد.', 'District empty/unspecified — default used: unspecified.'));
  if (district && BDATA.options[city]){
    const dc = canonOf(BDATA.options[city].districts, district);
    if (dc) district = dc;
    else {  // R4: Arabic district name -> canonical English, only if that district is in this city's list
      for (const list of Object.values(BDATA.districts_by_city || {})){
        const hit = (list || []).find(d => d.ar === district && BDATA.options[city].districts.includes(d.en));
        if (hit){ district = hit.en; break; }
      }
    }
  }
  if (district && !(BDATA.options[city] && BDATA.options[city].districts.includes(district)))
    return refuse(bi('حي غير معروف في هذه المدينة: ', 'Unknown district for this city: '), district);
  // compound — empty/غير محدد = unspecified (R2); any compound outside
  // BDATA.top_compounds is valued as 'أخرى' by catCode — including compounds
  // that ARE in the city list (230 of 260) — so the note must fire for every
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
  if (!ptype || ptype === 'غير محدد'){ ptype = 'Apartment'; notes.push(bi('النوع فارغ/غير محدد — استُخدم الافتراضي: Apartment.', 'Type empty/unspecified — default used: Apartment.')); }
  else { ptype = AR_VALUES.propertyType[ptype] || canonOf(Object.keys(BMODEL.cat_maps.propertyType), ptype) || ptype;
    if (!(ptype in BMODEL.cat_maps.propertyType)) return refuse(bi('نوع عقار غير معروف: ', 'Unknown property type: '), ptype); }
  // finishing — empty/غير محدد = Fully Finished default; unknown = refuse
  let fin = (raw.finishingstatus || '').trim();
  if (!fin || fin === 'غير محدد'){ fin = 'Fully Finished'; notes.push(bi('التشطيب فارغ/غير محدد — استُخدم الافتراضي: Fully Finished.', 'Finishing empty/unspecified — default used: Fully Finished.')); }
  else { fin = AR_VALUES.finishingStatus[fin] || canonOf(Object.keys(BMODEL.cat_maps.finishingStatus), fin) || fin;
    if (!(fin in BMODEL.cat_maps.finishingStatus)) return refuse(bi('تشطيب غير معروف: ', 'Unknown finishing status: '), fin); }
  // payment — empty/غير محدد = Cash; unknown = refuse; installment rules mirror the demo
  let pay = (raw.paymentmethod || '').trim();
  if (!pay || pay === 'غير محدد'){ pay = 'Cash'; notes.push(bi('طريقة الدفع فارغة/غير محددة — استُخدم الافتراضي: Cash.', 'Payment method empty/unspecified — default used: Cash.')); }
  else { pay = AR_VALUES.paymentMethod[pay] || canonOf(Object.keys(BMODEL.cat_maps.paymentMethod), pay) || pay;
    if (!(pay in BMODEL.cat_maps.paymentMethod)) return refuse(bi('طريقة دفع غير معروفة: ', 'Unknown payment method: '), pay); }
  const years = raw.installmentyears === '' ? 0 : numVal(raw.installmentyears);
  const down = raw.downpaymentpercent === '' ? 0 : numVal(raw.downpaymentpercent);
  if (pay !== 'Cash'){
    if (!(years >= 1 && years <= 30)) return refuse(bi('سنوات التقسيط غير صالحة مع الدفع بالتقسيط (يجب 1–30): ', 'Installment years invalid with installment payment (must be 1–30): '), raw.installmentyears);
    if (!(down > 0 && down <= 100)) return refuse(bi('نسبة المقدم غير صالحة مع الدفع بالتقسيط (يجب >0–100): ', 'Down-payment % invalid with installment payment (must be >0–100): '), raw.downpaymentpercent);
  } else if ((raw.installmentyears !== '' && years !== 0) || (raw.downpaymentpercent !== '' && down !== 0)){
    notes.push(bi('سنوات/مقدم التقسيط تُجاهلت لأن الدفع كاش (كما في المنصة).', 'Installment years/down ignored because payment is Cash (as in the demo).'));
  }
  // area — required, numeric, 20–2000 (demo rule, NOT clamped)
  const area = numVal(raw.areasqm);
  if (raw.areasqm === '' || raw.areasqm === undefined || !isFinite(area)) return refuse(bi('المساحة مفقودة أو غير رقمية: ', 'Area missing or not numeric: '), String(raw.areasqm));
  if (!(area >= 20 && area <= 2000)) return refuse(bi('مساحة خارج النطاق المسموح 20–2000 م²: ', 'Area outside the allowed 20–2000 m² range: '), raw.areasqm);
  // beds / baths — empty = defaults 3 / 2 (data.json num_defaults); integers 0–20, clamped like the demo
  const bb = (v, def, nameAr, nameEn) => {
    if (v === '' || v === undefined) { notes.push(bi(nameAr + ' فارغ — استُخدم الافتراضي: ' + def + '.', nameEn + ' empty — default used: ' + def + '.')); return def; }
    const n = numVal(v);
    if (!isFinite(n) || !Number.isInteger(n)) return { err: bi(nameAr + ' يجب أن يكون عددًا صحيحًا: ' + v, nameEn + ' must be an integer: ' + v) };
    if (n < 0) return { err: bi(nameAr + ' لا يمكن أن يكون سالبًا: ' + v, nameEn + ' cannot be negative: ' + v) };
    if (n > 20){ notes.push(bi(nameAr + ' قُيّد إلى 20 (كما في المنصة): ' + v + ' → 20.', nameEn + ' clamped to 20 (as in the demo): ' + v + ' → 20.')); return 20; }
    return n;
  };
  const beds = bb(raw.bedrooms, 3, 'الغرف', 'Bedrooms');
  if (beds && beds.err) return refuse(beds.err);
  const baths = bb(raw.bathrooms, 2, 'الحمامات', 'Bathrooms');
  if (baths && baths.err) return refuse(baths.err);
  // asking price — optional; if present must be a finite number >= 0
  let asking = null;
  if (raw.askingprice !== '' && raw.askingprice !== undefined){
    asking = numVal(raw.askingprice);
    if (!isFinite(asking) || asking < 0) return refuse(bi('السعر المطلوب غير صالح: ', 'Asking price invalid: '), raw.askingprice);
  }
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
  if (!rel) return '';
  return rel.thin ? t('thin') + ' (n=' + rel.n + ')'
                  : (lang === 'ar' ? 'عينة كافية (n=' : 'Adequate sample (n=') + rel.n + ')';
}

/* ------------------------------------------------------------------ audit trail */
let storageWarned = false;
function storageWarn(){  // R4: never lose persistence silently (quota / corrupted store)
  if (storageWarned) return; storageWarned = true;
  const rn = document.getElementById('govRestoreNote');
  if (rn) rn.textContent = lang === 'ar' ? 'تحذير: تعذر حفظ النتائج/السجل محليًا (مساحة التخزين ممتلئة أو تالفة) — صدّر النتائج وسجل التدقيق قبل إغلاق الصفحة.' : 'Warning: results/audit could not be saved locally (storage full or corrupted) — export results and audit trail before closing the page.';
}
function audit(action, ref, detail){
  const ev = { ts: new Date().toISOString(), operator: operatorName || 'operator', action, ref: ref || '', detail: detail || '' };
  auditTrail.push(ev);
  try { localStorage.setItem('dc-gov-bulk-audit-v1', JSON.stringify(auditTrail)); } catch(e){ storageWarn(); }
  renderAudit();
}
function loadAudit(){  // R4: a corrupted/non-array store must never crash boot
  try { const v = JSON.parse(localStorage.getItem('dc-gov-bulk-audit-v1') || '[]');
    auditTrail = Array.isArray(v) ? v.filter(e => e && typeof e === 'object') : []; }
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
      if (sv && (sv.fp === undefined || sv.fp === rowFingerprint(r)) && (sv.estimate === undefined || sv.estimate === r.estimate)){ r.status = sv.status; r.flagReason = sv.flagReason || ''; } });
  } catch(e){}
}
/* A-6: persist the run itself (results + operator) so the queue survives reload. */
function saveResults(){
  try { localStorage.setItem('dc-gov-bulk-results-v1', JSON.stringify({ fileName: runFileName, runAt, valuedRows, refusedRows, duplicateRefs })); }
  catch(e){ storageWarn(); }
}
function loadResults(){
  try {
    const saved = JSON.parse(localStorage.getItem('dc-gov-bulk-results-v1') || 'null');
    if (!saved || !Array.isArray(saved.valuedRows)) return false;
    // R4: validate restored shape — a corrupted store is discarded, never crashes boot/model load
    const okRow = r => r && typeof r === 'object' && r.input && typeof r.input === 'object' && typeof r.input.city === 'string'
      && isFinite(r.estimate) && isFinite(r.low) && isFinite(r.high) && isFinite(r.ppsqm)
      && (r.askingDev === null || r.askingDev === undefined || isFinite(r.askingDev))
      && Array.isArray(r.notes) && ['pending','approved','flagged'].includes(r.status);
    if (!saved.valuedRows.every(okRow)) return false;
    const okRefused = r => r && typeof r === 'object' && r.input && typeof r.input === 'object' && r.reason !== undefined;
    if (saved.refusedRows !== undefined && (!Array.isArray(saved.refusedRows) || !saved.refusedRows.every(okRefused))) return false;
    if (saved.duplicateRefs !== undefined && (!Array.isArray(saved.duplicateRefs) || !saved.duplicateRefs.every(x => typeof x === 'string'))) return false;
    runFileName = saved.fileName || ''; runAt = saved.runAt || ''; duplicateRefs = saved.duplicateRefs || [];
    valuedRows = saved.valuedRows; refusedRows = saved.refusedRows || [];
    loadReviews();
    return true;
  } catch(e){ return false; }
}
function saveOperator(){
  try { localStorage.setItem('dc-gov-bulk-operator-v1', operatorName); } catch(e){}
}
function loadOperator(){
  try { operatorName = localStorage.getItem('dc-gov-bulk-operator-v1') || ''; } catch(e){ operatorName = ''; }
  const el = document.getElementById('govOperator'); if (el) el.value = operatorName;
}

/* ------------------------------------------------------------------ run */
function runCSV(text, fileName){
  if (!BMODEL || !BDATA){ setStatus(t('loadFail')); return; }  // R2: never crash / clear results before model load
  valuedRows = []; refusedRows = []; duplicateRefs = [];
  runFileName = fileName || ''; runAt = new Date().toISOString();
  const rn = document.getElementById('govRestoreNote'); if (rn) rn.textContent = '';
  const parsed = parseCSV(text);
  if (parseCSV.error){
    renderAll();
    setStatus(lang === 'ar' ? 'ملف CSV غير سليم: علامة اقتباس غير مغلقة — رُفض الملف كله حتى لا تضيع صفوف بصمت.' : 'Malformed CSV: unterminated quoted field — whole file refused so no rows are silently lost.');
    audit('file-rejected', fileName || '', 'Malformed CSV: unterminated quoted field.');
    saveResults();
    return;
  }
  if (!parsed.length){
    renderAll();  // A-1: never leave a stale table on screen after a failed run
    setStatus(lang === 'ar' ? 'الملف فارغ أو بلا صفوف صالحة.' : 'File is empty or has no valid rows.');
    audit('file-rejected', fileName || '', 'Empty file (0 rows).');
    saveResults();
    return;
  }
  const idx = headerIndex(parsed[0]);
  if (idx.city === undefined || idx.areasqm === undefined){
    renderAll();  // A-1: same — clear the old results on a header error
    setStatus(lang === 'ar' ? 'خطأ في الترويسة: العمودان city و areaSqm إلزاميان.' : 'Header error: city and areaSqm columns are required.');
    audit('file-rejected', fileName || '', 'Missing required columns city / areaSqm');
    saveResults();
    return;
  }
  const dataRows = parsed.slice(1);
  if (!dataRows.length){
    renderAll();
    setStatus(lang === 'ar' ? 'الملف يحتوي على الترويسة فقط — لا صفوف بيانات للتقييم.' : 'File contains only the header row — no data rows to value.');
    audit('file-rejected', fileName || '', 'Header-only file (0 data rows).');
    saveResults();
    return;
  }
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
    if (!v.ok){ refusedRows.push(v); return; }
    const res = valueRow(v.row);
    const rel = reliability(v.row.city);
    valuedRows.push({ key: runFileName + '|' + v.ref + '#' + i, ref: v.ref, input: v.row, ...res, reliability: rel, notes: v.notes,
      status: 'pending', flagReason: '',
      askingDev: v.row.askingPrice !== null && v.row.askingPrice !== undefined ? ((v.row.askingPrice - res.estimate) / res.estimate * 100) : null });
  });
  loadReviews();
  audit('run', fileName || '', 'Valued ' + valuedRows.length + ' rows; refused ' + refusedRows.length + ' rows.' + (duplicateRefs.length ? ' Duplicate refs: ' + duplicateRefs.join(', ') : ''));
  renderAll({ complete:true });
  saveResults();
}
function setStatus(msg){ const el = document.getElementById('govBulkStatus'); if (el) el.textContent = msg; }

/* ------------------------------------------------------------------ rendering */
const fmtN = n => Math.round(Number(n || 0)).toLocaleString('en-US');
function esc(s){ return String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function renderAll(opts){
  const s = document.getElementById('govBulkSummary');
  const counts = { pending:0, approved:0, flagged:0 };
  valuedRows.forEach(r => counts[r.status] = (counts[r.status] || 0) + 1);
  s.innerHTML = `<b>${t('summary')}:</b> ${t('valued')} <b>${valuedRows.length}</b> · ${t('refused')} <b>${refusedRows.length}</b> · ` +
    `${t('pending')} <b>${counts.pending}</b> · ${t('approved')} <b>${counts.approved}</b> · ${t('flagged')} <b>${counts.flagged}</b>` +
    (duplicateRefs.length ? `<br><span class="warn">${esc(t('dupWarn'))}${duplicateRefs.map(esc).join(', ')}</span>` : '');
  const tb = document.getElementById('govBulkResults');
  tb.innerHTML = valuedRows.map((r, i) => `<tr>
    <td>${esc(r.ref)}</td><td>${esc(r.input.city)}</td><td>${esc(r.input.district || '—')}</td>
    <td>${esc(r.input.propertyType)}</td><td>${esc(r.input.areaSqm)}</td>
    <td><b>${fmtN(r.estimate)}</b></td><td>${fmtN(r.low)}</td><td>${fmtN(r.high)}</td><td>${fmtN(r.ppsqm)}</td>
    <td>${esc(reliabilityLabel(r.reliability))}${r.askingDev !== null ? `<br><span class="muted">asking ${r.askingDev >= 0 ? '+' : ''}${r.askingDev.toFixed(1)}%</span>` : ''}</td>
    <td>${r.notes.length ? esc(r.notes.map(biText).join(' ')) : '—'}</td>
    <td data-status="${r.status}">${r.status === 'pending' ? t('pending') : r.status === 'approved' ? t('approved') : t('flagged') + (r.flagReason ? ': ' + esc(r.flagReason) : '')}</td>
    <td><button data-act="approve" data-i="${i}" aria-label="${esc(t('approve') + ' — ' + r.ref)}">${t('approve')}</button>
        <button data-act="flag" data-i="${i}" aria-label="${esc(t('flag') + ' — ' + r.ref)}">${t('flag')}</button></td></tr>`).join('');
  const rb = document.getElementById('govBulkRefused');
  rb.innerHTML = refusedRows.map(r => `<tr><td>${esc(r.ref)}</td><td>${esc(r.input.city || '—')}</td><td>${esc(r.input.areasqm || '—')}</td><td>${esc(biText(r.reason))}</td></tr>`).join('') ||
    `<tr><td colspan="4">${lang === 'ar' ? 'لا صفوف مرفوضة.' : 'No refused rows.'}</td></tr>`;
  if (!(opts && opts.keepFlag)){
    document.getElementById('govFlagBox').style.display = 'none';
    flagTarget = null;  // R2: a re-render/re-run must not leave a stale flag target from a previous file
  }
  // R4: only a successful run may claim completion — a language toggle or a
  // review click must never overwrite a failure status with "complete".
  if (opts && opts.complete) setStatus(lang === 'ar' ? 'اكتمل التقييم.' : 'Valuation complete.');
}
function renderAudit(){
  const el = document.getElementById('govAuditList');
  if (!el) return;
  el.innerHTML = auditTrail.length ? auditTrail.slice().reverse().map(e =>
    `<li><code>${esc(e.ts)}</code> — <b>${esc(e.operator)}</b> — ${esc(e.action)}${e.ref ? ' — ' + esc(e.ref) : ''}${e.detail ? ' — ' + esc(e.detail) : ''}</li>`).join('')
    : `<li>${t('auditEmpty')}</li>`;
}
let flagTarget = null;
function bindUI(){
  document.getElementById('govBulkRun').addEventListener('click', () => {
    const f = document.getElementById('govBulkUpload').files[0];
    if (!f){ setStatus(lang === 'ar' ? 'اختر ملف CSV أولًا.' : 'Choose a CSV file first.'); return; }
    const rd = new FileReader();
    rd.onload = () => runCSV(String(rd.result || ''), f.name);
    rd.onerror = () => { valuedRows = []; refusedRows = []; duplicateRefs = []; runFileName = f.name || ''; renderAll(); saveResults();
      setStatus(lang === 'ar' ? 'تعذر قراءة الملف المختار — مُسحت النتائج السابقة حتى لا تُعرض كأنها حالية.' : 'Could not read the selected file — previous results cleared so they are not shown as current.');
      audit('file-rejected', f.name || '', 'FileReader error: ' + (rd.error ? rd.error.message : 'unknown')); };
    rd.readAsText(f, 'UTF-8');
  });
  document.getElementById('govOperator').addEventListener('input', e => { operatorName = e.target.value.trim(); saveOperator(); });
  const _up = document.getElementById('govBulkUpload');
  if (_up) _up.addEventListener('change', () => {
    const fn = document.getElementById('govBulkFileName');
    const f = _up.files && _up.files[0];
    if (fn) fn.textContent = f ? f.name : (lang === 'ar' ? 'لم يتم اختيار ملف بعد' : 'No file chosen yet');
    if (f) setStatus((lang === 'ar' ? 'تم اختيار الملف: ' : 'File chosen: ') + f.name + (lang === 'ar' ? ' — اضغط «قيّم الملف» لتشغيل التقييم.' : ' — press “Value file” to run the valuation.'));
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
    setStatus(lang === 'ar' ? 'مثال عملي (بيانات تجريبية للتوضيح فقط): اكتمل التقييم — راجع النتائج وقائمة المراجعة والصفوف المرفوضة وسجل التدقيق.' : 'Worked example (illustrative sample data only): valuation complete — see results, review queue, refused rows and audit trail.');
  });
  document.getElementById('govBulkResults').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const r = valuedRows[+b.dataset.i]; if (!r) return;
    if (b.dataset.act === 'approve'){
      r.status = 'approved'; r.flagReason = '';
      audit('approve', r.ref, 'Row ' + r.key + ' — estimate ' + fmtN(r.estimate) + ' EGP approved.');
      saveReviews(); renderAll();
      const nb = document.querySelector('#govBulkResults button[data-act="approve"][data-i="' + b.dataset.i + '"]'); if (nb) nb.focus();
    } else {
      flagTarget = r;
      const box = document.getElementById('govFlagBox');
      box.style.display = 'block';
      document.getElementById('govFlagRef').textContent = r.ref;
      document.getElementById('govFlagReason').value = '';
      document.getElementById('govFlagReason').focus();
    }
  });
  document.getElementById('govFlagSave').addEventListener('click', () => {
    const reason = document.getElementById('govFlagReason').value.trim();
    if (!flagTarget || !valuedRows.includes(flagTarget)){ flagTarget = null; document.getElementById('govFlagBox').style.display = 'none'; return; }  // R2 stale-target guard
    if (!reason){ alert(t('reasonReq')); return; }
    flagTarget.status = 'flagged'; flagTarget.flagReason = reason;
    audit('flag', flagTarget.ref, 'Row ' + flagTarget.key + ' — ' + reason);
    const _fi = valuedRows.indexOf(flagTarget);
    flagTarget = null; saveReviews(); renderAll();
    const _fb = document.querySelector('#govBulkResults button[data-act="flag"][data-i="' + _fi + '"]'); if (_fb) _fb.focus();
  });
  document.getElementById('govFlagCancel').addEventListener('click', () => { const _fi = flagTarget ? valuedRows.indexOf(flagTarget) : -1; flagTarget = null; document.getElementById('govFlagBox').style.display = 'none'; const _fb = document.querySelector('#govBulkResults button[data-act="flag"][data-i="' + _fi + '"]'); if (_fb) _fb.focus(); });
  document.getElementById('govExportCsv').addEventListener('click', () => {
    if (!valuedRows.length && !refusedRows.length){ setStatus(lang === 'ar' ? 'لا نتائج للتنزيل.' : 'No results to download.'); return; }
    // A-7: one exportable record — valued rows AND refused rows (with reasons),
    // plus asking price + asking deviation for valued rows. rowKind tells them apart.
    const head = 'referenceId,rowKind,city,district,compound,propertyType,finishingStatus,paymentMethod,installmentYears,downPaymentPercent,areaSqm,bedrooms,bathrooms,askingPriceEGP,askingDeviationPct,estimateEGP,lowEGP,highEGP,ppsqmEGP,reliability,status,flagReason,notes,refusalReason\n';
    const q = v => { let s = String(v ?? '');
      const stripped = s.replace(/^[\s\u00a0]+/, '');
      if (/^[=+\-@|%\t\r]/.test(stripped)) s = "'" + stripped;  // R3+R4: neutralize formula injection incl. |, % and whitespace-prefixed triggers
      return '"' + s.replace(/"/g, '""') + '"'; };
    const valued = valuedRows.map(r => [r.ref, 'valued', r.input.city, r.input.district, r.input.compound, r.input.propertyType, r.input.finishingStatus, r.input.paymentMethod, r.input.installmentYears, r.input.downPaymentPercent, r.input.areaSqm, r.input.bedrooms, r.input.bathrooms, r.input.askingPrice ?? '', r.askingDev !== null ? r.askingDev.toFixed(1) : '', r.estimate, r.low, r.high, r.ppsqm, reliabilityLabel(r.reliability), r.status, r.flagReason, r.notes.map(biText).join(' '), ''].map(q).join(','));
    const refused = refusedRows.map(r => [r.ref, 'refused', r.input.city || '', r.input.district || '', r.input.compound || '', r.input.propertytype || '', r.input.finishingstatus || '', r.input.paymentmethod || '', r.input.installmentyears || '', r.input.downpaymentpercent || '', r.input.areasqm || '', r.input.bedrooms || '', r.input.bathrooms || '', r.input.askingprice || '', '', '', '', '', '', '', '', '', '', biText(r.reason)].map(q).join(','));  // R4: refused rows export their full original input, not blanks
    audit('export-results', '', 'Exported ' + valuedRows.length + ' valued rows and ' + refusedRows.length + ' refused rows as CSV.');
    download('bulk-valuation-results.csv', '\uFEFF' + head + valued.concat(refused).join('\n'), 'text/csv');  // BOM so Excel reads the Arabic notes/reasons as UTF-8 (R3)
  });
  document.getElementById('govExportAudit').addEventListener('click', () => {
    // Audit the export BEFORE generating the file, so the exported JSON
    // includes its own export-audit event (previously it was appended after).
    audit('export-audit', '', 'Audit trail exported (' + (auditTrail.length + 1) + ' events).');
    download('bulk-valuation-audit.json', JSON.stringify(auditTrail, null, 2), 'application/json');
  });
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
function valueSingle(raw, entityLabel){
  if (!BMODEL || !BDATA) return { ok:false, ref:(raw && raw.referenceid) || '', reason: lang === 'ar' ? 'النموذج والبيانات لم يُحمّلا بعد — انتظر لحظة ثم أعد المحاولة.' : 'Model and data not loaded yet — wait a moment and retry.' };
  const v = validateRow(raw, 0);
  if (!v.ok) return { ok:false, ref:v.ref, reason: biText(v.reason) };
  const res = valueRow(v.row);
  const rel = reliability(v.row.city);
  const askingDev = (v.row.askingPrice !== null && v.row.askingPrice !== undefined) ? ((v.row.askingPrice - res.estimate) / res.estimate * 100) : null;
  audit('single-valuation', v.ref, (entityLabel ? entityLabel + ' — ' : '') + 'Estimate ' + fmtN(res.estimate) + ' EGP for ' + v.row.city + ' ' + v.row.areaSqm + ' m².');
  return { ok:true, ref:v.ref, input:v.row, ...res, reliability:rel, notes:v.notes, askingDev };
}
function addSingleToQueue(result, entityLabel){
  if (!result || !result.ok) return false;
  const notes = (result.notes || []).slice();
  if (entityLabel) notes.push(bi('جهة الطلب: ' + entityLabel, 'Requesting entity: ' + entityLabel));
  valuedRows.push({ key:'single|' + result.ref + '|' + Date.now(), ref:result.ref, input:result.input,
    estimate:result.estimate, low:result.low, high:result.high, ppsqm:result.ppsqm,
    reliability:result.reliability, notes, status:'pending', flagReason:'', askingDev:result.askingDev });
  audit('single-added-to-queue', result.ref, (entityLabel ? entityLabel + ' — ' : '') + 'Single valuation added to the review queue (estimate ' + fmtN(result.estimate) + ' EGP).');
  saveReviews(); renderAll();
  return true;
}
window.DCGovBulk = { valueSingle, addSingleToQueue, ready: () => !!(BMODEL && BDATA) };

/* ------------------------------------------------------------------ boot */
function boot(){
  bindUI(); loadAudit(); loadOperator(); applyStrings();
  if (loadResults()){ renderAll(); const rn = document.getElementById('govRestoreNote');
    if (rn) rn.textContent = t('restored') + (runFileName || '—') + (runAt ? ' — ' + runAt : '') + '.'; }
  renderAudit();
  let tries = 0;
  const wait = () => { tries++;
    if (typeof DATA !== 'undefined' && DATA && typeof MODEL !== 'undefined' && MODEL){
      BDATA = DATA; BMODEL = MODEL;
      setStatus(t('loadOk') + ' — ' + t('modelNote'));
      window.__GOV_BULK_READY__ = true; return; }
    if (tries < 200) setTimeout(wait, 100); else setStatus(t('loadFail')); };
  wait();
  document.addEventListener('dc:lang', () => { lang = (typeof currentLang !== 'undefined' && currentLang === 'en') ? 'en' : (typeof currentLang !== 'undefined' && currentLang !== 'ar' ? 'en' : 'ar'); applyStrings(); renderAll({ keepFlag:true }); renderAudit(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

})();
