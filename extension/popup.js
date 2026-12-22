const $ = (id) => document.getElementById(id);
const storage = chrome.storage.sync;

let siteKey;
let pageKey;

// "page:https://example.com/a" -> "example.com/a"
const label = (key) => key.replace(/^(site|page):/, "").replace(/^https?:\/\//, "");

async function render() {
  const rules = await storage.get(null);

  $("site").checked = Boolean(rules[siteKey]);
  $("page").checked = Boolean(rules[siteKey] || rules[pageKey]);
  $("page").disabled = Boolean(rules[siteKey]); // the site rule already covers it

  const keys = Object.keys(rules).sort((a, b) => label(a).localeCompare(label(b)));
  $("saved").hidden = keys.length === 0;
  $("list").replaceChildren(
    ...keys.map((key) => {
      const name = document.createElement("span");
      name.textContent = name.title = label(key);
      const remove = document.createElement("button");
      remove.textContent = "×";
      remove.title = "Remove";
      remove.setAttribute("aria-label", `Remove ${label(key)}`);
      remove.onclick = () => storage.remove(key);
      const item = document.createElement("li");
      item.append(name, remove);
      return item;
    }),
  );
}

// Tabs opened before the extension was installed have no content script yet.
// Throws on pages extensions may not touch, such as chrome:// URLs.
async function ensureContentScript(tabId) {
  const target = { tabId };
  const [{ result: loaded }] = await chrome.scripting.executeScript({
    target,
    func: () => Boolean(globalThis.forceDarkLoaded),
  });
  if (loaded) return;
  await chrome.scripting.insertCSS({ target, files: ["dark.css"] });
  await chrome.scripting.executeScript({ target, files: ["rules.js", "content.js"] });
}

function bind(id, key) {
  $(id).onchange = async (event) => {
    try {
      if (event.target.checked) await storage.set({ [key]: true });
      else await storage.remove(key);
    } catch (error) {
      $("notice").textContent = `Couldn't save: ${error.message}`;
      $("notice").hidden = false;
      render();
    }
  };
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await ensureContentScript(tab.id);
    siteKey = forceDarkRules.site(tab.url);
    pageKey = forceDarkRules.page(tab.url);
    $("site-row").hidden = !siteKey; // file:// pages have no host
    $("site-name").textContent = label(siteKey);
    $("page-name").textContent = $("page-name").title = label(pageKey);
    bind("site", siteKey);
    bind("page", pageKey);
  } catch {
    $("toggles").hidden = true;
    $("notice").hidden = false;
  }
  chrome.storage.onChanged.addListener(render);
  await render();
}

init();
