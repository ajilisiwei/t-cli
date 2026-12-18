# t-cli mini-program

The phone side of t-cli: translate and grammar check (M2), review with FSRS,
daily materials and the word library (M3–M4), stats, weekly reports and
account data (M5), and the v3 学习 module (M16: 周期资料, 拓展资料, PDF export).
WeChat native + TypeScript + Skyline, the same stack as heji-ledger's
mini-program. The API contract is `docs/api-v1.md` (v3: "v3 (M12–M17)").

Tabs: **翻译** (default), **笔记本** (v2; replaces 纠错, whose page stays until 翻译 takes it over), **学习** (v3; was 复习, same route
`pages/review/index` because reminder messages open it: 今天的复习 with the scope 全部到期 / 只复习笔记本 / 3 星以上,
the latest 学习资料, 打印与导出, 学习计划; the tab badge is the number of cards due), **我的** (记录, 学习统计, 周报, 词库, settings — 翻译: 显示翻译方向按钮,
查单词后自动朗读, 释义语言; 笔记本与复习: 按重要程度安排复习, 复习翻面后自动朗读, 复习提醒; 外观: 主题色,
深浅模式 and 阅读模式 (→ 外观) —, 账号与数据 (导出 / 注销), 设备, 授权 CLI 登录).

## Structure

```
apps/miniprogram/
  project.config.json        DevTools / miniprogram-ci project (AppID wxadc6ad8824563aa0)
  tsconfig.json              type check of miniprogram/ (mini-program typings, no Node types)
  test/                      node --test unit tests for miniprogram/lib (+ test/tsconfig.json)
  scripts/sync-core.mjs      copies packages/core modules into miniprogram/vendor/core
  scripts/upload.mjs         miniprogram-ci upload / preview (used by .github/workflows/mp-upload.yml)
  scripts/icons.mjs          generates the SVG icon set (npm run icons)
  scripts/tab-icons.mjs      renders the tab bar PNGs with @resvg/resvg-js (npm run icons; manifest beside it)
  miniprogram/
    app.json app.ts app.wxss theme.json sitemap.json
    config.local.example.ts  template for the git-ignored config.local.ts (dev only)
    lib/                     pure logic, no `wx`: unit-tested under Node
      api.ts                 envelope, ApiError, Chinese error text, single-flight refresh
      utf8.ts                incremental UTF-8 decoder (chunks may split a character)
      ndjson.ts              line splitter + stream event parser for /v1/ai/translate
      result.ts              result state machine, direction label / flip
      output.ts              word headline (term /IPA/ gloss), a record's word for 单词详情, first line, markdown cleanup
      word-diff.ts           word-level diff for 纠错
      user-code.ts           tcli://device?code=NNNNNN and typed 6-digit codes
      history.ts             history paging, row and time formatting
      env.ts                 API base URL and dev login by envVersion
      tts-cache.ts           audio file naming and eviction
      speaker.ts             朗读 state: one sound at a time, idle / loading / playing per key
      review-*.ts            复习: session state machine, rating outbox, client ULIDs, interval
                             labels, card-face rendering, swipe, tab badge and reminder, DailyMaterial
                             reading and story marks, response validation (review-types.ts: shared types)
      learn-types.ts         v3 wire types: learn summary, material list, digest, extension, exercises, PDF request
      learn-wire.ts          shape checks for the v3 learning endpoints
      learn-view.ts          学习 home and 学习资料 list: labels, relative dates, week groups, review scope, plan line
      periodic-view.ts       周期资料 page: title, counts row, word rows, the parts materialParts shows
      exercises.ts           选词填空 choices and checking, score; 中译英 / 改错 reveal rows
      extend-view.ts         拓展资料 checklist (known items not choosable), adopt result, wording
      learn-plan.ts          学习计划 choices: frequency, weekday, parts (≥ 1), topics, muted topics, level hint
      pdf-export.ts          export sheet: scopes, page estimate, request body, file name, error wording
      export-records.ts      导出记录: local records, 7-day expiry, orphan files
      library.ts item.ts     词库 query/filters and rows; 学习单元 view per item type
      stats.ts weekly.ts     学习统计 heatmap / streak / retention bars; 周报 view and week paging
      account.ts             settings options (reminder hours), export filename, subscribe outcomes
      settings.ts            setting defaults and the local-first rules (pending queue, merge with the account)
      appearance.ts          深浅模式 (system / time / fixed), the day bar, 阅读模式 type sizes, labels
      palette.ts             theme and accent colours for JS (icons, tab bar, inline colours), icon and tab icon paths
      wire.ts                shape checks for API responses: settings, lookup, notes, entry days, TTS part headers
      tokens.ts              English word tokens for tap-to-look-up; extending a selection to a phrase
      lookup-view.ts         the lookup sheet's content, the word-page URL, scroll-into-view math
      check-changes.ts       纠错: numbered changes in the corrected text and their explanation rows
      composer.ts            input counter, paste clipping, paragraph count
      copy.ts                what 复制 copies (translation only; a word's gloss line; corrected text)
      note-outbox.ts         offline queue of note changes, one per note
      notebook.ts            笔记本 rows and filters, 单词详情 view, the saved-notes index
      history-days.ts        查询记录 day groups, day strip and labels
    services/                wx-bound glue: request transport, session, stream, TTS, voice, theme,
                             settings, review (queue with scope, ratings outbox, badge, reminders), learn
                             (v3 summary, materials, 学完了, adopt, dismiss), pdf (export, files, records), library, account,
                             notes (saves with an offline outbox), saved-index (the account's notes, shared
                             by the 翻译 and word pages so a note is never saved twice)
    pages/                   translate (翻译 and 纠错 in one page), me, history, devices, authorize, invite,
                             review (学习 tab), review-session, materials (周期资料), library, item, stats, weekly,
                             account, notebook (tab), word, appearance (v2), learn-materials, extend, learn-plan,
                             exports (v3)
    components/nav-bar/      custom navigation bar (Skyline pages have no native one)
    components/t-icon/       <t-icon name tone size>: one generated SVG in the current theme and accent
    components/t-speak-icon/ <t-speak-icon phase tone size>: the speaker, or loading dots / playing bars
    components/t-stars/      <t-stars level size bind:change>: a note's importance, four tappable stars
    components/t-export-sheet/ <t-export-sheet open input bind:close bind:exported>: 导出 PDF as a bottom sheet
    assets/icons/            GENERATED: <theme>/<name>-<tone>.svg (+ <name>-accent-<accent>.svg)
    assets/tab/              GENERATED: <theme>/<tab>.png (unselected), <theme>/<tab>-<accent>.png (selected)
    vendor/core/detect.js    GENERATED copy of packages/core/src/detect.js
```

### How TypeScript is compiled

DevTools and miniprogram-ci compile the `.ts` files themselves
(`setting.useCompilerPlugins: ["typescript"]`): Babel strips the types and turns
ES modules into the CommonJS the runtime loads. `tsconfig.json` is only for
`tsc --noEmit`; that is why imports inside `miniprogram/` have no extensions.

### How tests import modules

`node --test` runs the tests with Node 24's type stripping. Tests import the
modules under test with explicit `.ts` extensions
(`../miniprogram/lib/utf8.ts`). Modules in `miniprogram/lib` never import
another module by value, only `import type` (erased before Node resolves
anything), and composition happens by injection (e.g. the NDJSON collector
takes the UTF-8 decoder as a parameter). `verbatimModuleSyntax` and
`erasableSyntaxOnly` enforce what type stripping needs.

### Shared logic from packages/core

The mini-program compiler only sees `miniprogram/`, so `@t-cli/core` cannot be
imported. `scripts/sync-core.mjs` copies self-contained core modules verbatim
into `miniprogram/vendor/core/` and `test/vendor-sync.test.ts` fails while a copy
is stale. After changing such a module in `packages/core`:

```sh
npm run sync:core -w @t-cli/miniprogram
```

Only `detect.js` is vendored (the 翻译 page uses `detectSourceLang` to turn
纠错 off for Chinese input and to label the direction). The translate direction comes from the server's
`meta` line, and TTS text selection happens on the server.

## Design system

Every screen is built from the same few pieces in `app.wxss`. Use them instead
of page-local look-alikes; a page's own wxss only lays things out.

| Piece | Classes | Use |
| --- | --- | --- |
| Type | `.t-display` 64, `.t-headword` 56 (serif), `.t-title` 40, `.t-heading` 34, `.t-reading` 34 (serif), `.t-body` 32, `.t-secondary` 28, `.t-label` 26, `.t-caption` 24 (rpx) | The only text sizes. Nothing below 24rpx. Line heights: 1.2 for display and headwords, 1.35–1.4 for titles, headings, labels and captions, 1.55–1.6 for body and secondary text, 1.7 for reading. English to read is serif (`.t-reading`, `.t-headword` or `.serif`: Georgia, Times New Roman, Songti SC); everything else the system font. A page's wxss may add layout to these classes, never another size |
| Spacing | 8, 12, 16, 24, 32, 40, 48, 64, 96 (rpx) | Page sides 40rpx (`.content`); 24rpx between rows of one group, 48rpx between sections; card padding 28rpx × 32rpx |
| Radius | 12 (tags, skeletons), 24 (inputs, segmented controls), 32 (cards, sheets' inner panels), 44 (sheet top corners); pills are half their height | No other radii |
| Section head | `.section-head` with a `.t-heading` (or `.t-label`) and an optional trailing `.link` | 学习资料 · 全部 › |
| Press | `hover-class="pressed" hover-stay-time="80"` on every tappable view that is not a native button | Opacity 0.55 while pressed. Disabled controls (`.btn-disabled`, `.icon-btn-off`) carry no hover class |
| States | `.state` + `.state-text` (+ `.state-error`), a `.btn-secondary.btn-sm` 重试 in it; `.skel` + `.skel-line` / `.skel-block` | Loading draws skeletons shaped like the content; empty and error states are one centred line plus at most one action |
| Colour | `--bg --surface --ink --ink-soft --muted --rule --accent --accent-soft --accent-ink --danger --danger-soft` | CSS variables on the page root: `theme-light` / `theme-dark`, then `accent-<accent>-<theme>` (主题色: indigo, pine, plum, ochre, ink) overriding the three accent variables; `lib/palette.ts` mirrors them for JS. See "Theme and accent on a page" |
| Button | `.btn` + `.btn-primary` / `.btn-secondary` / `.btn-tonal` / `.btn-danger`, sizes `.btn-sm` / `.btn-lg`, `.btn-block`, `.btn-disabled` | Pill. One primary per screen; tonal for inline actions (复制, 显示译文); an icon comes first, with `.btn-icon-first` on a small pill |
| Icon button | `.icon-btn` (+ `.icon-btn-sm`, `.icon-btn-tonal`, `.icon-btn-off`) | A round target around one icon: 朗读 next to a word, clear, date steppers |
| Icon | `<t-icon name tone size>` | `name`: speaker, stop, copy, close, check, chevron-left, chevron-right, mic, bookmark, bookmark-filled, star, star-filled, calendar, search, arrow-up, swap, cloud-check, book, printer, doc, cards, checklist, info, share. `tone`: ink, muted, accent, danger, accentInk (= `--accent-ink`, only on an accent fill); `accent` follows the current 主题色. `size` in rpx |
| 朗读 | `<t-speak-icon phase tone="accent" size>` alone inside a tonal `.icon-btn`: `.icon-btn-sm` with size 30 beside content, the full `.icon-btn` with size 32 in an action bar. Never with a text label | The one speaker icon. `phase` (idle / loading / playing) comes from `services/speech.ts`: idle draws the speaker, loading three dots pulsing in turn, playing three bouncing bars. The `aria-label` reads 朗读 when idle and 停止朗读 otherwise; the tap is `toggleSpeech`, so tapping what sounds stops it |
| Stars | `<t-stars level size bind:change>` | A note's importance (重要程度): `level` 0–4 (0 = not saved), filled stars in accent, empty ones muted. Tapping star N emits `change` `{ level: N }` (only when it differs); the page owns the value. Each star is a ≥ 30×36 px target labelled 「重要程度 N 星」. Placement is the page's: beside the bookmark in a wide action bar, on its own line under a narrow row |
| Link | `.link` (+ `.link-strong`, `.link-danger`) | A quiet action inside a line (撤销) |
| Row | `.row`, `.row-label`, `.row-value`, `.row-trail`; `.row-text` + `.row-hint` | List rows; a trailing value plus `chevron-right`. A label with a hint line under it goes in `.row-text` |
| Switch | `.switch` (+ `.switch-on`) with a `.knob` (+ `.knob-on`) | A drawn on/off switch in the accent, at the end of a `.row` that carries `aria-role="switch"`, `aria-checked` and the tap |
| Marks | `.mark-line` + `.mark-icon` | ✓ / ✗ in front of a sentence (check accent, close danger) |
| Progress | `.meter` + `.meter-fill` | A rounded bar (today's review on 学习, the export sheet's 正在排版) |
| Card | `.card-surface` | A surface panel with a hairline: a material, a settings group |
| Label | `.label-tag` (+ `-accent`, `-soft`, `-plain`, `-danger`, `-danger-soft`) | A small label: 每日资料, 拓展 (accent), 未读 (soft), 已学完 (plain), 忘了 2 次 (danger); a word's reason in a material: 复习时忘了 2 次 (danger-soft), 笔记本 · 3 星 (soft), 查了 2 次 (the bare `.label-tag`) |
| Choice chip | `.choice-chips` row of `.choice-chip` (+ `.choice-chip-on`) | A pill to pick: 复习范围, 资料里放什么, 拓展方向, cloze choices |
| Checkbox | `.tick` (+ `.tick-on`, `.tick-round`) with `<t-icon name="check" tone="accentInk">` inside when on | 拓展资料 items; round when selecting materials |
| Segmented | `.seg-control` of `.seg-option` (+ `.seg-option-on`) | 资料类型, 生成频率, 版式 |
| Bottom bar | `.bottom-bar` (padding-bottom inline with the safe area) | The docked actions of a detail page (朗读, 导出 PDF, 学完了) |
| Export sheet | `<t-export-sheet open input bind:close>` | 导出 PDF over the page; the page root is `position: relative` (`input` from `lib/pdf-export.ts`) |

Rules that come from Skyline (they are why the pieces look the way they do):

- **No baseline alignment between texts of different fonts or sizes.**
  Skyline draws the second text below its line when a flex row uses
  `align-items: baseline` with mixed fonts (the word page's 词形变化 broke this
  way). Use `align-items: center` (or `flex-end` with matching line heights),
  or stack the texts.
- **Docked bars and sheets pad for the home indicator**: `padding-bottom` is
  the bar's own padding plus `safeArea` (computed in JS from
  `wx.getWindowInfo()`, as `.bottom-bar` users do).

- **No text glyphs as icons.** ▶︎ ✓ › and friends render as coloured emoji on
  iOS. Draw them with `<t-icon>`.
- **A rounded box has one border colour.** Skyline ignores per-side
  `border-*-color` when `border-radius` is set, so arcs made of borders break
  (the old ring drew a straight line). Use `conic-gradient`, which Skyline
  supports.
- **No `currentColor`.** Hence one SVG file per tone and theme.
- SVG files: no percentages, no `<style>` (Skyline's image limits).
- **Motion** animates `transform` and `opacity` only, with longhand
  `animation-*` properties and `@keyframes` in the component's own wxss
  (Skyline scopes keyframes to the component).

Adding an icon: add its shape to `scripts/icons.mjs` and its name to
`ICON_NAMES` in `lib/palette.ts`, then `npm run icons -w @t-cli/miniprogram`.
Each icon exists per theme and tone, and its `accent` tone once per accent
(`<name>-accent-pine.svg`; indigo keeps `<name>-accent.svg`; accentInk is the
same for every accent). `test/icons.test.ts` fails while files are missing or
stale, when `palette.ts` and the variables in `app.wxss` disagree, and when an
accent drops below 4.5:1. Icons are referenced by computed paths;
miniprogram-ci packs them anyway (its unused-file analysis drops only code,
checked with `ignoreUploadUnusedFiles` on).

Tab bar icons are PNG (the native tab bar takes no SVG): `scripts/tab-icons.mjs`
draws the four shapes on the same grid and rasterises them at 81×81 with
`@resvg/resvg-js` (a devDependency with prebuilt binaries; it needs no install
script, so `ignore-scripts` stays on). Unselected icons are muted per theme,
selected ones in each accent per theme. `app.json` points at `theme.json`
variables (the system theme, indigo); `services/theme.ts` switches them with
`wx.setTabBarStyle` / `wx.setTabBarItem` when the app's look differs. PNG bytes
vary between resvg versions, so `test/tab-icons.test.ts` checks a manifest of
source hashes (`scripts/tab-icons.manifest.json`) instead of the bytes.

### Theme and accent on a page

`services/theme.ts` resolves the look from the settings (深浅模式: follow the
phone, switch at two times of day, or fixed; 主题色) and the system theme.
A page shows it through its root view and one call in `onLoad`:

```html
<view class="page theme-{{theme}} {{accentClass}}">
```

```ts
import { bindPageLook } from '../../services/theme'
// onLoad: sets theme, accent and accentClass in the page's data now and on every change
this.stopWatchingTheme = bindPageLook(this)
// onUnload (unchanged): this.stopWatchingTheme?.()
```

`bindPageLook` replaces `watchTheme((theme) => this.setData({ theme }))`.
Pages that draw with colours in JS (accent swatches) use `watchLook` and
`paletteFor(theme, accent)`. Components use `followLook(this, …)` /
`unfollowTheme(this)`. `<t-icon>`, `<t-speak-icon>` and `<t-stars>` follow the
look on their own. `<nav-bar>` restyles the native chrome (status bar text, the
tab bar on tab pages) on every page show, so pages need nothing for that.

## Commands

From the repository root:

```sh
npm install
npm test                                   # every workspace, including these tests
npm test -w @t-cli/miniprogram             # just the mini-program
npm run typecheck -w @t-cli/miniprogram    # tsc for miniprogram/ and test/
npm run icons -w @t-cli/miniprogram        # regenerate miniprogram/assets/icons and assets/tab
```

## Run in WeChat DevTools against a local server

1. Start the dev database and the server with dev login enabled
   (`DATABASE_URL`, `JWT_SECRET` and the rest: see `apps/server/src/config.ts`
   and `apps/server/deploy/README.md`):

   ```sh
   docker compose -f apps/server/docker-compose.dev.yml up -d
   WECHAT_DEV_LOGIN=1 npm start -w @t-cli/server   # PORT defaults to 3000
   npm run admin -w @t-cli/server -- invite        # invite code for the first sign-in
   ```

2. `cp miniprogram/config.local.example.ts miniprogram/config.local.ts` and set
   `devLoginName` (1–32 of `[a-z0-9_-]`). In the develop environment login then
   sends `code = "dev:<name>"` instead of a `wx.login` code, so the server maps
   it to the openid `dev_<name>` without calling WeChat. Trial and release
   builds never read this file.

3. Import `apps/miniprogram` in DevTools (the folder with `project.config.json`).
   `urlCheck` is off in the project config, so the simulator may call
   `http://127.0.0.1:3000`. The first launch asks for an invite code, then
   lands on 翻译.

For a phone (真机调试), set `apiBaseUrl` in `config.local.ts` to this machine's
LAN address (`ipconfig getifaddr en0`); a phone's `127.0.0.1` is the phone.

The API host is chosen at runtime from
`wx.getAccountInfoSync().miniProgram.envVersion`: develop →
`http://127.0.0.1:3000` (or `apiBaseUrl`), trial and release →
`https://tcli.guangqingai.top`.

## What you must configure

| What | Where |
| --- | --- |
| **AppID** | Done: `project.config.json` carries the real AppID `wxadc6ad8824563aa0` (随手译记). `scripts/upload.mjs` reads it from there; the repository variable `WX_APPID` is only an optional override. |
| **WechatSI plugin** (同声传译, voice input) | **Currently off.** For this account the admin console (home → 小程序信息设置页 → 第三方设置 → 插件管理 → 添加插件) finds nothing for the plugin's AppID `wx069ba97219f66d99`, nor by name. A plugin declared in `app.json` but not added to the account is reported as unauthorized and the app does not run, so `app.json` declares no plugin; `voiceAvailable()` is false and the pages hide the mic. Users can still dictate with the keyboard's own voice input. To re-enable: add the plugin in the console, then declare it in `app.json` with a version its detail page lists. Its quotas: 250/min and 30 000/day per mini-program, one recording ≤ 60 s, languages zh_CN, en_US, zh_HK, sichuanhua. |
| **Request domain whitelist** | Admin console → 开发 → 开发管理 → 开发设置 → 服务器域名: request `https://tcli.guangqingai.top`; DNS 预解析 `tcli.guangqingai.top` and 预连接 `https://tcli.guangqingai.top` (optional, shave the first request's DNS/TLS time). All other lists stay empty: only `wx.request` is used (JSON, the NDJSON stream and the TTS audio), no socket/upload/download/UDP/TCP. The reverse proxy must not buffer `/v1/ai/translate` (see the contract). For local development, DevTools → 详情 → 本地设置 → 不校验合法域名. |
| **Privacy guide** | Admin console → 设置 → 服务内容声明 → 用户隐私保护指引: declare clipboard use (复制结果). Microphone only once voice input is re-enabled. |
| **Upload key** | Admin console → 开发 → 开发管理 → 开发设置 → 小程序代码上传: download the key, store its full text as the repository secret `WX_UPLOAD_PRIVATE_KEY`, and disable the key's IP whitelist (GitHub runners have no fixed IP). Never commit the key. |

## Upload a build

GitHub → Actions → **Mini-program upload** → Run workflow with a version
(`x.y.z`). It type-checks, runs the unit tests, installs miniprogram-ci
outside the repo, writes the key to a temporary file and uploads; pick the
uploaded version as 体验版 in the admin console. Locally:

```sh
npm install --prefix /tmp/mpci miniprogram-ci@2.1.31
MINIPROGRAM_CI_DIR=/tmp/mpci WX_APPID=wx... WX_UPLOAD_KEY=~/.wx-miniprogram/private.wx....key \
  node apps/miniprogram/scripts/upload.mjs --version 0.1.0 --desc "M2 体验版"
```

## Behaviour notes

- **Login**: silent `wx.login` → `POST /v1/auth/wechat`. `INVITE_REQUIRED` →
  invite page → 翻译. Tokens live in storage; refresh is single-flight, a 401
  refreshes once and retries, `REFRESH_INVALID`/`REFRESH_REUSED` log in again.
- **Streaming**: `wx.request` with `enableChunked` + `onChunkReceived`; bytes
  are decoded with `lib/utf8.ts` (no reliance on `TextDecoder`) and split into
  NDJSON lines; unknown line types are ignored. The HTTP status is taken from
  the completed request because DevTools does not report it in
  `onHeadersReceived`. A new submit aborts the running request.
- **Settings** are local-first (`services/settings.ts`, rules in `lib/settings.ts`):
  a change is in force at once, written to the local cache and a pending queue,
  then pushed with `POST /v1/me/settings` (`wx.request` has no PATCH). Offline
  changes are pushed when the network returns or at the next launch. At launch,
  after an invite login and on return to the foreground (at most every 30 s),
  the account's settings are pulled: keys with a pending local change keep the
  local value, the rest take the account's (as the CLI does for
  `explanationLang`). Read them with the typed getters (`accent()`,
  `readingMode()`, …) or `currentSettings()`; `watchSettings` reports changes.
- **Errors** branch on `error.code` only; no network → 需要联网.
- **Theme** (外观): 跟随系统 follows the phone; 跟随时间 is light from
  `themeDayStart` (07:00) to `themeNightStart` (19:00), re-evaluated by a timer
  at each boundary and on return to the foreground; 固定 keeps 浅色 or 深色.
  Pages switch through CSS variables on a root class (works under Skyline and
  WebView); `theme.json` styles the native chrome for the system theme, and
  `services/theme.ts` overrides it when the resolved look differs (tab bar APIs
  only work on tab pages, so the next tab page's show applies a change made
  elsewhere). Only the 宣纸 paper ships (light 宣纸, dark 墨夜).
- **阅读模式** and its 字号 (`readingMode`, `readingFontStep`) are settings;
  `lib/appearance.ts` `readingType()` gives the type sizes for reading pages.
- **学习** (v3): the home reads `GET /v1/learn/summary` on every show (it also
  sets the tab badge); a server without it (404) gets the review summary and
  no scope choice. 开始复习 passes the chosen scope to the session
  (`?scope=notes|stars3`; `all` sends no scope). 周期资料 (`pages/materials`,
  `?kind=daily|digest&date=`) shows only the parts in `materialParts`;
  选词填空 is answered in the app from the material's `exercises.bank`, and a
  right answer is final. 学完了 posts `…/read`. 拓展资料 ticks every item not
  yet in review; 加入复习 posts their indexes (and marks the material read);
  不感兴趣 / 撤销 post `…/dismiss` and take the answer's `extendMuted` into the
  local settings (`applyAccountSettings`). 学习计划 changes the v3 settings
  local-first like every other setting.
- **PDF export**: `POST /v1/exports/pdf` with `wx.request` (arraybuffer; only
  the request domain is whitelisted) → `${USER_DATA_PATH}/exports/<name>.pdf`
  (the `Content-Disposition` name, else the server's naming) → a record in
  storage (导出记录). 发给微信好友 calls `wx.shareFileMessage` first thing in
  the tap handler; 预览 is `wx.openDocument({ fileType: 'pdf', showMenu: true })`
  (its menu saves, opens elsewhere or prints). Files are deleted after 7 days
  (at launch and when 导出记录 opens); 注销 removes the folder. Errors: 429 →
  每小时最多导出 10 次, 422 `TOO_MANY_PAGES` → 超过 40 页, 502 `EXPORT_FAILED`,
  503 `EXPORT_UNAVAILABLE`.
- **Skyline**: pages use `navigationStyle: custom` + `disableScroll` with a
  `scroll-view` body, as Skyline requires. Clients without Skyline fall back to
  WebView automatically; to force WebView everywhere, remove `renderer`,
  `componentFramework` and `rendererOptions` from `app.json`.
