/* Amounts in words, English and Arabic */
const Words = (() => {
  const E1 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), E10 = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  const e3 = n => { const h = Math.floor(n / 100), r = n % 100, o = []; if (h) o.push(E1[h] + " hundred"); if (r) o.push(r < 20 ? E1[r] : E10[Math.floor(r / 10)] + (r % 10 ? "-" + E1[r % 10] : "")); return o.join(" and "); };
  const split = n => { const o = []; for (let i = 0; n > 0; i++) { o.push(n % 1000); n = Math.floor(n / 1000); } return o; };
  const en = v => { const c = Math.round(v * 100), n = Math.floor(c / 100), h = c % 100, g = split(n), nm = ["", " thousand", " million", " billion"], o = [];
    for (let i = g.length - 1; i >= 0; i--) if (g[i]) o.push((i === 0 && g[i] < 100 && g.length > 1 ? "and " : "") + e3(g[i]) + nm[i]);
    const s = (o.join(" ") || "zero") + (n === 1 ? " Saudi Riyal" : " Saudi Riyals") + (h ? ` and ${e3(h)} halalas` : "") + " only"; return s[0].toUpperCase() + s.slice(1); };
  const A1 = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const A10 = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"], A100 = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
  const a3 = n => { const h = Math.floor(n / 100), r = n % 100, o = []; if (h) o.push(A100[h]); if (r) { if (r < 20) o.push(A1[r]); else { if (r % 10) o.push(A1[r % 10]); o.push(A10[Math.floor(r / 10)]); } } return o.join(" و"); };
  const U = [null, ["ألف", "ألفان", "آلاف", "ألفاً"], ["مليون", "مليونان", "ملايين", "مليوناً"], ["مليار", "ملياران", "مليارات", "ملياراً"]];
  const scale = (n, u) => { if (n === 1) return u[0]; if (n === 2) return u[1]; const r = n % 100, w = a3(n); if (n === 200) return "مائتا " + u[0]; return w + " " + (r >= 3 && r <= 10 ? u[2] : r > 10 ? u[3] : u[0]); };
  const ar = v => { const c = Math.round(v * 100), n = Math.floor(c / 100), h = c % 100, g = split(n), o = []; for (let i = g.length - 1; i >= 0; i--) if (g[i]) o.push(i ? scale(g[i], U[i]) : a3(g[i]));
    if (n === 1 || n === 2) return (n === 1 ? "ريال سعودي واحد" : "ريالان سعوديان") + (h ? ` و${h} هللة` : "") + " فقط لا غير";
    if (n && !g[0]) o[o.length - 1] = o.at(-1).replace(/(ألف|مليون|مليار)اً$/, "$1").replace(/(ألف|مليون|مليار)ان$/, "$1ا"); /* no ending before the word Riyal */
    const r = n % 100, cur = r >= 3 && r <= 10 ? "ريالات سعودية" : r > 10 ? "ريالاً سعودياً" : "ريال سعودي"; return (o.join(" و") || "صفر") + " " + cur + (h ? ` و${h} هللة` : "") + " فقط لا غير"; };
  return { en, ar };
})();
