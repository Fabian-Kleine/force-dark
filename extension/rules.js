// Shared by the content script and the popup.
// Each rule is its own storage entry: "site:<host>" or "page:<url>" -> true.
globalThis.forceDarkRules = {
  site(url) {
    const { host } = new URL(url);
    return host && `site:${host.replace(/^www\./, "")}`;
  },
  page(url) {
    const u = new URL(url);
    u.hash = "";
    return `page:${u.href}`;
  },
};
