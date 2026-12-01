const $=id=>document.getElementById(id);
const fmt=n=>Math.round(Number(n||0)).toLocaleString('ar-EG');
const state={valuation:null,law6:null,disposal:null,annual:null};
let DATA=null,MODEL=null;
const labels={
 property:{Apartment:'شقة',Villa:'فيلا',Chalet:'شاليه',Townhouse:'تاون هاوس','Twin House':'توين هاوس',Duplex:'دوبلكس',Penthouse:'بنتهاوس',Studio:'استوديو',Commercial:'تجاري',Medical:'طبي','Hotel Apartment':'شقة فندقية','Compound Project':'مشروع كمبوند',iVilla:'آي فيلا','غير محدد':'غير محدد'},
 finishing:{'Fully Finished':'تشطيب كامل','Super Lux':'سوبر لوكس','Semi-Finished':'نصف تشطيب','Core & Shell':'هيكل ومحارة','غير محدد':'غير محدد'},
 payment:{Cash:'كاش',Installments:'تقسيط',Installment:'تقسيط','Cash or Installments':'كاش أو تقسيط','Cash or Installment':'كاش أو تقسيط','غير محدد':'غير محدد'}};
function option(value,text){const o=document.createElement('option');o.value=value;o.textContent=text;return o}
function fillSelect(el,items,current){el.innerHTML='';items.forEach(([v,t])=>el.appendChild(option(v,t)));if(current)el.value=current}
function speak(text){if(!('speechSynthesis' in window)){alert('النطق الصوتي غير متاح في هذا المتصفح.');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ar-EG';speechSynthesis.speak(u)}
function download(name,text,type='text/plain;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function renderOfferings(){const rows=(DATA.land||[]).slice(0,12);$('offeringsTable').innerHTML=rows.length?'<table><thead><tr><th>المنطقة</th><th>الاستخدام</th><th>سعر المتر</th><th>الأساس</th></tr></thead><tbody>'+rows.map(r=>`<tr><td>${r.area}</td><td>${r.use_type}</td><td>${fmt(r.price_egp_per_sqm)} جنيه</td><td>${r.tenure_or_basis}</td></tr>`).join('')+'</tbody></table><p class="muted">مؤشرات منشورة بأساسها؛ تحقق من كراسة الطرح الحالية قبل أي قرار.</p>':'لا توجد مؤشرات طروحات متاحة في بيانات العرض.'}
function updateReport(){
 const parts=[];
 if(state.valuation){const v=state.valuation;parts.push(`التقييم: ${v.cityAr} — ${v.district||'غير محدد'}، ${v.area} م². التقدير ${fmt(v.estimate)} جنيه، والنطاق ${fmt(v.low)} إلى ${fmt(v.high)} جنيه، بسعر متر تقديري ${fmt(v.ppsqm)} جنيه. الأساس أسعار معروضة لا صفقات منفذة.`)}
 if(state.law6)parts.push(`قانون 6: ${state.law6}`);
 if(state.disposal)parts.push(`ضريبة التصرفات: ${state.disposal}`);
 if(state.annual)parts.push(`الضريبة العقارية السنوية: ${state.annual}`);
 const txt=parts.length?parts.join(' '):'احسب تقييمًا أو ضريبة أولًا، وسيظهر ملخص القرار هنا.';$('decisionReport').textContent=txt;if($('accountSummary'))$('accountSummary').textContent=parts.length?'نتائج جلستك الحالية (غير محفوظة على خادم): '+txt:'لا توجد حسابات أو نتائج محفوظة في هذه الجلسة بعد.';
}
function catCode(name,value){const map=MODEL.cat_maps[name]||{};let v=String(value??'غير محدد');if(name==='compoundName'){if(!v||v==='غير محدد')v='غير محدد';else if(!DATA.top_compounds.includes(v))v=map['أخرى']!==undefined?'أخرى':'غير محدد'}if(map[v]!==undefined)return map[v];return map['غير محدد']!==undefined?map['غير محدد']:-1}
function geoProfile(city,compound){const g=DATA.geo||{};const c=g.compound||{};const e=c[`${city}|${compound}`]||c[`${city}|غير محدد`]||(g.city||{})[city]||{};return e}
function predict(features){let sum=MODEL.baseline;for(const tree of MODEL.trees){let i=0;while(true){const n=tree[i];if(n[5]){sum+=n[4];break}const v=features[n[0]];let left;if(v===null||v===undefined||Number.isNaN(v))left=n[6]===1;else left=v<=n[1];i=left?n[2]:n[3]}}return Math.expm1(sum)}
function buildFeatures(){
 const city=$('city').value,district=$('district').value||'غير محدد',compound=$('compound').value||'غير محدد';
 const geo=geoProfile(city,compound);
 const row={city,district,compoundName:compound,propertyType:$('ptype').value,finishingStatus:$('finishing').value,furnished:'غير محدد',paymentMethod:$('payment').value,completionStatus:'غير محدد',portal:'إدخال مباشر',sellerType:'غير محدد',areaSqm:+$('area').value,bedrooms:+$('beds').value,bathrooms:+$('baths').value,installmentYears:+$('years').value,downPaymentPercent:+$('down').value,latitude:DATA.city_lat[city]??30,longitude:DATA.city_lon[city]??31,has_coords:0};
 ['dist_transit_km','dist_main_road_km','dist_hospital_km','dist_rail_km','cnt_health_3km','cnt_school_2km','cnt_mall_3km'].forEach(k=>row[k]=geo[k]===undefined?null:geo[k]);
 return MODEL.features.map(f=>MODEL.cats.includes(f)?catCode(f,row[f]):row[f]);
}
function comparables(city,district,type,compound){
 let rows=DATA.aggregates.filter(r=>r.city===city);
 let scored=rows.map(r=>{let s=0;if(r.district===district)s+=3;if(r.propertyType===type)s+=2;if(compound&&r.compoundName===compound)s+=4;s+=Math.min(+r.n_listings||0,10)/10;return[r,s]}).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0]);
 if(!scored.length)return '<p>لا توجد بيانات مماثلة كافية في هذه المدينة.</p>';
 return '<table><thead><tr><th>الحي</th><th>الكمبوند</th><th>النوع</th><th>الإعلانات</th><th>وسيط المساحة</th><th>وسيط السعر</th><th>وسيط المتر</th></tr></thead><tbody>'+scored.map(r=>`<tr><td>${r.district||'غير محدد'}</td><td>${r.compoundName||'—'}</td><td>${labels.property[r.propertyType]||r.propertyType||'غير محدد'}</td><td>${r.n_listings}</td><td>${fmt(r.median_area_sqm)} م²</td><td>${fmt(r.median_price_egp)} جنيه</td><td>${fmt(r.median_price_per_sqm_egp)} جنيه</td></tr>`).join('')+'</tbody></table><p class="muted">المماثلات تجميعات أسعار معروضة، وليست صفقات منفذة؛ تاريخ كل إعلان غير متاح في التجميعات العامة.</p>';
}
function renderAtlas(){
 const city=$('atlasCity').value,type=$('atlasType').value;
 let rows=DATA.aggregates.filter(r=>(!city||r.city===city)&&(!type||r.propertyType===type)).sort((a,b)=>(+b.n_listings)-(+a.n_listings)).slice(0,15);
 $('atlasTable').innerHTML=rows.length?'<table><thead><tr><th>المدينة</th><th>الحي</th><th>النوع</th><th>الإعلانات</th><th>وسيط المتر</th></tr></thead><tbody>'+rows.map(r=>`<tr><td>${DATA.city_ar[r.city]||r.city}</td><td>${r.district||'غير محدد'}</td><td>${labels.property[r.propertyType]||r.propertyType||'غير محدد'}</td><td>${r.n_listings}</td><td>${fmt(r.median_price_per_sqm_egp)} جنيه</td></tr>`).join('')+'</tbody></table>':'<p>لا توجد بيانات مطابقة.</p>';
}
function renderIndicators(){
 const fx=DATA.fx.find(r=>r.month==='2026-11')||DATA.fx[DATA.fx.length-1];
 const cpi=DATA.cpi.find(r=>r.coverage==='urban')||DATA.cpi[0];
 const rent=DATA.rent.find(r=>r.area==='Cairo'&&r.metric==='median_asking_rent'&&r.period==='2026-Q3')||DATA.rent[0];
 $('indicators').innerHTML=[
  `<article class="panel indicator goodb"><h3>وسيط سعر المتر</h3><div class="big">${fmt(DATA.kpis.median_latest_month)} جنيه</div><p>أحدث شهر ${DATA.kpis.latest_month}، ن=${DATA.kpis.latest_n}. الأساس أسعار معروضة.</p></article>`,
  `<article class="panel indicator"><h3>سعر الدولار</h3><div class="big">${fx?fx.usd_egp:'—'} جنيه</div><p>شهر ${fx?fx.month:''} وفق سلسلة البيانات المنشورة في المنصة؛ راجع البنك المركزي للسعر اللحظي.</p></article>`,
  `<article class="panel indicator warnb"><h3>التضخم الحضري</h3><div class="big">${cpi?cpi.yoy_pct:'—'}%</div><p>سنويًا في ${cpi?cpi.month:''} وفق قراءة نشرة الجهاز المركزي للتعبئة العامة والإحصاء.</p></article>`,
  `<article class="panel indicator"><h3>وسيط الإيجار المطلوب — القاهرة</h3><div class="big">${rent?fmt(rent.value_egp):'—'} جنيه</div><p>${rent?rent.period:''}، إيجارات معروضة غير مفروشة؛ ليست إحصاءً رسميًا للإيجارات المنفذة.</p></article>`,
  `<article class="panel indicator goodb"><h3>التغطية</h3><div class="big">906 إعلانًا</div><p>12 مدينة و4 بوابات و260 كمبوندًا. صعيد مصر بلا إعلانات في البيانات الحالية.</p></article>`,
  `<article class="panel indicator warnb"><h3>حد القرار</h3><div class="big">نطاق لا رقم قاطع</div><p>خطأ النموذج المدمج 30.39% عشوائيًا و36.75% عند حجب كمبوندات كاملة.</p></article>`].join('');
}
async function init(){
 [DATA,MODEL]=await Promise.all([fetch('data.json').then(r=>r.json()),fetch('model.json').then(r=>r.json())]);
 const cities=Object.keys(DATA.options).sort((a,b)=>(DATA.city_ar[a]||a).localeCompare(DATA.city_ar[b]||b,'ar'));
 fillSelect($('city'),cities.map(c=>[c,DATA.city_ar[c]||c]),'New Cairo');
 fillSelect($('atlasCity'),[['','كل المدن'],...cities.map(c=>[c,DATA.city_ar[c]||c])]);
 const types=[...new Set(DATA.aggregates.map(r=>r.propertyType).filter(Boolean))].sort();
 fillSelect($('ptype'),types.map(t=>[t,labels.property[t]||t]),'Apartment');
 fillSelect($('atlasType'),[['','كل الأنواع'],...types.map(t=>[t,labels.property[t]||t])]);
 fillSelect($('finishing'),Object.keys(labels.finishing).map(v=>[v,labels.finishing[v]]),'Fully Finished');
 fillSelect($('payment'),Object.keys(labels.payment).map(v=>[v,labels.payment[v]]),'Cash');
 function syncLocation(){const city=$('city').value;const o=DATA.options[city]||{districts:[],compounds:[]};fillSelect($('district'),[['غير محدد','غير محدد'],...o.districts.map(d=>[d,d])]);fillSelect($('compound'),[['غير محدد','بدون كمبوند محدد'],...o.compounds.map(c=>[c,c])])}
 fillSelect($('gov'),DATA.governorates.map(g=>[g.id,g.ar]),1);
 function syncGov(){const gid=$('gov').value;fillSelect($('govCity'),(DATA.cities_by_gov[gid]||[]).map(c=>[c.en,c.ar]));checkCoverage()}
 function checkCoverage(){const g=DATA.governorates.find(x=>String(x.id)===$('gov').value);const c=(DATA.cities_by_gov[$('gov').value]||[]).find(x=>x.en===$('govCity').value);const covered=Object.keys(DATA.options);let match=covered.find(k=>k===c?.en)||covered.find(k=>(DATA.city_ar[k]||'')===g?.ar);if(match){$('coverageResult').innerHTML=`<span class="pill good">تغطية متاحة</span> توجد ${DATA.options[match].n} إعلانًا في ${DATA.city_ar[match]||match}. اخترها في نموذج التقييم.`;$('silenceResult').textContent=`${g?.ar||''} ليست منطقة صمت في بيانات التقييم الحالية.`}else{$('coverageResult').innerHTML=`<span class="pill warn">منطقة صمت</span> لا توجد إعلانات كافية في ${c?.ar||g?.ar||'المنطقة المختارة'} لبناء تقييم موثوق. الأولوية جمع بيانات موثقة بالمصدر والتاريخ، لا اختلاق رقم.`;$('silenceResult').textContent=`أولوية جمع حالية: ${c?.ar||g?.ar||'منطقة بلا تغطية'} — لا تقييم قبل بيانات كافية.`}}
 $('gov').addEventListener('change',syncGov);$('govCity').addEventListener('change',checkCoverage);syncGov();
 $('city').addEventListener('change',syncLocation);syncLocation();renderAtlas();renderIndicators();renderOfferings();
 $('atlasCity').addEventListener('change',renderAtlas);$('atlasType').addEventListener('change',renderAtlas);
}
$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('night');$('themeBtn').lastChild.textContent=document.body.classList.contains('night')?' نهاري':' ليلي'});
$('fontBtn').addEventListener('click',()=>{document.body.classList.toggle('large');$('fontBtn').textContent=document.body.classList.contains('large')?'A عادي':'A+ عادي'});
$('motionBtn').addEventListener('click',()=>{document.body.classList.toggle('reduced');const r=document.body.classList.contains('reduced');document.documentElement.style.scrollBehavior=r?'auto':'smooth';$('motionBtn').textContent=r?'الحركة: مخففة':'الحركة: كاملة'});
$('menuBtn').addEventListener('click',()=>document.body.classList.toggle('menu-open'));
$('overlay').addEventListener('click',()=>document.body.classList.remove('menu-open'));
document.querySelectorAll('[data-nav]').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('[data-nav]').forEach(x=>x.classList.remove('active'));a.classList.add('active');document.body.classList.remove('menu-open')}));
$('valuationForm').addEventListener('submit',e=>{e.preventDefault();const area=+$('area').value;const est=predict(buildFeatures());const q=MODEL.range_relative_q;const low=Math.max(est*(1-q),est*0.02),high=est*(1+q);const city=$('city').value;const asking=+$('asking').value;let verdict='';if(asking>0){const dev=(asking-est)/est*100;verdict=`<p>السعر المطلوب ${fmt(asking)} جنيه، بانحراف ${dev.toFixed(1)}% عن التقدير. ${asking>=low&&asking<=high?'<span class="pill good">داخل النطاق</span>':asking>high?'<span class="pill warn">أعلى من النطاق</span>':'<span class="pill info">أقل من النطاق</span>'}</p>`}
 state.valuation={cityAr:DATA.city_ar[city]||city,district:$('district').value,area,estimate:est,low,high,ppsqm:est/area};
 let pvText='';const yrs=+$('years').value,downPct=+$('down').value,disc=+$('discount').value/100;const nominal=asking>0?asking:est;if(yrs>0){const downPay=nominal*downPct/100;const monthly=(nominal-downPay)/(yrs*12);const r=disc/12;const pv=r>0?downPay+monthly*(1-Math.pow(1+r,-yrs*12))/r:nominal;pvText=`<p>القيمة الحالية المكافئة للتقسيط عند خصم سنوي ${$('discount').value}%: <b>${fmt(pv)} جنيه</b> (مقدم ${fmt(downPay)} وقسط شهري اسمي تقريبي ${fmt(monthly)}).</p>`}
 const checks=`<p>قائمة الفحص: الدور/المصعد: ${$('floor').value}؛ القانوني: ${$('legal').value}؛ العمر/الحالة: ${$('buildingAge').value}؛ الجراج/الصيانة/الإطلالة: ${$('extras').value}${$('transitMin').value?`؛ زمن الوصول المدخل: ${$('transitMin').value} دقيقة`:''}. هذه العوامل للفحص والمخاطر ولا تعدل رقم النموذج المدمج.</p>`;
 $('valuationResult').innerHTML=`<div class="big">${fmt(est)} جنيه</div><p>النطاق: <b>${fmt(low)} — ${fmt(high)} جنيه</b></p><p>سعر المتر التقديري: ${fmt(est/area)} جنيه/م²</p><p>دعم بيانات المدينة: ${DATA.options[city]?.n||0} إعلانًا. الأساس أسعار معروضة، والنتيجة استرشادية.</p>${pvText}${checks}${verdict}`;
 $('comparables').innerHTML=comparables(city,$('district').value,$('ptype').value,$('compound').value);updateReport();});
$('law6Form').addEventListener('submit',e=>{e.preventDefault();const t=+$('turnover').value;let rate=null;if(t<500000)rate=.4;else if(t<2000000)rate=.5;else if(t<3000000)rate=.75;else if(t<10000000)rate=1;else if(t<=20000000)rate=1.5;if(rate===null&&$('overshoot').checked&&t<=24000000)rate=1.5;state.law6=rate===null?'حجم الأعمال يتجاوز حد 20 مليون جنيه ولا تنطبق قاعدة التجاوز لمرة واحدة حتى 20% على الحالة المدخلة.':`درجة الأهلية: محتملة مبدئيًا. الشريحة ${rate}% من حجم الأعمال، والضريبة التقديرية ${fmt(t*rate/100)} جنيه. الخطوة التالية: تجهيز بيانات النشاط وحجم الأعمال والتقديم من بوابة مصلحة الضرائب الرسمية.`;$('law6Result').textContent=state.law6;updateReport();});
$('disposalForm').addEventListener('submit',e=>{e.preventDefault();const v=+$('dispValue').value;const date=$('dispDate').value;let deadline='';if(date){const d=new Date(date+'T00:00:00');d.setDate(d.getDate()+60);const days=Math.ceil((d-new Date())/86400000);deadline=d.toLocaleDateString('ar-EG')+` (متبقي تقريبيًا ${days} يوم)`}if($('dispVillage').checked)state.disposal='العقار في قرية؛ التصرفات في القرى مستثناة وفق القاعدة المعروضة، فراجع المستندات والجهة المختصة.';else if($('dispGift').checked)state.disposal='الهبة لأصل أو زوج أو فرع غير خاضعة وفق القاعدة المعروضة؛ راجع صفة العلاقة والمستندات.';else state.disposal=`الضريبة التقديرية ${fmt(v*.025)} جنيه بنسبة 2.5% من قيمة التصرف، وتُسدد خلال 60 يومًا${deadline?'، آخر موعد تقريبي '+deadline:''}.`;$('disposalResult').textContent=state.disposal;updateReport();});
$('annualForm').addEventListener('submit',e=>{e.preventDefault();const gross=+$('rentValue').value;const res=$('useType').value==='res';const net=gross*(res?.7:.68);let tax=0,msg='';if($('primaryHome').checked&&net<100000){msg=`صافي القيمة الإيجارية ${fmt(net)} جنيه، وهو دون حد 100,000 جنيه للسكن الرئيسي؛ النتيجة إعفاء مبدئي.`}else{const base=$('primaryHome').checked?Math.max(net-100000,0):net;tax=base*.10;if($('timely').checked)tax*=res?.75:.90;msg=`صافي القيمة الإيجارية ${fmt(net)} جنيه، والوعاء المستخدم ${fmt(base)} جنيه، والضريبة التقديرية ${fmt(tax)} جنيه.`}$('annualResult').textContent=msg+' النتيجة إرشادية لحين مراجعة اللائحة والجهة المختصة.';state.annual=$('annualResult').textContent;updateReport();});
$('speakBtn').addEventListener('click',()=>speak($('valuationResult').textContent));
$('speakReport').addEventListener('click',()=>speak($('decisionReport').textContent));
$('downloadValuation').addEventListener('click',()=>download('decision-compass-valuation.txt',$('valuationResult').textContent+'\n\n'+$('comparables').textContent));
$('downloadReport').addEventListener('click',()=>download('decision-compass-report.txt',$('decisionReport').textContent));
$('downloadAtlas').addEventListener('click',()=>{const head=Object.keys(DATA.aggregates[0]);const csv=[head.join(','),...DATA.aggregates.map(r=>head.map(h=>`"${String(r[h]??'').replaceAll('"','""')}"`).join(','))].join('\n');download('decision-compass-atlas.csv',csv,'text/csv;charset=utf-8')});
$('rentForm').addEventListener('submit',e=>{e.preventDefault();const area=+$('rentArea').value,z=$('rentZone').value;const per={cairo:80,marg:36,zamalek:426};if(z==='other'){$('rentResult').textContent='لا توجد بيانات إيجار مستقلة كافية لهذه المنطقة في نسخة العرض؛ لا يُشتق الإيجار من سعر البيع.';return}$('rentResult').innerHTML=`مؤشر إيجار معروض تقريبي: <b>${fmt(area*per[z])} جنيه شهريًا</b> على أساس ${per[z]} جنيه/م² في 2026-Q3، إيجارات معروضة غير مفروشة. ليس إحصاءً رسميًا ولا تقديرًا تعاقديًا.`});
$('shockBtn').addEventListener('click',()=>{if(!state.valuation){$('shockResult').textContent='احسب تقييمًا أولًا.';return}const s=+$('shock').value;const v=state.valuation.estimate*(1+s/100);$('shockResult').textContent=`عند تغير افتراضي ${s}% يصبح التقدير ${fmt(v)} جنيه بدلًا من ${fmt(state.valuation.estimate)} جنيه. هذا سيناريو حسابي لا توقع سعري.`});
$('downloadTax').addEventListener('click',()=>download('decision-compass-tax-file.txt',[state.law6,state.disposal,state.annual].filter(Boolean).join('\n\n')||'لا توجد حسابات ضريبية بعد.'));
$('voiceBtn').addEventListener('click',()=>{const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Rec){$('valuationResult').textContent='الإدخال الصوتي غير متاح في هذا المتصفح؛ اكتب السعر المطلوب يدويًا أو جرّب متصفحًا يدعم التعرف الصوتي.';return}const rec=new Rec();rec.lang='ar-EG';rec.onresult=e=>{const txt=e.results[0][0].transcript.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));const num=txt.replace(/[^0-9]/g,'');if(num)$('asking').value=num};rec.onerror=()=>{$('valuationResult').textContent='تعذر التعرف الصوتي؛ تحقق من إذن الميكروفون أو اكتب السعر يدويًا.'};rec.start()});
$('saleSimBtn').addEventListener('click',()=>{if(!state.valuation){$('saleSimResult').textContent='احسب تقييمًا أولًا، ويفضل إدخال السعر المطلوب للمقارنة.';return}const asking=+$('asking').value;const est=state.valuation.estimate;const price=asking>0?asking:est;const tax=price*.025;const cmp=asking>0?(asking>state.valuation.high?'السعر المطلوب أعلى من نطاق التقدير؛ راجع المماثلات وفحص المستندات قبل القرار.':asking<state.valuation.low?'السعر المطلوب أقل من نطاق التقدير؛ تحقق من سبب الفارق والمستندات.':'السعر المطلوب داخل نطاق التقدير.'):'لم يُدخل سعر مطلوب؛ استُخدم التقدير أساسًا للمحاكاة.';$('saleSimResult').textContent=`${cmp} ضريبة التصرفات التقديرية على ${fmt(price)} جنيه هي ${fmt(tax)} جنيه خلال 60 يومًا عند الانطباق. الجاهزية: سند الملكية، حصة الأرض، المخالفات، مديونيات الصيانة، والمماثلات. هذه محاكاة محلية لا ترسل إعلانًا أو طلب شراء.`});
$('saveLocalBtn').addEventListener('click',()=>{try{localStorage.setItem('decisionCompassSaved',$('decisionReport').textContent);$('accountSummary').textContent='حُفظ ملخص جلستك محليًا على هذا الجهاز فقط.'}catch(e){$('accountSummary').textContent='تعذر الحفظ المحلي في هذا المتصفح.'}});
$('clearLocalBtn').addEventListener('click',()=>{try{localStorage.removeItem('decisionCompassSaved')}catch(e){}$('accountSummary').textContent='مُسح الحفظ المحلي من هذا الجهاز.'});
try{const saved=localStorage.getItem('decisionCompassSaved');if(saved)$('accountSummary').textContent='محفوظ محليًا على جهازك: '+saved}catch(e){}
init().catch(err=>{$('valuationResult').textContent='تعذر تحميل بيانات العرض. حدّث الصفحة وحاول مرة أخرى.';console.error(err)});
