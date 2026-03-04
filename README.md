# QBO Helper

A Chrome extension that adds productivity features to QuickBooks Online.

## Features

### Company Switcher

If you have multiple QBO companies (e.g. a Sandbox for development and a Production company), switching between them normally requires navigating through the Intuit Account Manager. QBO Helper replaces the static company name in the header with a dropdown that lets you switch in one click.

The switcher preserves your current page, so if you're looking at Chart of Accounts in one company, you'll land on Chart of Accounts in the other.

### Nav Shortcuts

Add custom shortcuts to the QBO left sidebar. Click the extension icon to manage shortcuts. You can:

- **Add current page** - one click to bookmark whatever QBO page you're on
- **Add manually** - enter a name and path (e.g. `/app/txnSearch?TRANSACTION_TYPE=8` for the Journals view)
- **Edit or delete** existing shortcuts

Shortcuts appear in the left nav below the Pinned section.

## Installation

1. Clone or download this repository
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (toggle in the top right)
4. Click **Load unpacked** and select this directory

## Configuration

### Company Switcher

Edit the `COMPANIES` array at the top of `content.js` with your company details:

```js
const COMPANIES = [
  {
    label: "My Sandbox",
    tag: "Sandbox",
    realmId: "1234567890123456",       // Company ID from QBO
    signInUrl: "https://accounts.intuit.com/app/sign-in?app_group=QBO&asset_alias=Intuit.devx.devx&app_environment=prod",
  },
  {
    label: "My Production Co",
    tag: "Production",
    realmId: "9876543210987654",
    signInUrl: "https://accounts.intuit.com/app/sign-in?app_group=QBO&asset_alias=Intuit.smallbusiness.qbo",
  },
];
```

To find your **realmId** (Company ID): in QBO, go to Settings > Account and Settings. The Company ID is shown under the company name.

The **signInUrl** determines which company the Intuit sign-in flow targets:
- Sandbox companies: use `asset_alias=Intuit.devx.devx`
- Production companies: use `asset_alias=Intuit.smallbusiness.qbo`

### Nav Shortcuts

Managed entirely through the extension popup (click the extension icon). No code changes needed.

## How It Works

- **Content script** (`content.js`) runs on `*.qbo.intuit.com` pages and injects the switcher and shortcuts into the QBO UI
- **Popup** (`popup.html/js`) provides the CRUD interface for shortcuts, stored in `chrome.storage.sync`
- Company switching works by navigating through the Intuit sign-in flow with the appropriate `asset_alias` parameter, which sets the server-side session to the target company
