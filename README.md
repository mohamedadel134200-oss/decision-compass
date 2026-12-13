# بوصلة العقار — REAL ESTATE COMPASS

من البيانات إلى الرؤية .. ومن الرؤية إلى القرار

**الرابط الحي:** https://mohamedadel134200-oss.github.io/decision-compass/

منصة وطنية للذكاء العقاري والاستثماري تخدم ثلاثة محاور مترابطة تحت سقف واحد:

1. **التقييم العقاري الذكي** — حلول مبتكرة للتقييم العقاري وتحليل أسعار العقارات
2. **مساعد ذكي للتيسيرات الضريبية** — خدمة الممولين والمستثمرين وتمكينهم من الاستفادة بحزم التيسيرات الضريبية
3. **بوصلة القرار** — تقارير وتحليلات اقتصادية ومالية لدعم صانعي السياسات

## الجهات الأربع المستهدفة

مكتب الجهات الحكومية يخدم أربع جهات بالاسم: **مصلحة الضرائب العقارية** (Real Estate Taxation Authority (RTA / RETA))، **مصلحة الضرائب المصرية** (Egyptian Tax Authority (ETA))، **جهاز إدارة والتصرف في الأموال المستردة والمتحفظ عليها** (Recovered and Seized Assets Management Authority)، **الهيئة العامة للخدمات الحكومية** (General Authority for Government Services (GAGS)). المواطن يستخدم واجهة استعلام عامة بنفس المحرك، وليس مستفيدًا مستهدفًا.

## أقسام المنصة الخمسة عشر

الرئيسية، مكتب الجهات الحكومية، التقييم العقاري الذكي، الإيجار الشهري المستقل، مساعد ذكي للتيسيرات الضريبية، بوصلة القرار، المختبر الإبداعي، الطروحات والإسكان، مكتب الإجراءات، حزمة المستثمر، حماية الأراضي، التغطية والأصول، المعايير المهنية، المنهجية والمصادر، حسابي. إضافة إلى صفحتين مرتبطتين: اختبار القيمة المعروفة وتوثيق واجهات برمجة التطبيقات.

## المعمارية

هذا المستودع هو **نسخة العرض العامة الثابتة** (Public Demo): HTML/CSS/JavaScript مع `app.js` و`apply.js` (مكتب الجهات/الإيجار/المعايير/التجانس) و`gov-bulk.js` (التقييم الجماعي) و`bundle.js` (طبقة الخريطة الحرارية/الطباعة/المساعد) و`kb.js` و`data.json` و`model.json` و`homogeneity-index.json` و`poi_services.json`، ويعمل نموذج HistGradientBoosting مدمج داخل متصفح المستخدم مباشرة. لا توجد حسابات ولا بصمة ولا حفظ خادمي في نسخة العرض، وذلك بتصميم مقصود؛ لا تغادر مدخلاتك متصفحك.

توجد حزم خلفية منفصلة بلغة Python (FastAPI + SQLite) خارج هذا المستودع — تشمل الحسابات وتسجيل الدخول والبصمة وسوق البيع وطلبات الشراء والتنبيهات — وهي غير منشورة ولا منشّرة بعد، ولا تُدّعى هنا كوظائف عاملة.

الواجهة بالعربية + 7 لغات (English, Français, Русский, 中文, 日本語, 한국어, Deutsch)، مع وضع ليلي وتكبير خط وتقليل حركة وقراءة صوتية للنتائج حيث يدعم المتصفح ذلك. استثناء معلن: أقسام مكتب الجهات الحكومية والإيجار الشهري المستقل والمعايير المهنية بالعربية/الإنجليزية، وتظهر بالإنجليزية (مع عناوين رئيسية مترجمة وإفصاح بلغة الاختيار) في اللغات الست الأخرى بانتظار مراجعة بشرية للترجمة.

## البيانات

- **906 إعلانات منظفة** بأسعار معروضة (Asking Prices)، من 1,000 صف خام، في **12 مدينة** ومن **4 بوابات** وتشمل **261 كمبوندًا**.
- صعيد مصر: **0 إعلانات** في البيانات الحالية، ويظهر كمنطقة بلا بيانات كافية لا كرقم مختلق.
- وسيط سعر المتر: **69,260 جنيه/م²** لكل الإعلانات، و**62,575 جنيه/م²** لأحدث شهر (2026-11، ن=538).
- الأساس دائمًا أسعار معروضة في الإعلانات، **ليست أسعار صفقات منفذة**.

## أداء النموذج

كل الأخطاء مقابل أسعار معروضة، لا صفقات منفذة:

| النموذج | MAPE تقسيم عشوائي | MAPE حجب كمبوندات كاملة | MdAPE عشوائي | MdAPE حجب كمبوندات |
|---|---|---|---|---|
| المدمج في المتصفح (HistGradientBoosting) | 30.39% | 36.75% | 21.2% | 26.7% |
| مجموعة بايثون الكاملة | 28.80% | 37.16% | 21.29% | 23.87% |

يعرض التقييم نطاقًا سعريًا ومماثلات ومؤشر ثقة، ولوحة «لماذا هذا الرقم؟» بمساهمات تقريبية محسوبة بتغيير عامل واحد في كل مرة داخل النموذج نفسه (ليست قيم SHAP؛ تفسير SHAP الدقيق يخص نموذج بايثون الكامل).

## قواعد الأمانة

- الامتناع عن إصدار رقم في المناطق بلا بيانات كافية، بدل اختلاق تقدير.
- التنبؤ المستقبلي مقفول حتى تتوفر سلسلة شهرية منتظمة لستة أشهر على الأقل.
- الإيجار لا يُشتق أبدًا من سعر البيع بعائد مفترض؛ نطاقات الإيجار الاسترشادية موسومة بالمصدر والفترة.
- إحداثيات موقع العقار تُستخدم فقط لحساب القرب من المترو والمونوريل والقطار الخفيف والنيل والخدمات، ولا تدخل في رقم التقييم نفسه.
- كل رقم بمصدر وأساس وعينة وتاريخ، أو لا يظهر.

## المساعد الضريبي الموثق

يعمل المساعد الضريبي داخل المتصفح على قاعدة معرفة موثقة (`kb.js`، 20 مدخلًا منسوخة من قاعدة المعرفة الخلفية) مع حاسبات المنصة المنظمة، دون أي اتصال شبكي ودون إرسال السؤال لأي جهة. الأرقام تأتي فقط من مداخل قاعدة المعرفة أو الحاسبات، وكل إجابة تعرض مرجعها القانوني ومصدرها. إذا لم توجد إجابة موثقة كافية في قاعدة المعرفة، أو كان السؤال خارج النطاق، يمتنع المساعد صراحة ويحيل إلى الحاسبات المنظمة أو بوابة مصلحة الضرائب للممولين بدل اختلاق إجابة؛ وقانون 5 لسنة 2025 مغلق ولا يُقدَّم كفرصة مفتوحة. حد العرض التجريبي 5 أسئلة في اليوم في هذا المتصفح (عدّاد محلي في المتصفح؛ مسح بيانات المتصفح يعيد تعيينه، والفرض الخادمي يحتاج الخلفية غير المنشورة)، والإرشاد عام لا يغني عن مراجعة متخصص أو مصلحة الضرائب.

## البحث الآلي

بحث آلي كل 6 ساعات في طبقة الجمع الخلفية (المصادر الرسمية أولًا ثم غير الرسمية)، وكل عنصر جديد ينتظر مراجعة بشرية قبل النشر — لا يوجد نشر تلقائي. تعرض المنصة لقطة حالة مؤرخة صراحة (الحالة كما في 10 ديسمبر 2026: آخر تشغيل موثق رقم 44 انتهى 11:03 بتوقيت القاهرة بـ5 عناصر جديدة بانتظار المراجعة وعنصر مكرر واحد، وإجمالي المنتظر 114 عنصرًا)، ولا تدّعي أنها بث حي داخل الصفحة العامة.

## التشغيل محليًا

أي خادم ملفات ثابت يكفي، مثلًا:

```bash
python3 -m http.server 8000
```

ثم افتح `http://127.0.0.1:8000/index.html`.

## دليل الملفات

| الملف | الوصف |
|---|---|
| `index.html` | هيكل المنصة وأقسامها الخمسة عشر |
| `app.js` | منطق التقييم والضرائب والمؤشرات والترجمة لثماني لغات ولوحة تفسير التقييم |
| `bundle.js` | منطق الطبقة المميزة: مؤشر الثقة، الخريطة الحرارية، التقرير القابل للطباعة، عرض التنبيهات، الإيجار المقسم، والمساعد الضريبي الموثق |
| `data.json` | تجميعات الإعلانات والمؤشرات والتغطية الجغرافية وبيانات النقل والإيجار، ويضم كائن `bundle` الذي تعرضه `bundle.js` (التنبيهات، نقاط ومراكز الخدمات، الخريطة الحرارية، شرائح الإيجار، حالات الإجراءات) — بيانات التنبيهات نفسها في `data.json` لا في `bundle.js` |
| `kb.js` | قاعدة المعرفة الضريبية الموثقة (20 مدخلًا) التي يعمل عليها المساعد الضريبي داخل المتصفح |
| `model.json` | النموذج المدمج (أشجار HistGradientBoosting) وقياسات خطئه |
| `logo.jpg` | الشعار الرسمي للمنصة |
| `apply.js` | طبقة الحزم: مكتب الجهات الحكومية (تقييم فردي وجماعي)، الإيجار المستقل، المعايير المهنية FRA 191، مؤشر التجانس وتوسيع المماثلات، الأنواع الستة عشر |
| `gov-bulk.js` | محرك التقييم الجماعي CSV وقائمة المراجعة وسجل التدقيق (نفس منطق النموذج) |
| `known-value-test.html` | صفحة اختبار القيمة المعروفة (نموذج أولي للمرحلة الثانية) |
| `api-docs.html` | توثيق واجهات برمجة التطبيقات (نموذج أولي للمرحلة الثانية، لا شيء منشور) |
| `homogeneity-index.json` | مؤشر تجانس 176 منطقة |
| `poi_services.json` | خدمات قريبة (5,450 مكانًا) لعرض القرب فقط |

## الفريق والسياق

**فريق بوصلة القرار:**

- أحمد حسام الدين حسين — قائد الفريق، مهندس بيانات
- محمد عادل إسماعيل — محلل بيانات وذكاء اصطناعي
- يوسف عصام فتحي — محلل بيانات

المشروع معدّ لهاكاثون IMPACT للذكاء الاصطناعي في المالية العامة، الذي تنظمه وزارتا المالية والاتصالات وتكنولوجيا المعلومات مع ITIDA، والمسار الأساسي هو **RE-01: التقييم العقاري الذكي**، مع محورَي التيسيرات الضريبية وبوصلة القرار كوحدتين داعمتين مترابطتين.

## حدود معروفة

- فحوص على جهاز حقيقي لم تُستكمل بعد: سماع القراءة الصوتية، الإملاء الصوتي بالميكروفون، وملف PDF المحفوظ فعليًا من حوار الطباعة.
- بيانات ناقصة لا تتوفر علنًا: الصفقات المنفذة الرسمية، بيانات الإيجار الخام المرخصة، سجل أراضي الدولة على مستوى القطعة.
- النموذج يتنبأ بأسعار معروضة لا بقيم صفقات مؤكدة، وخطؤه عند حجب كمبوندات كاملة أعلى من التقسيم العشوائي كما هو معلن أعلاه.

## روابط رسمية

- وزارة المالية: https://mof.gov.eg
- مصلحة الضرائب المصرية: https://www.eta.gov.eg
- وزارة الاتصالات وتكنولوجيا المعلومات: https://mcit.gov.eg/
- بوابة مصلحة الضرائب للتقديم: https://ssp.eta.gov.eg/

---

# Real Estate Compass — بوصلة العقار

From data to vision .. and from vision to decision

**Live URL:** https://mohamedadel134200-oss.github.io/decision-compass/

A national real-estate and investment intelligence platform serving three connected axes under one roof:

1. **Smart Real-Estate Valuation** — innovative solutions for property valuation and price analysis
2. **Smart Tax-Facilitation Assistant** — serving taxpayers and investors and enabling them to benefit from tax-facilitation packages
3. **Decision Compass** — economic and financial reports and analytics supporting policymakers

## The four target entities

The Government Workbench serves four named entities: **Real Estate Taxation Authority (RTA / RETA)** (مصلحة الضرائب العقارية), **Egyptian Tax Authority (ETA)** (مصلحة الضرائب المصرية), **Recovered and Seized Assets Management Authority** (جهاز إدارة والتصرف في الأموال المستردة والمتحفظ عليها), and **General Authority for Government Services (GAGS)** (الهيئة العامة للخدمات الحكومية). Citizens use a public query interface running the same engine and are not a target beneficiary.

## The fifteen sections

Home, Government Workbench, Smart Real-Estate Valuation, Independent Monthly Rent, Smart Tax-Facilitation Assistant, Decision Compass, Creative Lab, Offerings & Housing, Procedures Office, Investor Pack, Land Protection, Coverage & Assets, Professional Standards, Methodology & Sources, My Account. Plus two linked pages: the known-value test and the API documentation.

## Architecture

This repository is the **public static demo**: HTML/CSS/JavaScript with `app.js`, `apply.js` (government workbench / rent / standards / homogeneity), `gov-bulk.js` (bulk valuation), `bundle.js` (heatmap / print / assistant layer), `kb.js`, `data.json`, `model.json`, `homogeneity-index.json` and `poi_services.json`, running a compact HistGradientBoosting model directly in the user's browser. There are no accounts, no fingerprint and no server storage in the demo, by design; your inputs never leave your browser.

Separate Python backend packages (FastAPI + SQLite) exist outside this repository — including accounts, login, fingerprint/passkey, the sale market, purchase requests and alerts — and are not published or deployed yet; they are not claimed here as working functions.

The interface runs in Arabic + 7 languages (English, Français, Русский, 中文, 日本語, 한국어, Deutsch), with night mode, font enlargement, reduced motion and read-aloud results where the browser supports them. Stated exception: the Government Workbench, independent Monthly Rent and Professional Standards sections are in Arabic/English and appear in English (with translated main headings and a disclosure in the chosen language) in the other six languages pending human translation review.

## Data

- **906 cleaned listings** at asking prices, from 1,000 raw rows, across **12 cities** and **4 portals**, covering **261 compounds**.
- Upper Egypt: **0 listings** in the current data, shown as an area without sufficient data rather than an invented number.
- Median price per m²: **EGP 69,260/m²** across all listings, and **EGP 62,575/m²** for the latest month (2026-11, n=538).
- The basis is always asking prices in listings, **not executed transaction prices**.

## Model performance

All errors are against asking prices, not executed sales:

| Model | MAPE random split | MAPE compound holdout | MdAPE random | MdAPE compound holdout |
|---|---|---|---|---|
| Browser compact (HistGradientBoosting) | 30.39% | 36.75% | 21.2% | 26.7% |
| Full Python ensemble | 28.80% | 37.16% | 21.29% | 23.87% |

A valuation shows a price range, comparables, a confidence indicator, and a "Why this number?" panel with approximate contributions computed by changing one factor at a time in the same model (not SHAP values; exact SHAP explanation belongs to the full Python model).

## Honesty rules

- Abstention instead of a number in areas without sufficient data.
- Future forecasting stays locked until a regular monthly series of at least six months exists.
- Rent is never derived from the sale price by an assumed yield; indicative rent zones are labelled by source and period.
- Property coordinates are used only to compute proximity to the metro, monorail, light rail, the Nile and services; they do not enter the valuation number itself.
- Every number carries a source, basis, sample and date — or it does not appear.

## Documented tax assistant

The tax assistant runs in the browser over a documented knowledge base (`kb.js`, 20 entries copied from the backend knowledge base) plus the platform's structured calculators, with no network call and no question sent anywhere. Figures come only from knowledge-base entries or the calculators, and every answer shows its legal reference and source. If no sufficiently documented answer exists in the knowledge base, or the question is out of scope, the assistant abstains explicitly and refers to the structured calculators or the Tax Authority taxpayer portal instead of inventing an answer; Law 5 of 2025 is closed and is never presented as an open opportunity. Demo cap: 5 questions per day in this browser (a browser-local counter; clearing browser data resets it, and server enforcement requires the undeployed backend), and the guidance is general and does not replace a specialist or the Tax Authority.

## Auto-collect

An automatic search runs every 6 hours in the backend collection layer (official sources first, then unofficial), and every new item waits for human review before publishing — there is no auto-publishing. The platform shows an explicitly dated status snapshot (as of 10 December 2026: latest verified run #44 finished at 11:03 Cairo time with 5 new items pending review and 1 duplicate; 114 items pending in total) and does not pretend to be a live feed inside the public page.

## Running locally

Any static file server works, for example:

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/index.html`.

## File guide

| File | Description |
|---|---|
| `index.html` | Platform structure and its fifteen sections |
| `app.js` | Valuation, tax and indicator logic, eight-language i18n, and the valuation explanation panel |
| `bundle.js` | Distinctive-layer logic: confidence indicator, heatmap, printable report, alerts rendering, segmented rent, and the documented tax assistant |
| `data.json` | Listing aggregates, indicators, geographic coverage, transport and rent data, plus the `bundle` object that `bundle.js` renders (alerts, service points and centres, heatmap, rent segments, procedure cases) — the alerts data itself lives in `data.json`, not in `bundle.js` |
| `kb.js` | Documented tax knowledge base (20 entries) behind the in-browser tax assistant |
| `model.json` | The compact model (HistGradientBoosting trees) and its error measurements |
| `logo.jpg` | The platform's official logo |
| `apply.js` | Bundle layer: Government Workbench (single + bulk valuation), independent rent, FRA 191 Professional Standards, homogeneity index and comparables expansion, sixteen property types |
| `gov-bulk.js` | Bulk CSV valuation engine, review queue and audit trail (same model logic) |
| `known-value-test.html` | Known-value test page (Phase 2 prototype) |
| `api-docs.html` | API documentation (Phase 2 prototype, nothing published) |
| `homogeneity-index.json` | Homogeneity index for 176 areas |
| `poi_services.json` | Nearby services (5,450 places), proximity display only |

## Team and context

**Decision Compass team (فريق بوصلة القرار):**

- Ahmed Hossam El Din Hussein — team leader, data engineer
- Mohamed Adel Ismail — data analyst and AI
- Youssef Essam Fathy — data analyst

The project is prepared for the IMPACT Hackathon for AI in public finance, run by Egypt's Ministries of Finance and Communications and Information Technology with ITIDA. The primary track is **RE-01: Smart Real-Estate Valuation**, with the tax-facilitation and Decision Compass axes as connected supporting modules.

## Known limits

- Real-device checks not yet completed: hearing read-aloud speech, microphone dictation, and actual saved PDF bytes from the print dialog.
- Missing data not publicly available: official executed transactions, licensed raw rent data, and a per-parcel state-land registry.
- The model predicts asking prices, not confirmed transaction values, and its compound-holdout error is higher than its random-split error, as disclosed above.

## Official links

- Ministry of Finance: https://mof.gov.eg
- Egyptian Tax Authority: https://www.eta.gov.eg
- Ministry of Communications and Information Technology: https://mcit.gov.eg/
- Tax Authority submission portal: https://ssp.eta.gov.eg/


## Worked example and rent segments (verified)

- Worked example: New Cairo apartment, 120 m², asking EGP 12,000,000 → estimate **EGP 5,686,502** (range 2,770,464–8,602,540; EGP 47,388/m²). Asking-price basis, not executed transactions.
- Rent segments: 92 of 107 segments are eligible and produce indicative figures labelled by tier (benchmark Tier A / citation-grade Tier B), source and period; 15 rows are always excluded and never shown as figures. Segment fields: location, rooms (`studio`, `1`, `2`, `3`, `4_plus`, `1-2`, `by_rooms`, `not_stated`), area band (`under_150_m2`, `150_249_m2`, `250_m2_plus`, `75_100_m2`, `by_area_band`, `not_stated`), furnished (`furnished`, `unfurnished`, `furnished_vs_unfurnished`, `not_stated`), with source/period/confidence labelled. Rent is never derived from sale price.
- Basis note: aggregates cover 910 listings across 471 aggregate rows; the model was trained on 906 cleaned listings (4-listing difference documented in `data.json` `basis_note`).

## مثال محسوب وشرائح الإيجار (موثق)

- مثال: شقة القاهرة الجديدة 120 م² بسعر مطلوب 12,000,000 جنيه ← التقدير **5,686,502 جنيه** (النطاق 2,770,464–8,602,540؛ 47,388 جنيه/م²). الأساس أسعار معروضة لا صفقات منفذة.
- شرائح الإيجار: 92 شريحة صالحة من أصل 107 تُنتج أرقامًا استرشادية موسومة بالدرجة (مرجعية أ/استشهادية ب) والمصدر والفترة؛ و15 صفًا مستبعدًا أبدًا ولا تظهر كأرقام. حقول الشريحة: الموقع، الغرف (`studio`، `1`، `2`، `3`، `4_plus`، `1-2`، `by_rooms`، `not_stated`)، نطاق المساحة (`under_150_m2`، `150_249_m2`، `250_m2_plus`، `75_100_m2`، `by_area_band`، `not_stated`)، التأثيث (`furnished`، `unfurnished`، `furnished_vs_unfurnished`، `not_stated`)، مع وسم المصدر والفترة والثقة. الإيجار لا يُشتق أبدًا من سعر البيع.
- ملاحظة الأساس: التجميعات تغطي 910 إعلانات في 471 صف تجميع؛ والنموذج مدرّب على 906 إعلانات منظفة (فرق 4 إعلانات موثق في `basis_note` داخل `data.json`).


## ملاحظة المراحل والأقسام الحكومية

ملاحظة المراحل: نسخة العرض هذه — بما فيها الأطلس والخريطة الحرارية — نموذج أولي عامل يوضح مخرجات مرحلة تطوير الحلول (المرحلة الثانية، 10 يناير – 4 فبراير 2027)؛ أما مخرج المرحلة الأولى فهو المقترح الفني المتكامل وتصور الحل فقط. وواجهات `/api/v1` في الحزم الخلفية جزء من مخرجات المرحلة الثانية نفسها، وليست منشورة بعد.

مكتب الجهات الحكومية — قسم حكومي أولًا يبدأ باختيار الجهة (بلاطات الجهات الأربع مع مثال عملي موجَّه لكل جهة): تقييم فردي (نموذج فارغ عند الفتح) وتقييم جماعي CSV باختيار جهة، وقائمة مراجعة تحفظ الصفوف الفردية عند تشغيل جماعي جديد، وتصدير يحمل الجهة والمشغّل ووقت التشغيل بتوقيت القاهرة والملف والمصدر، وسجل تدقيق عربي التسميات قابل للتصفية؛ والمواطن واجهة استعلام عامة. النطاقات المستعادة من نتائج محفوظة (أ/ب أو قائمة مراجعة) تُعاد حسابها دائمًا من التقدير (±51.28%) ولا تُوثق كما خُزّنت، ومقدّر الأثر يرفض المدخلات غير المرتبة/المستحيلة بحالة غير صالحة ظاهرة بلا نطاق قابل للاستشهاد. ويضم العرض أيضًا قسم إيجار شهري مستقلًا، وصفحة المعايير المهنية (قرار الرقابة المالية 191 لسنة 2026 كإطار عام)، ومؤشر تجانس المناطق في الأطلس، وقاعدة توسيع المماثلات (N=20)، وأنواع العقارات الستة عشر (الصناعي والفندقي حالتا لا-بيانات)، وصفحة اختبار القيمة المعروفة (`known-value-test.html`)، وتوثيق واجهات برمجة التطبيقات (`api-docs.html`) — وكلها نماذج أولية للمرحلة الثانية، لا مخرجات مرحلة أولى. عدد الأقسام 15 قسمًا. التغطية الجغرافية: 27 محافظة و321 مدينة و224 حيًا و9,007 قرية.

## Phase note and government sections

Phase note: this demo — including the atlas and the heatmap — is a working prototype illustrating the outputs of the solution-development phase (Phase 2, 10 January – 4 February 2027); the Phase 1 output is the integrated technical proposal and solution vision only. The `/api/v1` interfaces in the backend packages belong to the same Phase 2 outputs and are not published yet.

Engine reference (official): the published browser engine (`browser_published`) is the official valuation reference for display; its model version and MAPE are read from `model.json` at display time on the platform (engine label in the hero and valuation sections), never hand-written here. Backend/Space/Python-demo figures are different engines, labelled with their engine, and are not this reference. This static platform is not connected to a server (غير متصل بالخادم); the connection design is disabled by default. Government first: the solution is for government entities; citizens use a public indicative query only.

Government Workbench — a government-first section starting with entity choice (four entity tiles, each with a guided practical example): single valuation (blank form on open), bulk CSV valuation with an entity selector, a review queue that preserves queued single rows across bulk runs, export carrying entity/operator/Cairo run time/file/source, and a filterable audit trail with Arabic labels; citizens use a public query interface. Ranges restored from saved results (A/B or review queue) are always recomputed from the estimate (±51.28%), never trusted as stored, and the impact estimator rejects unordered/impossible inputs with a visible invalid state and no citable range. The demo also includes an independent monthly-rent section, a Professional Standards page (FRA Decision 191/2026 as a general framework), the homogeneity index in the atlas, the comparables expansion rule (N=20), the sixteen property types (industrial and hotel as honest no-data types), a known-value test page (`known-value-test.html`) and API documentation (`api-docs.html`) — all Phase 2 prototypes, not Phase 1 deliverables. The platform has 15 sections. Geographic coverage: 27 governorates, 321 cities, 224 districts and 9,007 villages.
