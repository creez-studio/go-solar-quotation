/* Auto translation: 1) built-in solar glossary  2) Chrome's on-device translator, if installed  3) MyMemory (free online service) */
const Translate = (() => {
  const G = { "solar panel": "لوح شمسي", "solar panels": "ألواح شمسية", "hybrid inverter": "عاكس هجين", "inverter": "عاكس", "battery": "بطارية", "lithium battery": "بطارية ليثيوم", "mounting structure": "هيكل التثبيت", "concrete foundation": "قاعدة خرسانية", "installation": "التركيب",
    "installation and commissioning": "التركيب والتشغيل", "installation, testing and commissioning": "التركيب والاختبار والتشغيل", "energy meter": "عداد الطاقة", "ac cable": "كابل AC", "dc cable": "كابل DC", "cables": "كابلات", "cable tray": "حامل كابلات", "conduit": "مجاري كابلات", "breaker": "قاطع كهربائي", "breakers": "قواطع كهربائية",
    "earthing": "التأريض", "earthing and lightning protection": "التأريض والحماية من الصواعق", "lightning arrester": "مانع صواعق", "transportation": "النقل", "transport": "النقل", "maintenance": "الصيانة", "annual maintenance": "الصيانة السنوية", "panel cleaning": "تنظيف الألواح", "site survey": "معاينة الموقع", "generator": "مولد كهربائي", "crane": "رافعة",
    "ac combiner": "صندوق تجميع AC", "dc combiner": "صندوق تجميع DC", "price quotation": "عرض أسعار", "bill of materials": "قائمة المواد", "technical specifications": "المواصفات الفنية", "project proposal": "عرض مشروع", "riyadh": "الرياض", "jeddah": "جدة", "dammam": "الدمام", "makkah": "مكة المكرمة", "madinah": "المدينة المنورة", "riyadh, saudi arabia": "الرياض، المملكة العربية السعودية", "al rajhi bank": "مصرف الراجحي", "go solar": "جو سولار" };
  const R = Object.fromEntries(Object.entries(G).map(([a, b]) => [b, a[0].toUpperCase() + a.slice(1)]));
  const cache = new Map(), local = {};
  const device = async (from, to) => { if (!("Translator" in self)) return null; const k = from + to; if (k in local) return local[k];
    const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error("slow")), ms))]);
    try { local[k] = await soon(Translator.availability({ sourceLanguage: from, targetLanguage: to }), 1200) === "available" ? await soon(Translator.create({ sourceLanguage: from, targetLanguage: to }), 4000) : null; } catch { local[k] = null; } return local[k]; };
  const online = async (t, from, to) => { const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${from}%7C${to}`, { signal: AbortSignal.timeout(12000), referrerPolicy: "no-referrer" }), j = await r.json();
    if (!r.ok || +j.responseStatus !== 200 || j.quotaFinished) throw Error("unavailable"); const d = document.createElement("textarea"); d.innerHTML = j.responseData.translatedText; return d.value; };
  const parts = t => { const o = []; let c = ""; for (const w of t.split(/(?<=[.!?؟،,;]\s)|(?<=\s)/)) { if ((c + w).length > 450) { o.push(c); c = ""; } c += w; } return o.concat(c).filter(x => x.trim()); };
  return async (text, from, to) => { const t = text.trim(); if (!t) return ""; const g = from === "en" ? G[t.toLowerCase()] : R[t]; if (g) return g;
    if (/^[\d\s.,×x%+\-/]+$/.test(t)) return t; const k = from + t; if (cache.has(k)) return cache.get(k);
    const d = await device(from, to), out = d ? await d.translate(t) : (await Promise.all(parts(t).map(p => online(p, from, to)))).join(" "); cache.set(k, out); return out; };
})();
