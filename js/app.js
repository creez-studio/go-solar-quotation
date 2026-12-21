(() => {
  const $ = s => document.querySelector(s), form = $("#form"), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const get = (o, p) => p.split(".").reduce((a, k) => a?.[k], o), set = (o, p, v) => { const k = p.split("."), l = k.pop(); get(o, k.join(".") || "")[l] = v; };
  const mk = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "list" ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
  let D, id, timer, saveTimer;

  /* ---------- saved in this browser ---------- */
  const db = new Promise((ok, no) => { const r = indexedDB.open("go-solar-quotes", 1); r.onupgradeneeded = () => r.result.createObjectStore("q"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const store = async (mode, f) => { const s = (await db).transaction("q", mode).objectStore("q"); return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const all = async () => { const [k, v] = await Promise.all([store("readonly", s => s.getAllKeys()), store("readonly", s => s.getAll())]); return k.map((x, i) => [x, v[i]]); };
  const label = d => `${d.q.no} · ${d.q.client.en}`;
  async function persist() { clearTimeout(saveTimer); saveTimer = null; const k = id, v = structuredClone(D); try { await store("readwrite", s => s.put(v, k)); $("#saved").textContent = "Saved in this browser"; const o = [...$("#pick").options].find(o => o.value === k); if (o) o.textContent = label(v); } catch { $("#saved").textContent = "Could not save. Use Save file."; } }
  /* keep only the fields we know, in the types we expect */
  const clean = (v, m) => Array.isArray(m) ? (Array.isArray(v) ? v.map(x => clean(x, m[0] ?? "")) : m) : m && typeof m === "object" ? Object.fromEntries(Object.keys(m).map(k => [k, clean(v?.[k], m[k])])) : typeof m === "number" ? (isFinite(v) && v !== "" && v != null ? +v : v === "" ? 0 : m) : typeof m === "boolean" ? (typeof v === "boolean" ? v : m) : typeof v === "string" || typeof v === "number" ? String(v) : m;
  /* finish translations that were interrupted, also in sections that are closed */
  function resume(o, d = D) { if (!o || typeof o !== "object") return; if ("en" in o && "ar" in o) { const f = o.p, t = o[f]; if (f && !o.m) Translate(t, f, f === "ar" ? "en" : "ar").then(r => { if (D === d && o.p === f && o[f] === t) { o[f === "ar" ? "en" : "ar"] = r; o.p = ""; changed(); } }).catch(() => {}); } else Object.values(o).forEach(x => resume(x, d)); }
  /* older quotations: find Arabic that was never filled in, or that still belongs to the starting text */
  const first = new Map(); (function walk(o) { if (!o || typeof o !== "object") return; if ("en" in o && "ar" in o) first.set(o.ar, o.en); else Object.values(o).forEach(walk); })(DEFAULT());
  const upgrade = o => { if (!o || typeof o !== "object") return o; if ("en" in o && "ar" in o) { if (o.p === undefined && !o.m) { if (o.en && (!o.ar || (first.has(o.ar) && first.get(o.ar) !== o.en))) o.p = "en"; else if (o.ar && !o.en) o.p = "ar"; } } else Object.values(o).forEach(upgrade); return o; };
  /* quotations made before the company name was added: fill in the email and CR number if they were empty */
  const company = d => { const c = d?.co; if (c && !c.name) { const n = DEFAULT().co; if (!c.mail || /yourdomain/.test(c.mail)) c.mail = n.mail; if (!c.cr || /XXX/.test(c.cr)) c.cr = n.cr; } return d; };
  async function load(k) { if (saveTimer) await persist(); id = k; D = clean(upgrade(company(await store("readonly", s => s.get(k)))), DEFAULT()); localStorage.goSolarLast = k; await picker(); build(); await draw(); resume(D); }
  async function add(d) { if (saveTimer) await persist(); const k = uid(); await store("readwrite", s => s.put(d, k)); await load(k); }
  async function picker() { const p = $("#pick"); p.replaceChildren(...(await all()).map(([k, v]) => mk("option", { value: k, textContent: label(v), selected: k === id }))); }
  async function nextNo() { const y = new Date().getFullYear(), n = (await all()).map(([, v]) => +(v.q.no.match(/(\d+)$/)?.[1] || 0)); return `GS-${y}-${String(Math.max(0, ...n) + 1).padStart(3, "0")}`; }

  /* ---------- preview ---------- */
  async function draw() {
    await Promise.all(["400 12px Alexandria", "600 12px Alexandria", "700 12px Alexandria", ...["400", "500", "600"].map(w => w + ' 12px "IBM Plex Sans Arabic"')].flatMap(f => [document.fonts.load(f, "Aa"), document.fonts.load(f, "سا")])).catch(() => {});
    const top = $("#view").scrollTop, p = Layout.render(D, $("#measure")); $("#pages").replaceChildren(...p); $("#view").scrollTop = top; $("#count").textContent = `${p.length} pages, A4`; fitView(); side();
  }
  const changed = () => { $("#saved").textContent = "Saving…"; clearTimeout(timer); timer = setTimeout(draw, 200); clearTimeout(saveTimer); saveTimer = setTimeout(persist, 600); };
  const fitView = () => { const w = $("#view").clientWidth - (innerWidth <= 900 ? 24 : 36); if (w > 0) $("#pages").style.zoom = Math.min(1.15, w / 794); };
  function side() {
    const t = Layout.totals(D), m = Layout.money, s = form.querySelector(".sum2"); if (s) s.replaceChildren(...[["Total", t.sub], ["Discount", t.disc], [`VAT ${D.price.vat}%`, t.vat]].flatMap(([a, b]) => [mk("span", { textContent: a }), mk("span", { textContent: m(b) })]), mk("span", { textContent: "Net (SAR)" }), mk("b", { textContent: m(t.net) }));
    form.querySelectorAll("[data-line]").forEach(e => { const i = D.price.items[+e.dataset.line]; e.textContent = i ? `SAR ${m(i.q * i.p)}` : ""; });
    const need = [["Customer name", D.q.client.en === "Client Name"], ["Phone", /XXX/.test(D.co.phone + D.co.phone2)], ["Email", /yourdomain/.test(D.co.mail)], ["VAT number", /XXX/.test(D.co.vat)], ["CR number", /XXX/.test(D.co.cr)], ["Bank and IBAN", /XX/.test(D.co.iban) || D.co.bank.en === "Bank Name"]].filter(x => x[1]).map(x => x[0]);
    const pct = D.pay.stages.reduce((a, x) => a + (+x.p || 0), 0), n = []; if (need.length) n.push("Still to fill in: " + need.join(", ") + "."); if (D.show.pay && pct !== 100) n.push(`Payment stages add up to ${pct}%, not 100%.`);
    form.querySelector(".todo").replaceChildren(...n.map(x => mk("div", { textContent: x })));
  }

  /* ---------- fields ---------- */
  function input(path, type) {
    const e = mk(type === "area" ? "textarea" : "input", type === "area" ? { rows: 2 } : { type: type === "num" ? "number" : type === "date" ? "date" : "text" });
    if (type === "num") { e.min = 0; e.step = "any"; } e.id = "f-" + path; e.value = get(D, path); e.oninput = () => { set(D, path, type === "num" ? Math.max(0, +e.value || 0) : e.value); changed(); }; return e;
  }
  /* English and Arabic pair. Typing in one side fills the other, unless you wrote the other side yourself. */
  function pair(path) {
    const v = get(D, path), box = mk("div", { className: "tt" }), st = mk("div", { className: "st" }), en = mk("textarea", { rows: 1, value: v.en, id: "f-" + path }), ar = mk("textarea", { rows: 1, value: v.ar, dir: "rtl", lang: "ar" }); ar.setAttribute("aria-label", "Arabic"); let run = 0, wait;
    const again = mk("button", { type: "button", textContent: "Translate again" });
    const note = (t, bad) => st.replaceChildren(mk("span", { textContent: t, className: bad ? "bad" : "" }), again);
    const failed = (e, to) => note(e.message === "limit" ? `Today's free translation limit is used up. Type the ${to === "ar" ? "Arabic" : "English"} yourself.` : `Could not translate now. Press Translate again, or type the ${to === "ar" ? "Arabic" : "English"} yourself.`, true);
    const go = async (from, to, clicked) => { clearTimeout(wait); wait = 0; const n = ++run, text = v[from], dst = from === "en" ? ar : en; const done = r => { dst.value = v[to] = r; v.p = ""; note(r ? "Translated automatically. Please check." : ""); changed(); };
      const quick = Translate.known(text.trim(), from); if (quick !== undefined) return done(quick); note("Translating…");
      try { const r = await Translate(text, from, to, clicked); if (n === run) done(r); } catch (e) { if (n === run) failed(e, to); } };
    const later = (a, b) => { clearTimeout(wait); run++; v.p = a; note("Translating…"); wait = setTimeout(() => go(a, b), Translate.known(v[a].trim(), a) !== undefined ? 0 : 450); };
    en.oninput = () => { v.en = en.value; v.src = "en"; changed(); if (v.m && v.ar.trim()) note("Arabic was edited by you, so it was kept. Press Translate again to replace it."); else { v.m = false; later("en", "ar"); } };
    ar.oninput = () => { v.ar = ar.value; changed(); if (!v.en.trim() || v.src === "ar") { v.src = "ar"; later("ar", "en"); } else { clearTimeout(wait); wait = 0; run++; v.p = ""; v.m = !!ar.value.trim(); note(v.m ? "Arabic edited by you." : ""); } };
    en.onblur = ar.onblur = () => { if (wait) v.src === "ar" ? go("ar", "en") : go("en", "ar"); };
    again.onclick = () => { v.m = false; v.src === "ar" ? go("ar", "en", true) : go("en", "ar", true); };
    if (v.p) queueMicrotask(() => go(v.p, v.p === "ar" ? "en" : "ar"));
    note(v.m ? "Arabic edited by you." : ""); box.append(en, ar, st); return box;
  }
  const field = (path, name, type, span = "") => mk("div", { className: "f " + span }, mk("label", { textContent: name, htmlFor: "f-" + path }), type === "T" ? pair(path) : type === "img" ? picture(path) : input(path, type));
  function picture(path) {
    const im = mk("img", { src: Layout.src(get(D, path)), alt: "" }), f = mk("input", { type: "file", accept: "image/*", hidden: true }), b = mk("button", { type: "button", textContent: "Change photo", onclick: () => f.click() });
    f.onchange = async () => { try { const bmp = await createImageBitmap(f.files[0]), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = mk("canvas", { width: bmp.width * k, height: bmp.height * k }); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); const u = c.toDataURL("image/jpeg", .86); set(D, path, u); im.src = u; changed(); } catch { b.textContent = "That file is not a photo. Try another"; } f.value = ""; };
    return mk("div", { className: "pic" }, im, b, f);
  }
  function list(path, name, cols, blank) {
    const box = mk("div", { className: "list" });
    const fill = focus => { const a = get(D, path); box.replaceChildren(mk("div", { className: "lb", textContent: name }), ...a.map((_, i) => {
      const act = (t, l, fn, off) => mk("button", { type: "button", textContent: t, title: l, ariaLabel: `${l} ${i + 1}`, disabled: off, onclick: () => { fn(); fill(); changed(); } });
      return mk("div", { className: "row" }, mk("div", { className: "top" }, mk("span", { textContent: i + 1 }), act("↑", "Move up", () => a.splice(i - 1, 0, a.splice(i, 1)[0]), !i), act("↓", "Move down", () => a.splice(i + 1, 0, a.splice(i, 1)[0]), i === a.length - 1), act("Remove", "Remove", () => a.splice(i, 1))),
        mk("div", { className: "cols" }, ...cols.map(([k, n, t, s]) => t === "line" ? mk("div", { className: "f s2" }, mk("div", { className: "lb", textContent: n }), mk("div", { className: "tot", "data-line": i })) : field(`${path}.${i}.${k}`, n, t, s))));
    }), mk("button", { type: "button", textContent: "Add " + name.toLowerCase().replace(/s$/, ""), onclick: () => { a.push(structuredClone(blank)); fill(true); changed(); } })); if (focus) box.querySelector(".row:last-of-type :is(input,textarea)")?.focus(); };
    fill(); return box;
  }
  const AB = (a, b, tb = "area") => [["a", a, "text"], ["b", b, tb]], ab = { a: "", b: "" }, abc = { a: "", b: "", c: "" };
  const SECTIONS = [
    ["cover", "Customer and front page", () => [field("q.client", "Customer name", "T"), field("q.clientVat", "Customer VAT number", "text"), field("q.no", "Quotation number", "text"), field("q.date", "Date", "date"), field("q.valid", "Valid for (days)", "num"), field("q.head", "Main heading", "T"), field("q.sub", "System description", "area"), list("cover", "Front page details", AB("Label", "Value"), ab), field("img.cover", "Front page photo", "img")]],
    ["co", "Company and bank details", () => [field("co.name", "Company name", "T"), field("co.cr", "CR number", "text"), field("co.phone", "Phone", "text"), field("co.phone2", "Second phone", "text"), field("co.mail", "Email", "text"), field("co.addr", "Address (front page)", "area"), field("co.city", "City", "T"), field("co.vat", "VAT number", "text"), field("co.bank", "Bank", "T"), field("co.acc", "Account name", "T"), field("co.iban", "IBAN", "text")]],
    ["price", "Price quotation", () => [list("price.items", "Items", [["d", "Description", "T"], ["q", "Quantity", "num", "s2"], ["p", "Price (SAR)", "num", "s2"], ["_", "Line total", "line"]], { d: T("", ""), q: 1, p: 0 }), field("price.discount", "Discount (SAR)", "num"), field("price.vat", "VAT (%)", "num"), mk("div", { className: "sum2" })]],
    ["bom", "Bill of materials", () => [list("bom.rows", "Materials", [["d", "Product", "T"], ["s", "Specification", "area"], ["q", "Quantity", "text"]], { d: T("", ""), s: "", q: "" })]],
    ["spec", "Technical specifications", () => [mk("p", { className: "hint", textContent: "Write one specification on each line, as Name: Value." }), list("spec.groups", "Equipment groups", [["a", "Heading", "text"], ["b", "Model", "text"], ["rows", "Specifications", "area"]], { a: "", b: "", rows: "" }), field("spec.note", "Note", "area")]],
    ["why", "Why Go Solar", () => [field("why.lead", "Opening line", "area"), field("why.body", "Text", "area"), list("why.points", "Highlights", AB("Heading", "Text"), ab), field("img.why", "Photo", "img")]],
    ["over", "Project overview", () => [field("over.subj", "Subject", "area"), field("over.body", "Letter", "area"), list("over.steps", "Steps", AB("Heading", "Text"), ab), field("img.over", "Photo", "img")]],
    ["sched", "Schedule and customer form", () => [list("sched.stages", "Work stages", [["a", "Duration", "text"], ["b", "Stage", "text"], ["c", "Note", "text"]], abc), list("sched.glance", "System facts", AB("Label", "Value"), ab), list("sched.form", "Customer fields", AB("Label", "Value"), ab)]],
    ["hyb", "How the system works", () => [field("hyb.lead", "Opening line", "area"), list("hyb.modes", "Situations", [["a", "When", "text"], ["b", "What powers the site", "area"], ["c", "What happens to the rest", "area"]], abc), list("hyb.parts", "Parts", AB("Heading", "Text"), ab)]],
    ["pay", "Payment and service", () => [list("pay.stages", "Payment stages", [["p", "Percent", "num", "s2"], ["a", "When", "text"]], { p: 0, a: "" }), list("pay.plan", "Service periods", AB("Period", "Text"), ab), field("pay.care", "Panel care tips, one on each line", "area"), field("img.pay", "Photo", "img")]],
    ["war", "Warranty and terms", () => [list("war.rows", "Warranties", [["a", "Period", "text"], ["b", "Covers", "text"], ["c", "Text", "area"]], abc), field("war.terms", "Terms, one on each line", "area")]]
  ];
  function build() {
    const open = new Set([...form.querySelectorAll("details[open]")].map(d => d.dataset.id)); if (!form.children.length) open.add("cover");
    form.replaceChildren(mk("div", { className: "todo" }), ...SECTIONS.map(([k, name, body]) => {
      const s = mk("summary", {}, name), d = mk("details", { open: open.has(k), "data-id": k }, s); let done = false;
      const fill = () => { if (done) return; done = true; if (D[k]?.title) d.append(field(k + ".title", "Page title", "T")); d.append(...body()); side(); };
      if (k in D.show) { const c = mk("input", { type: "checkbox", checked: D.show[k], onchange: () => { D.show[k] = c.checked; changed(); } }); const l = mk("label", { className: "sw", onclick: e => e.stopPropagation() }, c, "Show page"); s.append(l); }
      d.ontoggle = () => { if (d.open) { fill(); if (d.dataset.q) delete d.dataset.q; else document.querySelector(`#pages [data-sec="${k === "co" ? "cover" : k}"]`)?.scrollIntoView({ block: "start" }); } }; if (d.open) { d.dataset.q = 1; queueMicrotask(fill); } return d;
    }));
  }

  /* ---------- buttons ---------- */
  const safe = s => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60), fileName = () => `Go-Solar-${safe(D.q.no)}-${safe(D.q.client.en)}`;
  $("#pick").onchange = e => load(e.target.value);
  $("#new").onclick = async () => { const d = DEFAULT(); d.co = structuredClone(D.co); d.q.no = await nextNo(); await add(d); };
  $("#copy").onclick = async () => { const d = structuredClone(D); d.q.no = await nextNo(); await add(d); };
  $("#del").onclick = () => { const a = $("#ask"); a.querySelector("p").textContent = `Delete ${label(D)}? This cannot be undone.`; a.showModal(); };
  $("#ask").querySelectorAll("button").forEach(b => b.onclick = async () => { $("#ask").close(); if (b.value !== "yes") return; clearTimeout(saveTimer); saveTimer = null; clearTimeout(timer); await store("readwrite", s => s.delete(id)); const r = await all(); r.length ? load(r[0][0]) : add(DEFAULT()); });
  $("#save").onclick = () => { const a = mk("a", { href: URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: "application/json" })), download: fileName() + ".json" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $("#open").onclick = () => $("#file").click();
  $("#file").onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j?.q || !j?.price) throw 0; await add(clean(company(j), DEFAULT())); } catch { $("#saved").textContent = "That is not a Go Solar quotation file."; } e.target.value = ""; };
  async function exportPdf() { clearTimeout(timer); await draw(); await Promise.all([...document.querySelectorAll("#pages img")].map(i => i.decode().catch(() => {}))); const t = document.title; document.title = fileName(); addEventListener("afterprint", () => document.title = t, { once: true }); print(); }
  $("#pdf").onclick = exportPdf;
  addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") { e.preventDefault(); exportPdf(); } });
  $("#pages").onclick = e => { if (innerWidth <= 900) return; const k = e.target.closest(".page")?.dataset.sec, d = form.querySelector(`details[data-id="${k}"]`); if (!d) return; if (!d.open) { d.dataset.q = 1; d.open = true; } document.body.classList.remove("v"); tabs(); d.scrollIntoView({ block: "start" }); };
  const tabs = () => $("#tabs").querySelectorAll("button").forEach(b => b.ariaPressed = String((b.dataset.v === "view") === document.body.classList.contains("v")));
  $("#tabs").onclick = e => { if (e.target.dataset.v) { document.body.classList.toggle("v", e.target.dataset.v === "view"); tabs(); fitView(); } };
  const menu = on => { $("#acts").classList.toggle("on", on); $("#more").ariaExpanded = String($("#acts").classList.contains("on")); };
  $("#more").onclick = e => { e.stopPropagation(); menu(); }; addEventListener("click", () => menu(false)); addEventListener("keydown", e => e.key === "Escape" && menu(false));
  form.onsubmit = e => e.preventDefault(); addEventListener("resize", fitView); addEventListener("pagehide", () => saveTimer && persist());
  addEventListener("wheel", e => { if (document.activeElement?.type === "number" && e.target === document.activeElement) document.activeElement.blur(); }, { passive: true });

  (async () => { const r = await all(), last = localStorage.goSolarLast; r.length ? await load(r.some(x => x[0] === last) ? last : r[0][0]) : await add(DEFAULT()); })();
})();
