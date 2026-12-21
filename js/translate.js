/* Auto translation: 1) built-in solar words and remembered translations  2) MyMemory (free online service)  3) Chrome's own translator as a spare */
const Translate = (() => {
  const G = { "solar panel": "لوح شمسي", "solar panels": "ألواح شمسية", "hybrid inverter": "عاكس هجين", "inverter": "عاكس", "battery": "بطارية", "lithium battery": "بطارية ليثيوم", "mounting structure": "هيكل التثبيت", "concrete foundation": "قاعدة خرسانية", "installation": "التركيب",
    "installation and commissioning": "التركيب والتشغيل", "installation, testing and commissioning": "التركيب والاختبار والتشغيل", "energy meter": "عداد الطاقة", "ac cable": "كابل AC", "dc cable": "كابل DC", "cables": "كابلات", "cable tray": "حامل كابلات", "conduit": "مجاري كابلات", "breaker": "قاطع كهربائي", "breakers": "قواطع كهربائية",
    "earthing": "التأريض", "earthing and lightning protection": "التأريض والحماية من الصواعق", "lightning arrester": "مانع صواعق", "transportation": "النقل", "transport": "النقل", "maintenance": "الصيانة", "annual maintenance": "الصيانة السنوية", "panel cleaning": "تنظيف الألواح", "site survey": "معاينة الموقع", "generator": "مولد كهربائي", "crane": "رافعة",
    "ac combiner": "صندوق تجميع AC", "dc combiner": "صندوق تجميع DC", "price quotation": "عرض أسعار", "bill of materials": "قائمة المواد", "technical specifications": "المواصفات الفنية", "project proposal": "عرض مشروع", "riyadh": "الرياض", "jeddah": "جدة", "dammam": "الدمام", "makkah": "مكة المكرمة", "madinah": "المدينة المنورة", "riyadh, saudi arabia": "الرياض، المملكة العربية السعودية", "al rajhi bank": "مصرف الراجحي", "go solar": "جو سولار" };
  const R = Object.fromEntries(Object.entries(G).map(([a, b]) => [b, a[0].toUpperCase() + a.slice(1)]));
  /* finished translations are remembered in this browser, so they come back at once and save the daily limit */
  let saved = {}; try { saved = JSON.parse(localStorage.goSolarWords || "{}"); } catch {}
  const cache = new Map(Object.entries(saved)), keep = (k, v) => { cache.set(k, v); try { localStorage.goSolarWords = JSON.stringify(Object.fromEntries([...cache].slice(-600))); } catch {} };
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error("slow")), ms))]);
  /* Chrome's own translator is only a spare, for when the online service fails */
  const device = async (t, from, to, clicked) => { if (!("Translator" in self)) throw Error("none"); const o = { sourceLanguage: from, targetLanguage: to }, a = await within(Translator.availability(o), 1500);
    if (a !== "available" && !(clicked && a === "downloadable")) throw Error("none"); return within(Translator.create(o).then(x => x.translate(t)), clicked ? 90000 : 6000); };
  const online = async (t, from, to) => { const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${from}%7C${to}`, { signal: AbortSignal.timeout(6000), referrerPolicy: "no-referrer" }), j = await r.json();
    if (!r.ok || +j.responseStatus !== 200 || j.quotaFinished) throw Error(r.status === 429 || j.quotaFinished ? "limit" : "unavailable"); const d = document.createElement("textarea"); d.innerHTML = j.responseData.translatedText; return d.value; };
  const twice = (...a) => online(...a).catch(e => { if (e.message === "limit") throw e; return online(...a); });
  const parts = t => { const o = []; let c = ""; for (const w of t.split(/(?<=\s)/)) { if ((c + w).length > 450) { o.push(c); c = ""; } c += w; } return o.concat(c).filter(x => x.trim()); };
  const busy = new Map();
  const known = (t, from) => { const g = from === "en" ? G[t.toLowerCase()] : R[t]; return g ?? (/^[\d\s.,×x%+\-/]*$/.test(t) ? t : cache.get(from + t)); };
  const run = async (text, from, to, clicked) => { const t = text.trim(), k = from + t, g = known(t, from); if (g !== undefined) return g; if (busy.has(k)) return busy.get(k);
    const job = Promise.all(parts(t).map(p => twice(p, from, to))).then(x => x.join(" ")).catch(e => device(t, from, to, clicked).catch(() => { throw e; })).then(v => { keep(k, v); return v; }).finally(() => busy.delete(k)); busy.set(k, job); return job; };
  run.known = known; return run;
})();
