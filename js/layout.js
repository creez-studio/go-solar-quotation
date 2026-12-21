/* Turns the quotation data into fixed A4 pages. Content that does not fit moves to a new page;
   a page is only created when there is something to put on it. */
const Layout = (() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const el = h => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const money = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  const cents = v => Math.round((+v || 0) * 100) / 100;
  const src = s => /^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+|img\/[\w.-]+)$/.test(s || "") ? s : "";
  const totals = d => { const sub = cents(d.price.items.reduce((s, i) => s + cents((+i.q || 0) * (+i.p || 0)), 0)), disc = Math.min(sub, Math.max(0, cents(d.price.discount))), vat = cents((sub - disc) * (+d.price.vat || 0) / 100); return { sub, disc, vat, net: cents(sub - disc + vat) }; };
  const date = s => { const x = new Date(s + "T00:00"); return isNaN(x) ? "" : x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };

  let root, pages;
  const fits = p => { const m = p.main, k = m.lastElementChild; return !k || k.getBoundingClientRect().bottom <= m.getBoundingClientRect().bottom + .5; };
  function newPage(sec, cont) {
    const d = sec.d, e = el(`<section class="page" data-sec="${sec.id}"><div class="hd"><img src="img/logo.svg" alt="Go Solar"><div class="ref">${d.co.cr ? `<b>CR no. ${esc(d.co.cr)}</b>` : ""}<span>Quotation ${esc(d.q.no)}</span></div></div>
      <div class="ttl"><h2>${esc(sec.t.en)}${cont ? ' <small>continued</small>' : ""}</h2><h2 class="ar" dir="rtl">${esc(sec.t.ar)}${cont ? " <small>تابع</small>" : ""}</h2></div><div class="main"></div>
      <div class="ft"><span>${esc(d.co.phone)}</span><span>${esc(d.co.mail)}</span><span>${esc(d.co.city.en)}</span><b></b></div></section>`);
    e.main = e.querySelector(".main"); root.append(e); pages.push(e); return e;
  }
  /* cut text so the first part fits, return the rest */
  function cutText(p, node) {
    const words = node.textContent.split(/(\s+)/); let lo = 0, hi = words.length;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; node.textContent = words.slice(0, m).join(""); fits(p) ? lo = m : hi = m - 1; }
    node.textContent = words.slice(0, lo).join("").trimEnd(); return words.slice(lo).join("").trimStart();
  }
  function longest(n) { let best = null; const w = document.createTreeWalker(n, 4); while (w.nextNode()) if (!best || w.currentNode.length > best.length) best = w.currentNode; return best; }
  function flow(sec) {
    let p = newPage(sec, false); const q = [...sec.blocks]; let guard = 0;
    /* start a new page, taking along any headings left at the bottom of this one */
    const turn = () => { const carry = []; while (p.main.lastElementChild?.classList.contains("h")) carry.unshift(p.main.lastElementChild), p.main.lastElementChild.remove(); if (p.main.children.length) p = newPage(sec, true); carry.forEach(c => p.main.append(c)); };
    const alone = b => [...p.main.children].every(c => c === b || c.classList.contains("h"));
    while (q.length && guard++ < 2000) {
      const b = q.shift(); p.main.append(b); if (fits(p)) continue;
      const box = b.matches("table") ? b.tBodies[0] : b.hasAttribute("data-split") ? b : null;
      if (box) {
        const rest = []; while (box.children.length && !fits(p)) { rest.unshift(box.lastElementChild); box.lastElementChild.remove(); }
        const next = b.cloneNode(false); if (b.tHead) next.append(b.tHead.cloneNode(true)); let nb = next; if (b.matches("table")) { if (b.querySelector("colgroup")) next.prepend(b.querySelector("colgroup").cloneNode(true)); nb = next.createTBody(); }
        if (!box.children.length) {
          b.remove(); if (!alone(b)) { rest.forEach(r => nb.append(r)); turn(); q.unshift(next); continue; }
          /* one row is taller than a whole page: divide its longest text */
          p.main.append(b); const r = rest.shift(), copy = r.cloneNode(true); box.append(r); const t = longest(r), left = cutText(p, t);
          if (left && t.length) { const all = document.createTreeWalker(copy, 4), L = longest(copy); while (all.nextNode()) if (all.currentNode !== L) all.currentNode.textContent = ""; L.textContent = left; rest.unshift(copy); }
        }
        if (rest.length) { rest.forEach(r => nb.append(r)); p = newPage(sec, true); q.unshift(next); }
        continue;
      }
      if (b.matches("p")) { const copy = b.cloneNode(false), full = b.textContent; copy.textContent = cutText(p, b); if (b.textContent.length > 120 || (alone(b) && b.textContent)) { if (copy.textContent) { p = newPage(sec, true); q.unshift(copy); } continue; } b.textContent = full; }
      b.remove(); if (alone(b)) { p.main.append(b); let z = 1; while (!fits(p) && z > .4) b.style.zoom = (z -= .04); continue; }
      turn(); q.unshift(b);
    }
  }
  const pairs = (rows, c = "spec") => el(`<table class="${c}"><tbody>${rows.map(r => `<tr><th>${esc(r.a)}</th><td>${r.c !== undefined && c.includes("war") ? `<b>${esc(r.b)}</b>${esc(r.c)}` : esc(r.b)}</td>${c === "modes" && r.c !== undefined ? `<td>${esc(r.c)}</td>` : ""}</tr>`).join("")}</tbody></table>`);
  const h = t => el(`<h3 class="h">${esc(t)}</h3>`), P = (t, c = "") => el(`<p class="${c}">${esc(t)}</p>`);
  const grid = (c, items) => el(`<div class="${c}" data-split>${items.join("")}</div>`), li = s => el(`<ul class="care" data-split>${lines(s).map(x => `<li>${esc(x)}</li>`).join("")}</ul>`);
  const bi = (a, b) => `<th>${a}<span class="ar" dir="rtl">${b}</span></th>`;

  function cover(d) {
    const rows = [{ a: "Prepared for", b: d.q.client.en }, { a: "Date", b: date(d.q.date) }, { a: "Quotation no.", b: d.q.no }, ...d.cover].filter(r => r.a || r.b);
    const e = el(`<section class="page cover" data-sec="cover"><div class="brand"><img src="img/logo.svg" alt="Go Solar"><p><b>${esc(d.co.name.en)}</b><span class="ar" dir="rtl">${esc(d.co.name.ar)}</span></p>${d.co.cr ? `<p>CR no. <b>${esc(d.co.cr)}</b></p>` : ""}</div><div class="contact"><small>Contact us</small><b>${esc(d.co.phone)}</b><b>${esc(d.co.phone2)}</b><span>${esc(d.co.mail)}</span><span>${esc(d.co.addr)}</span></div>
      <svg class="hero" viewBox="2047 172 969 621"><defs><clipPath id="lf"><path d="${LEAF}"/></clipPath></defs><image href="${src(d.img.cover)}" x="2210" y="120" width="830" height="553" preserveAspectRatio="xMidYMid slice" clip-path="url(#lf)"/><path d="${WING}" fill="#F5C60F"/></svg>
      <div class="ct"><p class="ar" dir="rtl">${esc(d.q.head.ar)}</p><h1>${esc(d.q.head.en)}</h1><p class="sb">${esc(d.q.sub)}</p></div>
      <div class="band"><dl style="grid-template-rows:repeat(${Math.ceil(rows.length / 2)},auto)">${rows.map(r => `<div><dt>${esc(r.a)}</dt><dd>${esc(r.b)}</dd></div>`).join("")}</dl></div></section>`);
    root.append(e); pages.push(e);
    const shrink = (n, ok) => { let z = 1; while (!ok() && z > .3) n.style.zoom = (z -= .03), n.style.setProperty("--z", z); };
    const ct = e.querySelector(".ct"), band = e.querySelector(".band"), dl = e.querySelector("dl"), con = e.querySelector(".contact"), br = e.querySelector(".brand");
    shrink(ct, () => ct.getBoundingClientRect().height <= 278 && ct.scrollWidth <= ct.clientWidth + 1); shrink(dl, () => dl.getBoundingClientRect().height <= band.clientHeight - 88); shrink(con, () => con.getBoundingClientRect().height <= 100); shrink(br, () => br.getBoundingClientRect().height <= 112);
  }
  const icon = (x, y, t, s, a) => `<g transform="translate(${x} ${y})"><g fill="none" stroke="#2B2F38" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${a}</g><text y="72" class="t">${t}</text><text y="93" class="s">${s}</text></g>`;
  const diagram = () => el(`<svg class="dia" viewBox="0 0 900 455"><defs><marker id="mk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs><rect x="362" y="140" width="176" height="180" rx="14" fill="#F5C60F"/>
    <g fill="none" stroke-width="6"><path d="M215 105H255Q275 105 275 125V180Q275 200 295 200H350" stroke="#D9A400" marker-end="url(#mk)"/><path d="M219 345H255Q275 345 275 325V280Q275 260 295 260H350" stroke="#A87C42" marker-end="url(#mk)" marker-start="url(#mk)"/><path d="M546 200H605Q625 200 625 180V125Q625 105 645 105H685" stroke="#2B2F38" marker-end="url(#mk)"/><path d="M550 260H605Q625 260 625 280V325Q625 345 645 345H670" stroke="#8A8F99" marker-end="url(#mk)" marker-start="url(#mk)"/></g>
    ${icon(130, 90, "Solar panels", "Make DC power", '<path d="M-46 26L-30 -26H46L30 26ZM-38 0H38M-14 -26L-22 26M16 -26L6 26"/><circle cx="-34" cy="-46" r="9" fill="#F5C60F" stroke="none"/>')}${icon(130, 330, "Battery", "Stores spare energy", '<rect x="-32" y="-34" width="64" height="70" rx="6"/><path d="M-14 -42H14M-18 -16H18M-18 2H18M-18 20H18"/>')}
    ${icon(450, 205, "Hybrid inverter", "Converts and controls", '<rect x="-36" y="-46" width="72" height="92" rx="8"/><rect x="-20" y="-32" width="40" height="22" rx="3"/><path d="M-18 14C-12 0 -6 0 0 14S12 28 18 14"/>')}${icon(770, 90, "Your site", "Uses AC power", '<path d="M-44 0L0 -38L44 0M-32 -8V36H32V-8M-9 36V10H9V36"/>')}${icon(770, 330, "SEC grid", "Backs up and takes surplus", '<path d="M-24 40L-6 -42H6L24 40M-30 -20H30M-24 -2H24M-15 0L17 22M15 0L-17 22"/>')}</svg>`);

  const S = {
    why: d => [P(d.why.lead, "lead"), P(d.why.body, "w"), el(`<div class="ph grow" data-min="70" data-max="152"><img src="${src(d.img.why)}" alt=""><svg viewBox="0 0 1780 460" preserveAspectRatio="none"><path d="M1780 0V460H760C1240 460 1500 120 1780 120Z" fill="#fff"/><path d="M1780 180C1520 185 1270 460 900 460C1330 460 1560 320 1780 275Z" fill="#F5C60F"/></svg></div>`), grid("four", d.why.points.map(x => `<div><b>${esc(x.a)}</b><p>${esc(x.b)}</p></div>`))],
    over: d => [el(`<div class="letter"><div><p class="sub">${esc(d.over.subj)}</p><p>Dear ${esc(d.q.client.en)},</p>${d.over.body.length < 700 ? `<p>${esc(d.over.body)}</p>` : ""}</div><div class="im"><img src="${src(d.img.over)}" alt=""></div></div>`), ...(d.over.body.length < 700 ? [] : lines(d.over.body).map(x => P(x, "w"))), grid("steps", d.over.steps.map((x, i) => `<div><i>${i + 1}</i><h3>${esc(x.a)}</h3><p>${esc(x.b)}</p></div>`))],
    sched: d => [h("Work duration"), grid("time", d.sched.stages.map(x => `<div><b>${esc(x.a)}</b><h4>${esc(x.b)}</h4><p>${esc(x.c)}</p></div>`)), h("Your system at a glance"), pairs(d.sched.glance), h("Customer details"), grid("form", [{ a: "Name", b: d.q.client.en }, ...d.sched.form].map(x => `<div><label>${esc(x.a)}</label><i>${esc(x.b)}</i></div>`))],
    hyb: d => { const m = pairs(d.hyb.modes, "modes"); m.prepend(el("<table><thead><tr><th></th><th>What powers your site</th><th>What happens to the rest</th></tr></thead></table>").tHead); return [P(d.hyb.lead, "lead"), diagram(), m, grid("two", d.hyb.parts.map(x => `<div><h3>${esc(x.a)}</h3><p>${esc(x.b)}</p></div>`))]; },
    bom: d => [el(`<table class="bom"><colgroup><col style="width:12mm"><col style="width:48mm"><col style="width:42mm"><col><col style="width:26mm"></colgroup><thead><tr><th>No.</th><th>Product</th><th class="ar" dir="rtl">المنتج</th><th>Specification</th><th>Quantity</th></tr></thead><tbody>${d.bom.rows.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.d.en)}</b></td><td class="ar" dir="rtl">${esc(r.d.ar)}</td><td>${esc(r.s)}</td><td>${esc(r.q)}</td></tr>`).join("")}</tbody></table>`)],
    spec: d => { const rows = g => lines(g.rows).map(x => { const i = x.indexOf(":"); return i < 0 ? { a: x, b: "" } : { a: x.slice(0, i), b: x.slice(i + 1).trim() }; }), out = []; let small = [];
      const flush = () => { if (small.length) out.push(grid("sp", small)); small = []; };
      d.spec.groups.forEach(g => { const r = rows(g), long = r.length > 14 || g.rows.length > 900; if (long) { flush(); out.push(h(g.a), pairs(r)); } else small.push(`<div><h3>${esc(g.a)}</h3><p class="mod">${esc(g.b)}</p>${pairs(r).outerHTML}</div>`); }); flush(); if (d.spec.note) out.push(P(d.spec.note, "note")); return out; },
    price: d => { const t = totals(d); return [el(`<table class="meta"><tbody><tr>${bi("Customer", "اسم العميل")}<td>${esc(d.q.client.en)}<span class="ar" dir="rtl">${esc(d.q.client.ar)}</span></td>${bi("Quotation no.", "رقم العرض")}<td>${esc(d.q.no)}</td></tr><tr>${bi("Customer VAT", "الرقم الضريبي للعميل")}<td>${esc(d.q.clientVat)}</td>${bi("Date", "التاريخ")}<td>${date(d.q.date)}</td></tr><tr>${bi("Our VAT no.", "الرقم الضريبي")}<td>${esc(d.co.vat)}</td>${bi("Valid for", "مدة العرض")}<td>${esc(d.q.valid)} days</td></tr></tbody></table>`),
      el(`<table class="items"><colgroup><col style="width:13mm"><col><col style="width:47mm"><col style="width:15mm"><col style="width:25mm"><col style="width:27mm"></colgroup><thead><tr>${bi("No.", "م")}<th>Description (all prices in SAR)</th><th class="ar" dir="rtl">الوصف</th>${bi("Qty", "الكمية")}${bi("Price", "السعر")}${bi("Total", "الإجمالي")}</tr></thead><tbody>${d.price.items.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.d.en)}</td><td class="ar" dir="rtl">${esc(x.d.ar)}</td><td>${(+x.q || 0).toLocaleString("en-US")}</td><td>${money(x.p)}</td><td>${money(cents((+x.q || 0) * (+x.p || 0)))}</td></tr>`).join("")}</tbody></table>`),
      el(`<div class="sum"><div class="words"><small>Amount in words</small><p>${Words.en(t.net)}</p><p class="ar" dir="rtl">${Words.ar(t.net)}</p></div><table><tbody><tr>${bi("Total", "الإجمالي")}<td>${money(t.sub)}</td></tr><tr>${bi("Discount", "الخصم")}<td>${money(t.disc)}</td></tr><tr>${bi(`VAT ${+d.price.vat || 0}%`, "القيمة المضافة")}<td>${money(t.vat)}</td></tr><tr class="net">${bi("Net (SAR)", "الصافي")}<td>${money(t.net)}</td></tr></tbody></table></div>`)]; },
    pay: d => { const n = totals(d).net; let used = 0; const L = d.pay.stages.length, full = d.pay.stages.reduce((s, x) => s + (+x.p || 0), 0) === 100; return [h("Payment schedule"), grid("time pay", d.pay.stages.map((x, i) => { const v = full && i === L - 1 ? cents(n - used) : cents(n * (+x.p || 0) / 100); used = cents(used + v); return `<div><b>${+x.p || 0}%</b><h4>${esc(x.a)}</h4><p>SAR ${money(v)}</p></div>`; })), el(`<div class="wide grow" data-min="38" data-max="72"><img src="${src(d.img.pay)}" alt=""></div>`), h("Service plan"), pairs(d.pay.plan, "modes"), h("Looking after your panels"), li(d.pay.care)]; },
    war: d => [pairs(d.war.rows, "modes war"), h("Terms"), li(`This quotation is valid for ${d.q.valid} days from its date.\n${d.war.terms}`), el(`<div class="bank"><h3>Bank details <span class="ar" dir="rtl">البيانات البنكية</span></h3><dl><div><dt>Bank</dt><dd>${esc(d.co.bank.en)} <span class="ar" dir="rtl">${esc(d.co.bank.ar)}</span></dd></div><div><dt>Account name</dt><dd>${esc(d.co.acc.en)} <span class="ar" dir="rtl">${esc(d.co.acc.ar)}</span></dd></div><div><dt>IBAN</dt><dd>${esc(d.co.iban)}</dd></div><div><dt>CR no.</dt><dd>${esc(d.co.cr)}</dd></div></dl></div>`),
      el(`<div class="accept"><h3 class="h">Acceptance</h3><p>By signing below, both parties agree to the scope, price and terms in this quotation.</p><div class="sign"><div><h4>For the customer</h4><p>Name</p><p>Signature</p><p>Date</p></div><div><h4>For ${esc(d.co.name.en || "Go Solar")}</h4><p>Name</p><p>Signature and stamp</p><p>Date</p></div></div></div>`)]
  };
  const hasContent = b => b.matches("table") ? b.tBodies[0].children.length > 0 : b.hasAttribute("data-split") ? b.children.length > 0 : b.matches("p") ? b.textContent.trim() : true;
  function render(d, measure) {
    root = measure; root.textContent = ""; pages = []; cover(d);
    for (const id of Object.keys(S)) { if (!d.show[id]) continue; let b = S[id](d).filter(hasContent); b = b.filter((x, i) => !x.classList.contains("h") || (b[i + 1] && !b[i + 1].classList.contains("h"))); if (b.length) flow({ id, d, t: d[id].title, blocks: b }); }
    pages.forEach((p, i) => { const n = p.querySelector(".ft b"); if (n) n.textContent = `${i + 1} / ${pages.length}`;
      const g = p.querySelector(".grow"); if (g) { const m = p.main, mm = 96 / 25.4, slack = (m.getBoundingClientRect().bottom - m.lastElementChild.getBoundingClientRect().bottom) / mm; g.style.height = Math.min(+g.dataset.max, +g.dataset.min + Math.max(0, slack - 1)) + "mm"; } });
    return pages;
  }
  return { render, totals, money, src };
})();
