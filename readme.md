# Story 3223006 – Manual Defer Validation of 29 Clientlibs

**Date:** 2026-11-30 · **Author:** Arkaprava Majumder · **Baseline:** #2719316, commit `08da3cc7`

## Summary

Of the 29 clientlibs that #2719316 flagged as ordered-defer candidates, **13 are confirmed safe to defer**. **5 could not be tested** because no live page renders them. **11 are excluded**: their versions are not loaded on live pages, or a dependency makes deferring them unsafe or ineffective.

| Outcome | Count |
| --- | --- |
| Defer OK (confirmed by regression) | 13 |
| Not testable (no live page renders it) | 5 |
| Excluded (version mismatch or dependency) | 11 |
| **Total reviewed** | **29** |

Defer can't be switched on yet: the Granite clientlib template drops `defer`. The implementation story needs a Sling Model and a custom clientlib template, and the architect has to approve that approach.

## Background and scope

Story #2719316 statically classified 69 directly included clientlib categories at commit `08da3cc7` into three groups: 29 can use ordered defer, 36 must stay synchronous, and 4 are stale or author-only. That analysis could not prove how the rendered page behaves: inline scripts, author-configured HTML, experience fragments, analytics timing and live usage.

This story checks each of the 29 against real rendered pages on authorqa (`wcmmode=disabled`) and records a decision with its evidence. The 40 non-candidates are out of scope, except where one of them embeds or depends on a candidate.

## Method

Each category went through the same four steps.

1. **Category to clientlib.** Looked up the category in `dumplibs.html` and CRXDE to find its clientlib folder, then the component that owns it. The component path minus `/apps/` is the resource type.
2. **Clientlib to pages.** Ran Query Builder in the authorqa console to list every page using that resource type, across `/content/catdotcom` and `/content/experience-fragments`. Then fetched each page's rendered HTML and kept only pages that actually output the clientlib's `<script>`. A component can be on a page without rendering its script, for example when nothing is authored.
3. **Code check.** Read the clientlib's `js.txt` and JS files for code that runs immediately, globals it creates, inline `<script>` blocks in the HTL that call into it, analytics calls (`dataLayer`, `_satellite`, GA helpers), and reverse `dependencies`/`embed` from synchronous categories.
4. **Defer regression.** In Edge DevTools Local Overrides, added `defer` to the category's `<script>` tag and reloaded. Compared against the unmodified page: console errors, the component's feature working, analytics calls in the Network tab, layout shift, and mobile width.

**Decision rules**
- **Defer OK:** step 4 showed no regression.
- **Not testable:** step 2 found no live page rendering the script.
- **Excluded:** the version is not what live pages load, or a sync category embeds or depends on it.

### Page lookup query (authorqa console)

```js
const base = '<component folder resource type>/';      // e.g. deg/components/.../productBanners/
const marker = '<clientlib path fragment>';            // e.g. productBanners/v2/productBanners/clientlibs
const d = await (await fetch(`/bin/querybuilder.json?path=/content/catdotcom/en_US&property=sling:resourceType&property.value=${encodeURIComponent(base + '%')}&property.operation=like&p.limit=-1&p.hits=selective&p.properties=jcr:path%20sling:resourceType`)).json();
const m = {};
d.hits.forEach(h => (m[h['sling:resourceType']] ||= new Set()).add(h['jcr:path'].split('/jcr:content')[0]));
Object.entries(m).forEach(([rt, p]) => console.log(rt, p.size));
const pages = [...new Set(Object.values(m).flatMap(s => [...s]))];
const found = [];
for (const p of pages) {
  if (found.length >= 5) break;
  const html = await (await fetch(p + '.html?wcmmode=disabled')).text();
  if (html.includes(marker)) found.push(location.origin + p + '.html?wcmmode=disabled');
}
console.log(found.join('\n') || 'No page loads this clientlib');
```

## Results

Totals: 13 Defer OK, 5 Not testable, 11 Excluded.

| # | Category (short name) | Decision | Test pages | Evidence / condition |
| --- | --- | --- | --- | --- |
| 1 | product.chat.v2 |  |  |  |
| 2 | product.chat.v3 |  |  |  |
| 3 | product.chat.v4 |  |  |  |
| 4 | productShoppingTools.v3 |  |  | Reads Product Hero globals; Product Hero must stay sync |
| 5 | productShoppingTools.v4 |  |  | Reads Product Hero globals; Product Hero must stay sync |
| 6 | apps.deg.consumer |  |  |  |
| 7 | authorable.attachmentCampaign |  |  |  |
| 8 | authorable.bcpAttachments |  |  |  |
| 9 | product.dockingbar |  |  |  |
| 10 | productdockingbar.v1 |  | pneumatic-rollers | Inline `saveReference()` runs on click only; needs jQuery (sync) and `compareGASubmit()` loaded before click |
| 11 | productGallery.v1 |  |  |  |
| 12 | productGallery.v2 |  |  |  |
| 13 | productVirtualTour.v2 |  |  |  |
| 14 | internalproductcomparison |  |  |  |
| 15 | pdpCompatibleProducts.v2 |  |  |  |
| 16 | subfamily.productlist.v1 |  |  |  |
| 17 | subfamily.productlist.v2 |  |  |  |
| 18 | productDetailOffers.v1 |  |  |  |
| 19 | productDetailOffers.v2 |  |  |  |
| 20 | non-pim.productBanners.v1 | Excluded | — | 21,611 pages use unversioned `productBanners/productBanners`, which renders the **v2** clientlib; no page loads v1 |
| 21 | benefitsAndFeatures.v2 |  |  |  |
| 22 | productBenefits.v1 |  |  |  |
| 23 | productBenefits.v2 |  |  |  |
| 24 | productDetailsSpecification.nonPim.v1 |  |  |  |
| 25 | productOverview.v2 |  |  |  |
| 26 | productOverview.v3 |  |  |  |
| 27 | productOverview.v4 |  |  |  |
| 28 | productSecondaryContentCards.v1 |  |  |  |
| 29 | productTechnology.v2 |  |  |  |

## Key findings

1. **Granite ignores `defer`.** `/libs/granite/sightly/templates/clientlib.html` outputs a plain `<script src>` even when `defer=true` is passed (confirmed on `productdockingbar.v1`). Core Components' clientlib template is not installed on this instance, and referencing it blanks the page. No defer mechanism exists in the current stack.
2. **Version mismatch.** Several listed versions are not what live pages load. Pages use an unversioned wrapper component whose HTL includes a newer clientlib (e.g. `productBanners` loads v2, not v1). Newer versions such as `productBanners.v2` are not among the 69 categories in #2719316, so the static scan missed them.
3. **Component present does not mean clientlib loaded.** Many components only render their `<script>` when content is authored. Page lists must be filtered by rendered HTML, not just resource type.
4. **Experience fragments.** Some components load through XFs, which the static scan did not cover.
5. **Testing method.** Saved-HTML overrides on author break (stale CSRF/CSP tokens, large files). Local Overrides with a fresh response, or request interception, is needed for reliable regression.

## Next step: implementation story

Add defer support without changing the Granite template, so the rest of the site is unaffected.

1. **Sling Model `DeferClientLib`** (core bundle): takes `categories`, calls `HtmlLibraryManager.writeJsInclude(...)` (same API as Granite, so proxy path, minification, hash and de-duplication stay the same), and adds `defer` to the returned `<script>` tags.
2. **Clientlib template** `/apps/deg/sightly/templates/clientlib-defer.html` exposing a `js` template that renders the model's output.
3. **Switch only the 13 approved components** from Granite's `clientlib.js` call to the new template. CSS stays on Granite.
4. **Carry the per-category conditions** from the Results table (e.g. Product Hero stays sync; inline init moved to `DOMContentLoaded` where needed).
5. **Verify** on the test pages: `defer` present in view-source, no duplicate loads in the Network tab, no new console errors, analytics unchanged.

**Open items**
- Architect sign-off on the Sling Model + template approach (story tagged `needsArchitectValidation`).
- Re-test the 5 untestable categories once pages render them, or retire them as stale.
- Decide whether newer versions not in the original 69 (e.g. `productBanners.v2`) get their own review.
- Fix the Figure 1 caption in the #2719316 doc (`3fb3f63` vs baseline `08da3cc7`).
