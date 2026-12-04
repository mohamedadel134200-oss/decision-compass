/* Decision Compass distinctive bundle — local implementation layer.
   Honesty rules: asking-price basis labelled; no income/affordability judgement;
   no forecast; unconfirmed transport never capitalised; rent never derived from
   sale prices; explicit no-data states. */
(function(){
'use strict';
let BD=null,FULL=null;
const B=()=> BD || ((typeof DATA!=='undefined' && DATA && DATA.bundle) ? DATA.bundle : null);
const rentZones=()=> ((typeof DATA!=='undefined' && DATA && DATA.rent_zones) || (FULL && FULL.rent_zones) || []);
let loadTries=0;
function loadBundle(){if(B()){onBundleReady();return}
 loadTries++;
 fetch('data.json',{cache:'reload'}).then(r=>r.json()).then(d=>{FULL=d;if(d&&d.bundle){BD=d.bundle;onBundleReady()}else if(loadTries<8)setTimeout(loadBundle,600);else renderRent()}).catch(()=>{if(loadTries<8)setTimeout(loadBundle,600);else renderRent()});}
const el=id=>document.getElementById(id);
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:null};
const fmtB=n=>Math.round(Number(n||0)).toLocaleString((typeof LOCALES!=='undefined'&&LOCALES[document.documentElement.lang])||'ar-EG');
const stName=s=>document.documentElement.lang==='ar'?s.name_ar:(s.name_en||s.name_ar);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function hav(a,b,c,d){const R=6371,r=x=>x*Math.PI/180;const h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function nearest(lat,lon,arr){let best=null;for(const s of arr){const km=hav(lat,lon,s.lat,s.lon);if(!best||km<best.km)best={s,km}}return best}
function segDistKm(p,a,b){const kx=111.32*Math.cos(p[0]*Math.PI/180),ky=110.57;const px=p[1]*kx,py=p[0]*ky,ax=a[1]*kx,ay=a[0]*ky,bx=b[1]*kx,by=b[0]*ky;const dx=bx-ax,dy=by-ay;const t=dx||dy?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))):0;const cx=ax+t*dx,cy=ay+t*dy;return Math.hypot(px-cx,py-cy)}
function nileKm(lat,lon){const b=B();if(!b)return null;let best=1e9;for(const L of b.nile_lines){const p=L.pts;for(let i=0;i<p.length-1;i++){const d=segDistKm([lat,lon],p[i],p[i+1]);if(d<best)best=d}}return best}
const CAT_AR={school:'مدرسة',university:'جامعة',hospital:'مستشفى',clinic:'عيادة',pharmacy:'صيدلية'};
function pinInfo(){const lat=num(el('pinLat')?.value),lon=num(el('pinLon')?.value);if(lat===null||lon===null)return null;const b=B();if(!b)return null;
 const mono=nearest(lat,lon,b.transport34.filter(s=>s.system.includes('Monorail')));
 const lrt=nearest(lat,lon,b.transport34.filter(s=>s.system==='LRT'));
 const nk=nileKm(lat,lon);
 const pois={};for(const cat of Object.keys(CAT_AR)){const n=nearest(lat,lon,b.poi_points.filter(p=>p.cat===cat));pois[cat]=(n&&n.km<=3)?n:null}
 return {lat,lon,mono,lrt,nile:nk,pois};}
function renderPin(){const out=el('bundlePinResult');if(!out)return;const p=pinInfo();if(!p){out.textContent='المونوريل والقطار الخفيف والنيل والخدمات: أدخل إحداثيات موقع العقار.';return}
 const poiTxt=Object.entries(p.pois).map(([c,n])=>n?`${CAT_AR[c]}: ${esc(n.s.name)} على بعد ${(n.km).toFixed(1)} كم`:`${CAT_AR[c]}: لا بيانات OSM ضمن 3 كم`).join('؛ ');
 out.innerHTML=`أقرب مونوريل شرق النيل: <b>${esc(stName(p.mono.s))}</b> على بعد ${p.mono.km.toFixed(1)} كم. أقرب قطار كهربائي خفيف: <b>${esc(stName(p.lrt.s))}</b> على بعد ${p.lrt.km.toFixed(1)} كم. مسافة النيل: ${p.nile.toFixed(1)} كم. الخدمات من OSM: ${poiTxt}. <span class="muted">غياب OSM لا يعني غياب الخدمة فعليًا. © OpenStreetMap contributors (ODbL).</span>`;}
function bandOf(est){return est<3000000?'low':est<8000000?'mid':'high'}
const BAND_AR={low:'الشريحة المنخفضة',mid:'الشريحة المتوسطة',high:'الشريحة العالية'};
function segErr(type,est){const b=B();if(!b)return null;const t=b.segment_errors.find(x=>x.split==='random'&&x.kind==='type'&&x.segment===type);const h=b.segment_errors.find(x=>x.split==='holdout'&&x.kind==='type'&&x.segment===type);const band=bandOf(est);const bb=b.segment_errors.find(x=>x.split==='random'&&x.kind==='band'&&x.segment===band);return {t,h,bb,band}}
function renderConfidence(){const out=el('bundleConfidence');if(!out)return;const v=(typeof state!=='undefined')?state.valuation:null;if(!v){out.textContent='مؤشر الثقة سيظهر بعد حساب التقييم.';return}
 const rows=(state.comparablesRows||[]);const nComp=rows.reduce((a,r)=>a+(+r.n_listings||0),0);
 const type=el('ptype')?.value||'Apartment';const e=segErr(type,v.estimate);
 const width=((v.high-v.low)/v.estimate*100).toFixed(0);
 const thin=nComp<20;
 out.innerHTML=`<b>مؤشر الثقة:</b> مماثلات معروضة ${rows.length} مجموعة (${nComp} إعلانًا)؛ تاريخ كل إعلان غير متاح في التجميعات العامة. خطأ النموذج الكامل لهذا النوع مقابل أسعار طلب: وسيط خطأ ${e&&e.t?e.t.mdape+'% (ن='+e.t.n+')':'غير متاح'} عشوائيًا، و${e&&e.h?e.h.mdape+'% (ن='+e.h.n+')':'غير متاح'} بحجب الكمبوندات. ${BAND_AR[e?e.band:'mid']}: وسيط خطأ ${e&&e.bb?e.bb.mdape+'% (ن='+e.bb.n+')':''}. سبب اتساع النطاق (${width}%): ${thin?'عينة المماثلات رقيقة والأساس أسعار طلب لا صفقات منفذة':'اختلاف أسعار الطلب بين المماثلات والأساس أسعار طلب لا صفقات منفذة'}.`;}
function flagComparables(){const out=el('bundleFlags');if(!out)return;const rows=(state.comparablesRows||[]);if(!rows.length){out.textContent='';return}
 const pps=rows.map(r=>+r.median_price_per_sqm_egp).filter(x=>x>0).sort((a,b)=>a-b);const med=pps[Math.floor(pps.length/2)]||0;
 const notes=[];rows.forEach(r=>{const p=+r.median_price_per_sqm_egp;if(med&&Math.abs(p-med)/med>0.6)notes.push(`${esc(r.compoundName||r.district||'مماثل')}: سعر متر ${fmtB(p)} جنيه ينحرف ${Math.abs((p-med)/med*100).toFixed(0)}% عن وسيط المماثلات ${fmtB(med)} — تنبيه مراجعة لا حذف.`)});
 const q=B()?.listing_quality;out.innerHTML=(notes.length?notes.join('<br>'):'لا شذوذ ظاهر في سعر متر المماثلات المعروضة.')+(q?`<br><span class="muted">جودة البيانات الكلية: ${q.near_duplicate_groups} مجموعة شبه مكررة و${q.iqr_outlier_candidates} مرشح شاذ من ${q.raw_rows} صفًا خامًا؛ التنبيهات للمراجعة ولا تحذف أي مماثل.</span>`:'');}
function confidenceOf(v){const rows=(state.comparablesRows||[]);const nComp=rows.reduce((a,r)=>a+(+r.n_listings||0),0);const type=el('ptype')?.value||'Apartment';const e=segErr(type,v.estimate);
 return {type,rows:rows.length,nComp,width:((v.high-v.low)/v.estimate*100).toFixed(0),band:e?e.band:bandOf(v.estimate),t:e&&e.t?{mdape:e.t.mdape,n:e.t.n}:null,h:e&&e.h?{mdape:e.h.mdape,n:e.h.n}:null,bb:e&&e.bb?{mdape:e.bb.mdape,n:e.bb.n}:null};}
function confText(x){const c=x&&x.conf;if(!c)return 'غير متاح';const part=o=>o?o.mdape+'% (ن='+o.n+')':'غير متاح';return `وسيط خطأ ${part(c.t)} عشوائيًا، و${part(c.h)} بحجب الكمبوندات؛ ${BAND_AR[c.band]||''}: ${part(c.bb)}؛ مماثلات ${c.rows} مجموعة (${c.nComp} إعلانًا)؛ الأساس أسعار طلب لا صفقات منفذة`;}
function snapshot(){const v=state.valuation;if(!v)return null;const asking=num(el('asking')?.value)||0;const price=asking>0?asking:v.estimate;const p=pinInfo();
 return {city:v.cityAr,district:v.district,area:v.area,estimate:v.estimate,low:v.low,high:v.high,ppsqm:v.ppsqm,tax:price*0.025,price,metro:p?null:null,mono:p?p.mono.km:null,lrt:p?p.lrt.km:null,nile:p?p.nile:null,type:el('ptype')?.value||'',conf:confidenceOf(v)};}
let savedA=null,savedB=null;
function renderCompare(){const out=el('bundleCompare');if(!out)return;if(!savedA||!savedB){out.textContent=savedA||savedB?'حُفظت نتيجة واحدة؛ احفظ الثانية للمقارنة.':'احفظ نتيجتين لمقارنة عقارين.';return}
 const row=(k,f)=>`<tr><td>${k}</td><td>${f(savedA)}</td><td>${f(savedB)}</td></tr>`;
 out.innerHTML='<table><thead><tr><th>البند</th><th>العقار أ</th><th>العقار ب</th></tr></thead><tbody>'+
 row('المدينة والمساحة',x=>`${esc(x.city)} — ${x.area} م²`)+row('التقدير',x=>fmtB(x.estimate)+' جنيه')+row('النطاق',x=>fmtB(x.low)+' إلى '+fmtB(x.high))+row('سعر المتر',x=>fmtB(x.ppsqm)+' جنيه')+row('ضريبة التصرفات التقديرية 2.5%',x=>fmtB(x.tax)+' جنيه')+row('مونوريل/قطار خفيف/نيل (كم)',x=>[x.mono,x.lrt,x.nile].map(v=>v===null?'غير مدخل':v.toFixed(1)).join(' / '))+row('الثقة — خطأ النموذج مقابل أسعار طلب',x=>confText(x))+'</tbody></table><p class="muted">المقارنة تعرض أرقام النتيجتين كما حُسبتا دون تغيير؛ الأساس أسعار طلب.</p>';}
function renderCost(){const out=el('bundleCost');if(!out)return;const v=state.valuation;if(!v){out.textContent='احسب تقييمًا لعرض تكلفة القرار: السعر، ضريبة التصرفات التقديرية ومهلتها، والقيمة الحالية للتقسيط عند وجوده. بلا أي حكم قدرة شرائية.';return}
 const asking=num(el('asking')?.value)||0;const price=asking>0?asking:v.estimate;const tax=price*0.025;
 const yrs=num(el('years')?.value)||0,down=num(el('down')?.value)||0,disc=(num(el('discount')?.value)||0)/100;let pvTxt='لا تقسيط مدخل.';
 if(yrs>0){const dp=price*down/100;const m=(price-dp)/(yrs*12);const r=disc/12;const pv=r>0?dp+m*(1-Math.pow(1+r,-yrs*12))/r:price;pvTxt=`القيمة الحالية للتقسيط (تقديري): ${fmtB(pv)} جنيه؛ مقدم ${fmtB(dp)} وقسط اسمي ${fmtB(m)} شهريًا.`}
 out.innerHTML=`السعر الأساسي: ${fmtB(price)} جنيه (${asking>0?'سعر مطلوب مدخل':'تقدير المنصة'}). ضريبة التصرفات التقديرية: ${fmtB(tax)} جنيه تُسدد خلال 60 يومًا عند الانطباق (تقديري — النص الموثق). ${pvTxt} رسوم الإجراءات والصيانة: حسب الجهة والكراسة، لا رقم عام موثق هنا. بلا أي حكم على القدرة الشرائية أو الدخل.`;}
function renderDocs(){const sel=el('bundleDocCase'),out=el('bundleDocs');if(!sel||!out)return;const b=B();if(!b){out.textContent='جارٍ تحميل حالات المستندات…';return}const r=b.procedures[+sel.value];if(!r){out.textContent='اختر حالة.';return}
 out.innerHTML=`<b>${esc((window.__caseAr&&window.__caseAr[r.case])||r.case)}</b> — الجهة: ${esc(r.authority)}. المستندات/الأدلة: ${esc(r.docs)}. ${r.next?'الخطوة التالية: '+esc(r.next)+'. ':''}<span class="muted">المصدر: ${esc(r.source)}؛ فُحص ${esc(r.checked)}؛ ${esc(r.limits)}</span>`;}
function renderAlerts(){const out=el('bundleAlerts');if(!out)return;const b=B();if(!b){out.textContent='جارٍ تحميل التنبيهات…';return}const watch=(el('city')?.selectedOptions?.[0]?.textContent)||'';
 out.innerHTML=b.alerts.map(a=>`<p>• <b>${esc(a.item)}</b> — ${esc(a.status)}. <span class="muted">المصدر: ${esc(a.source)}؛ فُحص ${esc(a.checked)}؛ ${esc(a.limits)}</span></p>`).join('')+`<p class="muted">تنبيهات داخل الجلسة فقط بلا بريد. أي طرح NUCA يحتاج إعادة تحقق حي من المصدر الرسمي والكراسة قبل الاعتماد.${watch?' المنطقة المحفوظة حاليًا في النموذج: '+esc(watch)+'.':''}</p>`;}
let silenceSource='valuation';
function coveredMatch(en,ar){if(typeof DATA==='undefined'||!DATA||!DATA.options)return null;if(en&&DATA.options[en])return en;return Object.keys(DATA.options).find(k=>(DATA.city_ar[k]||'')===ar)||null}
function renderSilence(source){const out=el('silenceResult');if(!out)return;if(source)silenceSource=source;let cityAr='',n=0,context='';
 if(silenceSource==='coverage'){const g=(typeof DATA!=='undefined'&&DATA&&DATA.governorates||[]).find(x=>String(x.id)===el('gov')?.value);const c=((typeof DATA!=='undefined'&&DATA&&DATA.cities_by_gov&&DATA.cities_by_gov[el('gov')?.value])||[]).find(x=>x.en===el('govCity')?.value);cityAr=c?.ar||el('govCity')?.selectedOptions?.[0]?.textContent||g?.ar||'المنطقة المختارة';const match=coveredMatch(c?.en,cityAr);n=match?(DATA.options[match].n||0):0;context=`فحص التغطية: ${g?.ar||''} — ${cityAr}`;}
 else{const v=(typeof state!=='undefined')?state.valuation:null;if(v){cityAr=v.cityAr;const match=coveredMatch(state.coveredCity,cityAr);n=match?(DATA.options[match].n||0):0;context=`بعد التقييم الأخير: ${cityAr}`;}else{cityAr=el('city')?.selectedOptions?.[0]?.textContent||'المدينة المختارة';const match=coveredMatch(el('city')?.value,cityAr);n=match?(DATA.options[match].n||0):0;context=`المدينة المختارة للتقييم: ${cityAr}`;}}
 const status=n>=50?'تغطية متاحة':n>0?'عينة رقيقة':'لا بيانات كافية — أولوية جمع بيانات';
 const note=n===0?'هذه من المناطق بلا بيانات كافية، فلا يصدر تقييم قبل بيانات موثقة بالمصدر والتاريخ.':n<50?'العينة موجودة لكنها رقيقة، فالنطاق يحتاج حذرًا وجمع بيانات إضافية.':'التغطية متاحة في بيانات التقييم الحالية، والأساس أسعار طلب لا صفقات منفذة.';
 out.innerHTML=`<b>مؤشر الصمت:</b> ${esc(context)}؛ إعلانات التقييم الحالية: <b>${fmtB(n)}</b>؛ الحالة: <b>${status}</b>. ${note}`;}
function heatColor(v,min,max){const t=max>min?(v-min)/(max-min):0.5;const hue=45-t*35;const li=88-t*38;return `hsl(${hue} 70% ${li}%)`}
function renderHeat(){const grid=el('bundleHeatmap');if(!grid)return;const b=B();if(!b){grid.innerHTML='<div class="heat-cell nodata">جارٍ تحميل بيانات الخريطة الحرارية…</div>';return}const layer=el('bundleHeatLayer')?.value||'price';
 if(layer==='transport'){grid.innerHTML=b.transport34.map(s=>`<button type="button" class="heat-cell" data-t="${esc(stName(s))}|${esc(s.system)}"><b>${esc(stName(s))}</b><br>${s.system==='LRT'?'قطار كهربائي خفيف':'مونوريل شرق النيل'} — عامل ومؤكد OSM</button>`).join('');grid.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>{el('bundleHeatDetail').textContent=x.dataset.t+' — إحداثي مؤكد من OSM (ODbL مع إسناد). مونوريل غرب النيل غير مؤكد التشغيل ولا يُرسمل.'});return}
 const cities=b.heatmap.filter(r=>r.level==='city');const vals=cities.map(r=>r.ppsqm);const min=Math.min(...vals),max=Math.max(...vals);
 grid.innerHTML=cities.map(r=>{const thin=r.n<20;const nodata=layer==='nodata'&&!thin;const bg=layer==='nodata'?(thin?'#e5e7eb':'#f8f5ea'):heatColor(r.ppsqm,min,max);
  return `<button type="button" class="heat-cell ${thin?'thin':''}" style="background:${bg}" data-h="${esc(r.city)}"><b>${esc((DATA.city_ar&&DATA.city_ar[r.city])||r.city)}</b><br>${fmtB(r.ppsqm)} جنيه/م²<br>ن=${r.n}${thin?' — عينة رقيقة':''}</button>`}).join('')+`<div class="heat-cell nodata"><b>صعيد مصر ومناطق بلا إعلانات</b><br>لا بيانات كافية — لا لون سعر</div>`;
 grid.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>{const r=cities.find(c=>c.city===x.dataset.h);const ds=b.heatmap.filter(d=>d.level==='district'&&d.city===r.city).slice(0,6).map(d=>`${esc(d.district)}: ${fmtB(d.ppsqm)} جنيه/م² (ن=${d.n})`).join('؛ ');el('bundleHeatDetail').innerHTML=`${esc((DATA.city_ar&&DATA.city_ar[r.city])||r.city)}: وسيط ${fmtB(r.ppsqm)} جنيه/م² من ${r.n} إعلان طلب. ${ds?'أحياء: '+ds+'.':''} الأساس أسعار طلب من 906 إعلانات منقاة.`});}
function areaBand(a){return a<150?'under_150_m2':a<250?'150_249_m2':'250_m2_plus'}
const LOC_AR={'Cairo':'القاهرة','Alexandria':'الإسكندرية','Giza':'الجيزة','New Cairo':'القاهرة الجديدة','Heliopolis':'مصر الجديدة','Zamalek':'الزمالك','Maadi':'المعادي','Manial':'المنيل','Marg':'المرج','Mansoura':'المنصورة','Tanta':'طنطا','Hurghada':'الغردقة','Sharm El Sheikh':'شرم الشيخ','Sheikh Zayed':'الشيخ زايد','6th of October':'6 أكتوبر','Fifth Settlement':'التجمع الخامس','Mohandessin':'المهندسين','Egypt':'مصر','city centre':'وسط المدينة','outside centre':'خارج المركز','not_stated':'غير مذكور'};function locAr(l){let x=String(l);for(const k of Object.keys(LOC_AR).sort((a,b)=>b.length-a.length))x=x.split(k).join(LOC_AR[k]);return x.replace('Cairo - ','القاهرة — ').replace('Alexandria - ','الإسكندرية — ')}
function hasRentValue(r){return !!(r&&(r.per_m2||r.median||(r.low&&r.high)))}
function zoneMatch(loc){const zs=rentZones();if(!zs.length)return null;const s=String(loc||'');const byEn=e=>zs.find(z=>z.en===e);const starts=e=>zs.find(z=>z.en.startsWith(e));
 if(/Fifth Settlement|New Cairo/.test(s))return byEn('New Cairo');
 if(/Zamalek/.test(s))return byEn('Zamalek');
 if(/Alexandria - city centre/.test(s))return byEn('Alexandria Wasat');
 if(/Alexandria/.test(s))return byEn('Alexandria (city median)');
 if(/Hurghada - city centre/.test(s))return starts('Hurghada centre');
 if(/Hurghada - outside centre/.test(s))return starts('Hurghada outside');
 if(/Sharm El Sheikh - city centre/.test(s))return starts('Sharm El Sheikh centre');
 if(/Sharm El Sheikh - outside centre/.test(s))return starts('Sharm El Sheikh outside');
 if(/Mansoura/.test(s))return starts('Mansoura');
 if(/Tanta/.test(s))return starts('Tanta');
 if(/6th of October|Sheikh Zayed|Mohandessin|Giza/.test(s))return byEn('Giza (city median)');
 if(/Cairo - city centre/.test(s))return byEn('Downtown');
 if(/^Cairo - /.test(s)){const part=s.replace(/^Cairo - /,'').replace(/\s*\(.*\)$/,'').trim();const z=zs.find(z=>z.en.replace(/\s*\(.*\)$/,'').trim()===part);if(z)return z;return byEn('Cairo (city median)')}
 if(/^Cairo/.test(s))return byEn('Cairo (city median)');
 if(s==='Heliopolis')return byEn('Heliopolis');
 return null;}
function zoneIndicativeText(loc,area){const z=zoneMatch(loc);if(!z)return 'لا نطاق منطقة مطابق موثق في مناطق الإيجار الاسترشادية الحالية لهذا الموقع.';
 if(z.per)return `مؤشر منطقة استرشادي منفصل (ليس رقم الشريحة المطلوبة): ${esc(z.ar)} — <b>${fmtB(z.per*area)} جنيه شهريًا</b> على أساس ${z.per} جنيه/م² × ${area} م²؛ إيجارات معروضة غير مفروشة كما في المصدر. <span class="muted">المصدر: ${esc(z.src)}؛ الفترة: ${esc(z.period)}؛ لا يُشتق من سعر البيع.</span>`;
 return `نطاق منطقة استرشادي منفصل (ليس رقم الشريحة المطلوبة): ${esc(z.ar)} — <b>${fmtB(z.low)} إلى ${fmtB(z.high)} جنيه شهريًا</b>${z.mid?` (قيمة وسطية ${fmtB(z.mid)})`:''} كما ورد في المصدر دون تطبيق مساحتك أو غرفك أو تأثيثك. <span class="muted">المصدر: ${esc(z.src)}؛ الفترة: ${esc(z.period)}؛ لا يُشتق من سعر البيع.</span>`;}
function renderRent(){const out=el('rentResult');if(!out)return;const area=num(el('rentArea')?.value)||120;const loc=el('rentLoc')?.value||'Cairo - Zamalek';const rooms=el('rentRooms')?.value||'any';const fur=el('rentFurnished')?.value||'any';
 const emptyHtml=`<b>لا بيانات كافية لهذه الشريحة</b> — لا رقم مستعار من موقع أو غرف أو تأثيث آخر.<br>${zoneIndicativeText(loc,area)}`;
 const b=B();if(!b){out.innerHTML=emptyHtml;return}
 let rows=b.rent_segments.filter(r=>r.location===loc&&r.use!=='do_not_use'&&hasRentValue(r));
 if(rooms!=='any')rows=rows.filter(r=>r.rooms===rooms);
 if(fur!=='any')rows=rows.filter(r=>r.furnished===fur);
 const band=areaBand(area);const exactBand=rows.filter(r=>r.area_band===band);rows=exactBand.length?exactBand:rows.filter(r=>r.area_band==='not_stated');
 const rank=r=>r.use==='indicative_unfurnished_benchmark'?0:r.use==='indicative_citation'?1:2;rows=rows.slice().sort((a,b)=>rank(a)-rank(b));
 if(!rows.length){out.innerHTML=emptyHtml;return}
 const r=rows[0];let main='';
 if(r.per_m2){main=`إيجار شهري استرشادي: <b>${fmtB(r.per_m2*area)} جنيه</b> على أساس ${r.per_m2} جنيه/م² × ${area} م²`}
 else if(r.median){main=`إيجار شهري استرشادي: <b>${fmtB(r.median)} جنيه</b>`}
 else if(r.low&&r.high){main=`نطاق إيجار شهري استرشادي: <b>${fmtB(r.low)} إلى ${fmtB(r.high)} جنيه</b>`}
 if(!main){out.innerHTML=emptyHtml;return}
 const matched=b.rent_segments.filter(x=>x.location===loc&&x.rooms===r.rooms&&x.area_band===r.area_band);
 const hasF=matched.some(x=>x.furnished==='furnished'),hasU=matched.some(x=>x.furnished==='unfurnished');
 const eff=(hasF&&hasU)?'أثر التأثيث قابل للمقارنة داخل هذه الشريحة من المصدر نفسه.':'أثر التأثيث لا يُحسب هنا لغياب طرفي المقارنة في الشريحة نفسها.';
 out.innerHTML=`${main}. الموقع: ${esc(locAr(r.location))}؛ الغرف: ${esc(r.rooms==='not_stated'?'غير مذكور في المصدر':r.rooms)}؛ فئة المساحة: ${esc(r.area_band==='not_stated'?'غير مذكورة في المصدر':r.area_band)}؛ التأثيث: ${esc(r.furnished==='furnished'?'مفروش':r.furnished==='unfurnished'?'غير مفروش':'غير مذكور في المصدر')}. ${eff} <span class="muted">المصدر: ${esc(r.source)}؛ الفترة: ${esc(r.period)}؛ العينة: ${esc(r.n)}؛ الثقة: ${esc(r.confidence)}؛ أسعار طلب استرشادية لا إحصاء رسمي ولا نموذج إيجار مدرب.</span>`;}
function printReport(){const v=(typeof state!=='undefined')?state.valuation:null;const pr=el('printReport');if(!pr)return;
 if(!v){pr.innerHTML='<h1>بوصلة القرار</h1><p>لا توجد نتيجة تقييم بعد — احسب تقييمًا أولًا ثم اطبع التقرير.</p>';pr.classList.add('show');pr.scrollIntoView();return}
 const p=pinInfo();pr.innerHTML=`<h1>بوصلة القرار — تقرير تقييم</h1><p>من البيانات إلى الرؤية .. ومن الرؤية إلى القرار</p><table><tr><th>البند</th><th>القيمة</th></tr><tr><td>المدينة</td><td>${esc(v.cityAr)}</td></tr><tr><td>المساحة</td><td>${v.area} م²</td></tr><tr><td>التقدير</td><td>${fmtB(v.estimate)} جنيه</td></tr><tr><td>النطاق</td><td>${fmtB(v.low)} إلى ${fmtB(v.high)} جنيه</td></tr><tr><td>سعر المتر التقديري</td><td>${fmtB(v.ppsqm)} جنيه</td></tr><tr><td>ضريبة التصرفات التقديرية</td><td>${fmtB(v.estimate*0.025)} جنيه خلال 60 يومًا عند الانطباق</td></tr>${p?`<tr><td>النقل والنيل</td><td>مونوريل ${p.mono.km.toFixed(1)} كم؛ قطار خفيف ${p.lrt.km.toFixed(1)} كم؛ نيل ${p.nile.toFixed(1)} كم</td></tr>`:''}</table><p>${esc(el('bundleConfidence')?.textContent||'')}</p><p>الأساس أسعار طلب لا صفقات منفذة؛ النتيجة استرشادية ولا تغني عن فحص العقار والمستندات. © OpenStreetMap contributors (ODbL) لطبقات النقل والنيل والخدمات.</p>`;
 pr.classList.add('show');pr.scrollIntoView();setTimeout(()=>window.print(),60);}
let wizStep=-1;
function wizardBox(){let box=el('bundleWizardStep');if(!box){box=document.createElement('div');box.id='bundleWizardStep';box.className='result';box.setAttribute('aria-live','polite');el('valuationForm')?.appendChild(box)}return box}
function speakVisible(t){const box=wizardBox();box.textContent=t;
 if(!('speechSynthesis' in window)){box.textContent=t+' (النطق الصوتي غير متاح في هذا المتصفح؛ تابع نصيًا من الخانة المحددة.)';return}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance((typeof localizeText==='function')?localizeText(t):t);u.lang=(typeof LOCALES!=='undefined'&&LOCALES[document.documentElement.lang])||'ar-EG';speechSynthesis.speak(u)}catch(e){box.textContent=t+' (تعذر تشغيل النطق الصوتي؛ تابع نصيًا.)'}}
function wizard(){const steps=[['city','الخطوة 1 من 4: اختر المدينة من قائمة المدينة، ثم اضغط «التالي» في المعالج.'],['area','الخطوة 2 من 4: أدخل المساحة بالمتر المربع، ثم اضغط «التالي».'],['beds','الخطوة 3 من 4: أدخل عدد الغرف، ثم اضغط «التالي».']];
 const box=wizardBox();wizStep=0;
 const show=()=>{if(wizStep>=steps.length){speakVisible('الخطوة 4 من 4: جارٍ حساب التقييم الآن.');el('valuationForm')?.requestSubmit();setTimeout(()=>{renderConfidence();renderCost();flagComparables();speakVisible('النتيجة: '+(el('valuationResult')?.textContent||''))},400);return}
  const [id,msg]=steps[wizStep];speakVisible(msg);el(id)?.focus();
  let btn=el('bundleWizardNext');if(!btn){btn=document.createElement('button');btn.type='button';btn.id='bundleWizardNext';btn.className='btn-soft';btn.textContent='التالي';box.after(btn);btn.addEventListener('click',()=>{wizStep++;show()})}};
 show();}
function afterValuation(){setTimeout(()=>{renderConfidence();flagComparables();renderCost();renderPin();renderSilence('valuation')},50)}
let lastSig='';
function watchState(){const v=(typeof state!=='undefined')?state.valuation:null;const sig=(v?v.estimate+'|'+v.area+'|'+v.cityAr:'')+'#'+(el('pinLat')?.value||'')+'#'+(el('pinLon')?.value||'')+'#'+(el('asking')?.value||'')+'#'+(el('city')?.value||'')+'#'+(el('gov')?.value||'')+'#'+(el('govCity')?.value||'');
 if(sig!==lastSig){lastSig=sig;renderConfidence();flagComparables();renderCost();renderPin();renderSilence(silenceSource);if(savedA||savedB)renderCompare()}}
function onBundleReady(){const b=B();if(!b)return;
 const locs=[...new Set(b.rent_segments.map(r=>r.location))].sort();const rl=el('rentLoc');if(rl&&rl.options.length<2)rl.innerHTML=locs.map(l=>`<option value="${esc(l)}">${esc(locAr(l))}</option>`).join('');if(rl&&locs.includes('Cairo - Zamalek'))rl.value='Cairo - Zamalek';
 const CASE_AR={'Sale registration':'تسجيل البيع','Inheritance registration':'تسجيل الميراث','State land verification':'التحقق من أرض الدولة','Supported housing':'الإسكان المدعوم','Disposal tax':'ضريبة التصرفات','Inherited apartment sale registration':'بيع شقة موروثة','Property registration general':'تسجيل العقار عام','Registration request file':'ملف طلب التسجيل'};window.__caseAr=CASE_AR;const dc=el('bundleDocCase');if(dc&&dc.options.length<1)dc.innerHTML=b.procedures.map((r,i)=>`<option value="${i}">${esc(CASE_AR[r.case]||r.case)}</option>`).join('');
 renderPin();renderHeat();renderDocs();renderAlerts();renderRent();renderConfidence();renderCost();renderSilence('valuation');
 window.__bundle={pinInfo,renderRent,renderHeat,renderConfidence,snapshot,nileKm,counts:{heat:b.heatmap.length,trans:b.transport34.length,rent:b.rent_segments.length,poi:b.poi_points.length,nile:b.nile_lines.length}};
}
function init(){
 document.addEventListener('input',e=>{if(e.target&&(e.target.id==='pinLat'||e.target.id==='pinLon'))renderPin();if(e.target&&e.target.id==='rentArea')renderRent()});
 document.addEventListener('submit',e=>{if(e.target&&e.target.id==='valuationForm')afterValuation();if(e.target&&e.target.id==='rentForm')setTimeout(renderRent,0)});
 document.addEventListener('change',e=>{const id=e.target&&e.target.id;if(['rentLoc','rentRooms','rentFurnished','rentArea'].includes(id))renderRent();if(id==='bundleHeatLayer')renderHeat();if(id==='bundleDocCase')renderDocs();if(id==='gov'||id==='govCity')setTimeout(()=>renderSilence('coverage'),0);if(id==='city'||id==='valGov')setTimeout(()=>renderSilence('valuation'),0)});
 document.addEventListener('click',e=>{const id=e.target&&e.target.id;if(id==='bundleSaveA'){savedA=snapshot();renderCompare()}if(id==='bundleSaveB'){savedB=snapshot();renderCompare()}if(id==='bundlePrintBtn')printReport();if(id==='bundleWizardBtn')wizard();if(e.target&&e.target.closest&&e.target.closest('[data-heatmap-link]'))setTimeout(()=>{renderHeat();(el('bundleHeatmap')||el('heatmapPanel'))?.scrollIntoView({behavior:'instant',block:'start'})},80)});
 window.addEventListener('hashchange',()=>{renderHeat();renderAlerts();renderDocs()});
 document.addEventListener('dc:lang',()=>{renderPin();renderConfidence();flagComparables();renderCompare();renderCost();renderDocs();renderAlerts();renderSilence(silenceSource);renderHeat();renderRent()});
 setInterval(watchState,500);
 loadBundle();
}
document.addEventListener('DOMContentLoaded',init);
})();
