<img src="assets/icon.svg" width="64" height="64" alt="">

# Force Dark

A Chrome extension that forces dark mode on the sites and pages you choose.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `extension` folder.

## Use

Click the toolbar icon, then turn on **Whole site** or **Only this page**. The
popup also lists everything you've selected, so you can remove entries there.
Choices are stored in Chrome sync.

- A site covers one host. `www.` is ignored, other subdomains count separately.
- A page is the full URL including the query string, without the `#hash`.

## How it works

A filter flips the lightness of the page and is applied again to images and
video to restore them. Limits of this approach:

- A page that is already dark turns light, so turn it off there.
- Images inside shadow DOM, and CSS background images set in stylesheets, stay
  inverted.
- Very saturated colours in images shift slightly.

There is no build step. After editing, press reload on `chrome://extensions`.

Created in [T3 Code](https://t3.codes).
