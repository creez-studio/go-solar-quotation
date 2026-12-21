# Go Solar quotation portal

Fill in a form, see the quotation change as you type, and export it as an A4 PDF.

## Open it

Online: https://solar.teamfourfolds.work/

Or open `index.html` in Google Chrome. Nothing needs to be installed. An internet connection is needed for the fonts and for auto translation.

## Use it

1. Pick a section on the left and edit it. You can also click a page in the preview to jump to its section.
2. In two-language fields, type English and the Arabic fills itself in. If you type Arabic first, the English fills itself in. Arabic you edit by hand is kept until you press **Translate again**.
3. Add, remove or reorder items. Totals, VAT, payment stages and the amount in words update by themselves.
4. Press **Export PDF** and choose **Save as PDF** as the destination. Leave margins on **Default** and scale on **Default**.

## Where quotations are kept

Quotations are saved only in the browser you use. Press **Save file** to keep a backup or move one to another computer, and **Open file** to load it there. Clearing browser data deletes quotations that were not saved to a file.

## Translation and privacy

Common solar words use a built-in list. Other text in two-language fields, including customer names, is sent to the free MyMemory service. Finished translations are remembered in the browser. It has a daily limit. Always check the Arabic before sending a quotation.

## Files

| File | What it does |
|---|---|
| `js/default.js` | Starting text and prices for a new quotation |
| `js/layout.js` | Builds the A4 pages and moves long content to the next page |
| `js/translate.js` | Solar word list and translation |
| `js/words.js` | Amounts in English and Arabic words |
| `js/app.js` | The form, saving and PDF export |
| `css/page.css` | Look of the quotation |
| `css/app.css` | Look of the portal |
| `sample/` | Example PDF |

## How the domain is linked to GitHub

The address `solar.teamfourfolds.work` needs two settings that point at each other.

1. **Cloudflare** (tells the internet where the address goes): open `teamfourfolds.work`, then **DNS > Records > Add record**.
   - Type: `CNAME`
   - Name: `solar`
   - Target: `creez-studio.github.io`
   - Proxy status: **DNS only** (grey cloud), so GitHub can create the security certificate
2. **GitHub** (tells GitHub which site to show): open this repository, then **Settings > Pages > Custom domain**. Type `solar.teamfourfolds.work` and press **Save**. This is also stored in the `CNAME` file here, so do not delete that file.
3. Wait for the DNS check to pass, then tick **Enforce HTTPS**. The certificate can take from a few minutes to 24 hours.

For another address, repeat the steps with a different name in place of `solar`.
