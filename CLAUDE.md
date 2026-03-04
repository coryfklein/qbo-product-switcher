# QBO Helper

Chrome extension (Manifest V3) that adds productivity features to QuickBooks Online.

## Structure

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest. Injects content script on `*://*.qbo.intuit.com/*`. Permissions: `storage`, `activeTab`. |
| `content.js` | Content script. Injects company switcher into header and shortcuts into left nav. |
| `content.css` | Styles for injected UI. Uses `!important` to override QBO's inherited styles. |
| `popup.html/js/css` | Extension popup for CRUD management of nav shortcuts. |
| `icon48.png`, `icon128.png` | Extension icons (green circle with white Q). |
| `store-assets/` | Chrome Web Store listing assets (not part of the extension). |

## Key technical details

- **Company switching** works by navigating through `accounts.intuit.com/app/sign-in` with different `asset_alias` values. The `asset_alias` determines which company the server session targets (`Intuit.devx.devx` = sandbox, `Intuit.smallbusiness.qbo` = production). Direct URL or subdomain changes do NOT switch companies.
- **Path preservation** stores the current path in `chrome.storage.local` before navigating to sign-in, then redirects after landing back on QBO.
- **Realm ID detection** reads inline `<script>` tags on QBO pages matching `/realmId["':\s]+["']?(\d{10,20})/` to determine the active company.
- **Shortcuts** are stored in `chrome.storage.sync` and injected after `section.fusion-leftrail-pinned-apps` in the left nav. The extension listens for `chrome.storage.onChanged` to live-update when shortcuts are modified from the popup.
- **QBO's left nav** is a 74px-wide flex column. The pinned section has `height: inherit` from QBO CSS which stretches it; we override with `height: auto !important`.
- The company name element (`[data-id="labelNode"].companyName`) is a static label for regular QBO users, safe to replace with the switcher dropdown.

## Adding a new company

Edit the `COMPANIES` array at the top of `content.js`. Each entry needs: `label`, `tag`, `realmId`, and `signInUrl`.

## Publishing

ZIP for Chrome Web Store upload: `store-assets/qbo-helper.zip`. Regenerate with:
```bash
zip -r store-assets/qbo-helper.zip manifest.json content.js content.css popup.html popup.js popup.css icon48.png icon128.png
```
