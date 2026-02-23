# 🗺️ Google Maps Scraper — Chrome Extension

A **Manifest V3 Chrome Extension** that scrapes all visible listing results from a Google Maps search page and exports the data as a formatted `.xlsx` Excel file — directly to your Downloads folder.

---

## ✨ Features

- 🔍 **Scrapes all listings** from any Google Maps search (restaurants, hotels, shops, etc.)
- 📜 **Auto-scrolls** the sidebar to load lazy-loaded results
- 📊 **Exports to Excel** with formatted headers, frozen top row, and alternate row shading
- 🌐 **Works offline** — SheetJS is bundled, no internet required at runtime
- 🎨 **Clean dark UI** with live result counter and status indicators

---

## 📋 Data Captured Per Listing

| Field | Description |
|---|---|
| Name | Business / place name |
| Category | Type of business |
| Rating | Star rating (e.g. 4.3) |
| Reviews | Number of reviews |
| Address | Street address |
| Phone | Phone number |
| Website | External website URL |
| Status | Open / Closed |
| Google Maps URL | Direct link to the place |

---

## 🚀 Installation

1. Clone or download this repository
2. Open **Chrome** → go to `chrome://extensions`
3. Enable **Developer Mode** (toggle in top-right corner)
4. Click **"Load unpacked"**
5. Select the project folder (`Google-Maps-Scraper/`)
6. The 🗺️ icon will appear in your Chrome toolbar

---

## 🧑‍💻 Usage

1. Go to [maps.google.com](https://maps.google.com)
2. Search for any places — e.g. `coffee shops in Mumbai`
3. Wait for the sidebar results to load
4. Click the **Maps Scraper** extension icon in the toolbar
5. Click **"Start Scraping"** — the extension auto-scrolls to capture all listings
6. Watch the live counter as results are found
7. Click **"Download Excel"** to save a `.xlsx` file

---

## 📁 Project Structure

```
Google-Maps-Scraper/
├── manifest.json        # MV3 manifest
├── background.js        # Service worker
├── content.js           # DOM scraper (auto-scroll + data extraction)
├── popup.html           # Extension popup
├── popup.css            # Dark UI styles
├── popup.js             # Popup logic + Excel export
├── lib/
│   └── xlsx.min.js      # SheetJS (bundled)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## ⚠️ Notes

- Google Maps periodically updates its HTML structure. If 0 results are returned, the CSS selectors in `content.js` may need updating.
- This extension is for personal/research use. Please review [Google's Terms of Service](https://policies.google.com/terms) before large-scale scraping.

---

## 🛠️ Built With

- **Manifest V3** Chrome Extension APIs
- **SheetJS (xlsx)** for Excel generation
- Vanilla HTML / CSS / JavaScript

---

## 📄 License

MIT
