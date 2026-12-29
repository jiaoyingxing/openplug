# OpenPlug

<p>
  <a href="https://github.com/jiaoyingxing/openplug/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/jiaoyingxing/openplug/total.svg?style=flat-square&label=Release%20downloads&logo=github" height="24" /></a>
  <a href="https://github.com/jiaoyingxing/openplug/releases"><img alt="Last release" src="https://img.shields.io/github/release-date/jiaoyingxing/openplug?style=flat-square&label=Last%20release&logo=github" height="24" /></a>
  <a href="https://community.obsidian.md/plugins/openplug"><img alt="Obsidian Community Plugin" src="https://img.shields.io/badge/Obsidian-Community%20Plugin-7C3AED?style=flat-square&logo=obsidian&logoColor=white" height="24" /></a>
  <img alt="Obsidian version requirement" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjiaoyingxing%2Fopenplug%2Fmain%2Fmanifest.json&query=%24.minAppVersion&label=Obsidian&suffix=%2B&color=7C3AED&logo=obsidian&logoColor=white&style=flat-square" height="24" />
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/github/license/jiaoyingxing/openplug?style=flat-square" height="24" /></a>
  <a href="./README.md"><img alt="CN 中文版" src="https://img.shields.io/badge/CN-%E4%B8%AD%E6%96%87%E7%89%88-d32f2f?style=flat-square" height="24" /></a>
</p>

Even without a VPN, you can install official Obsidian community plugins and themes with one click.

OpenPlug takes over the official “Add to Obsidian” redirects and completes search, version selection, and verified installation from the official directories, with a Chinese info card and translated descriptions, plus update checks for installed official plugins — and a built-in view for the Obsidian Chinese forum, with optional sign-in for likes and replies.

## 1. Installation

1. **Install inside Obsidian (recommended)**: Obsidian → Settings → Third-party plugins → turn off Safe mode → Browse community plugins → search **OpenPlug** → Install and enable.
2. **Manual installation**: download `main.js`, `manifest.json`, and `styles.css` from [GitHub Releases](https://github.com/jiaoyingxing/openplug/releases), place them in `.obsidian/plugins/openplug/` inside your vault (the same path under the app data folder on mobile), restart Obsidian, and enable the plugin in the community plugins list. The BRAT plugin can also track prerelease builds from `jiaoyingxing/openplug`.

## 2. How to use

### 2.1 Opening the installer

Pick whichever is handy:

- **Toolbar icon**: click the shopping-cart icon — it sits in the left ribbon on desktop and in the bottom toolbar on mobile.
- **Command palette**: run “Open plugin / theme installer”.
- **Settings page**: Obsidian → Settings → Third-party plugins → OpenPlug, then click **Open** under “Open plugin interface”.
- **Plugin marketplace redirect (recommended)**: open a plugin or theme detail page in the [Obsidian plugin marketplace](https://community.obsidian.md/) and click **Add to Obsidian**; confirm the redirect in your browser and the installer opens automatically.

### 2.2 Installing a plugin or theme

Type a plugin name, theme name, or author name in the search box and pick a result. Before installing, OpenPlug shows an info card (version / author / ID / compatibility) plus a translated description, and lets you pick a specific version. One click downloads, verifies, installs, and enables the item.

### 2.3 Updating plugins

The installer home page automatically checks your installed official plugins for updates (stable versions only) and lists them one by one; click **Update** and restart Obsidian for the new version to take effect. Updates are always started by you, never automatic, and never change a plugin's enabled state.

### 2.4 Browsing the Chinese forum

Click **View** on the home page's “Chinese forum” card to open the built-in forum view: browse by category, latest, or hot topics, or search posts. Browsing works without signing in. Sign-in uses the forum's official device-authorization flow; the key is stored only on your device and can be revoked anytime from the account menu at the top of the forum page. Once signed in, you can like / unlike posts and reply directly below a topic.

## 3. Features

| Feature | Description |
| --- | --- |
| Protocol interception | Captures the official `Add to Obsidian` redirect (plugins and themes) and completes the install chain under restricted networks |
| Official directory search | Searches the official plugin / theme list by name, author, or ID, with a Chinese UI |
| Category filter | Browses official plugin marketplace categories with multi-select filters; a Theme entry at the top lists official themes by most downloaded / recently updated / name; shows download counts and last-update dates |
| Info card & translation | Shows version, author, ID, and compatibility; Top 500 plugins use external preset Chinese descriptions, with machine translation as a detail-page fallback for new plugins (falls back to the original text without blocking) |
| Version selection | Lists published versions and installs the newest version compatible with your Obsidian by default; older versions can be picked |
| Multi-mirror acceleration | Races multiple domestic GitHub mirror nodes with a 30s timeout and SHA-256 cross-verification, auto-switching when a node fails |
| Theme installation | Installs official themes through the same flow |
| Chinese forum | Built-in browsing of the Obsidian Chinese forum (categories / latest / hot / search), with optional sign-in for likes and replies; keys stay on your device |
| Desktop & mobile | Works on Windows / macOS / Linux and iOS / Android |
| Plugin update checks | The home page lists updatable installed official plugins (stable versions only); updates run one by one, are manual only, and keep each plugin's enabled state |
| Mirror latency test | One-click latency probe in settings for all built-in mirrors |

## 4. Network usage & privacy disclosure

At runtime the plugin only makes the following HTTPS requests (all for **public** data, except the optional Chinese-forum sign-in and interactions):

- Official lists: `community-plugins.json` and `community-css-themes.json` (search and redirect resolution).
- Official plugin marketplace API (`community.obsidian.md`): category tags, download counts, and last-update dates. Category / sort / page parameters are sent; search results and detail pages also send the query term / plugin name to backfill official download counts and update dates (search matching stays local, but backfill requests carry the query term).
- Domestic GitHub acceleration mirrors (built-in and latency-verified): `gh-proxy.com`, `github.cnxiaobai.com`, `gh-proxy.org`, `gh.monlor.com`, `ghproxy.imciel.com` — used to download lists, manifests, version compatibility maps (`versions.json`), and plugin files.
- jsDelivr data API (`data.jsdelivr.com`): plugin version lists (version picker and update checks). When the API is unreachable, update checks read the manifest version through the mirrors above (degraded mode; a release that bumps only its tag but not its manifest may be missed).
- GitHub tags API (`api.github.com`): one-shot fallback for the detail-page version picker only when the jsDelivr version list is unreachable; cached per plugin for 10 minutes.
- Preset translation data (public plugin descriptions, no user data): `raw.githubusercontent.com`.
- Translation APIs (only the **public plugin description text** is sent, for translating uncovered descriptions on the detail page): `uapis.cn` (primary), `api.mymemory.translated.net` (fallback).
- Chinese forum (`forum-zh.obsidian.md`): reads public forum data (categories, latest, hot, search, and topic content). **Optional sign-in** goes through the forum's device-authorization endpoints (including `/session/csrf` and authorization polling); after signing in, likes / replies you initiate on the forum page are sent to that site. The authorization key and username are stored only in Obsidian's secure storage on your device, never uploaded to any third party, and can be revoked anytime from the forum page's account menu.

**Local cache**: to make reopening faster, the official lists (plugins / themes), update-check results, and the Chinese forum's first screen (default list page 1, categories, and topic total) are cached in your local browser storage. They stay on your device and are never uploaded; the cache refreshes in the background and expires automatically.

No user data is collected. No telemetry, no ads; the plugin itself needs no account. Forum sign-in is optional and browsing works without it; the sign-in key stays on your device and can be revoked anytime. Update checks compare your installed plugins with the official list locally — no installation data is uploaded.

## 5. Notes & limitations

- OpenPlug is not an official Obsidian feature — it is a helper for the installation channel only. Plugin / theme content is provided by their respective authors; verify source and permissions yourself.
- Content on the Chinese forum is posted by its users, who are responsible for their own posts; it is unrelated to the Obsidian team or to this plugin. Verify content and external links yourself when browsing or interacting.
- By default, only plugins and themes **already listed in the official plugin marketplace** are supported (plugins not in the official list can be installed via [BRAT](https://github.com/TfTHacker/obsidian42-brat)); a few delisted themes in the home page's author picks (such as Primary) are installed directly from the author's public repository.
- Mirror nodes are free public services; availability and speed fluctuate with network conditions. If all nodes fail, re-run the latency test in settings and retry.
- Licensing: this plugin is open source under the [MIT License](./LICENSE). Third-party plugins / themes you install follow their own licenses.

## 6. Compatibility

- Minimum Obsidian version: `1.11.4`.
- Desktop and mobile are both supported (`isDesktopOnly: false`).

## 7. License and support

- OpenPlug is open source under the [MIT License](./LICENSE).
- Bugs and suggestions: [GitHub Issues](https://github.com/jiaoyingxing/openplug/issues); PRs welcome.
- Community and product updates: search RedNote for **焦应行** 🔍
