(() => {
  // The popup injects this into tabs that were open before installation.
  if (globalThis.forceDarkLoaded) return;
  globalThis.forceDarkLoaded = true;

  const ATTR = "data-force-dark";
  const BG = "--force-dark-bg";
  const root = document.documentElement;
  let enabled = false;
  let latest = 0;

  // Flips lightness but keeps hue: c' = c + 1 - 2 * mean(r, g, b).
  // CSS invert() + hue-rotate() is similar, but visibly dulls reds in images.
  // It lives in the DOM because a data: URL would be blocked by strict CSPs.
  const SVG = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG, "svg");
  const filter = document.createElementNS(SVG, "filter");
  const matrix = document.createElementNS(SVG, "feColorMatrix");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  filter.id = "force-dark-filter";
  filter.setAttribute("color-interpolation-filters", "sRGB");
  matrix.setAttribute(
    "values",
    `.3333 -.6667 -.6667 0 1
     -.6667 .3333 -.6667 0 1
     -.6667 -.6667 .3333 0 1
     0 0 0 1 0`,
  );
  filter.append(matrix);
  svg.append(filter);

  // Frameworks that render the whole document may remove the filter again.
  const keepFilter = new MutationObserver(() => {
    if (!svg.isConnected) root.append(svg);
  });

  const isTransparent = (color) => /^rgba\(.*, 0\)$/.test(color);

  // dark.css has to paint a background on <html>, which hides whatever colour
  // the page would have shown there. Read that colour with our styles off.
  function syncBackground() {
    if (!enabled || !document.body) return;
    root.removeAttribute(ATTR);
    const color = [root, document.body]
      .map((el) => getComputedStyle(el).backgroundColor)
      .find((c) => !isTransparent(c));
    root.setAttribute(ATTR, "");
    root.style.setProperty(BG, color ?? "#fff");
  }

  async function update() {
    const run = ++latest;
    const keys = [
      forceDarkRules.site(location.href),
      forceDarkRules.page(location.href),
    ].filter(Boolean);
    const found = await chrome.storage.sync.get(keys);
    if (run !== latest) return; // a newer update is already on its way

    const next = Object.keys(found).length > 0;
    if (next === enabled) return;
    enabled = next;
    root.toggleAttribute(ATTR, enabled);
    if (enabled) {
      root.append(svg);
      keepFilter.observe(root, { childList: true });
      syncBackground();
    } else {
      keepFilter.disconnect();
      svg.remove();
      root.style.removeProperty(BG);
    }
  }

  update();
  chrome.storage.onChanged.addListener(update);
  // Single-page apps change the URL without reloading.
  globalThis.navigation?.addEventListener("currententrychange", update);
  document.addEventListener("DOMContentLoaded", syncBackground);
  addEventListener("load", syncBackground);
})();
