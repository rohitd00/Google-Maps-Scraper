// Content Script — content.js
// Scrapes Google Maps sidebar listing cards

(function () {
    // Avoid double-injection
    if (window.__gmapScraperLoaded) return;
    window.__gmapScraperLoaded = true;

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'startScrape') {
            scrapeMaps()
                .then((results) => sendResponse({ success: true, data: results }))
                .catch((err) => sendResponse({ success: false, error: err.message }));
            return true; // async
        }
    });

    async function scrapeMaps() {
        // Find the scrollable sidebar panel
        const panel = findSidebarPanel();
        if (!panel) throw new Error('Could not find Google Maps sidebar. Make sure you have search results open.');

        // Scroll to load all lazy-loaded results
        await autoScroll(panel);

        // Extract data from listing cards
        return extractListings();
    }

    function findSidebarPanel() {
        // Multiple known selectors for the sidebar scroll container
        const selectors = [
            'div[role="feed"]',
            'div.m6QErb.DxyBCb.kA9KIf.dS8AEf',
            'div.m6QErb[aria-label]',
            'div[jsaction*="scroll"]',
        ];
        for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el) return el;
        }
        return null;
    }

    async function autoScroll(panel) {
        return new Promise((resolve) => {
            let lastHeight = 0;
            let stableCount = 0;
            const MAX_STABLE = 5;
            const SCROLL_DELAY = 600;

            const interval = setInterval(() => {
                panel.scrollBy(0, 800);
                const currentHeight = panel.scrollHeight;

                if (currentHeight === lastHeight) {
                    stableCount++;
                    if (stableCount >= MAX_STABLE) {
                        clearInterval(interval);
                        resolve();
                    }
                } else {
                    stableCount = 0;
                    lastHeight = currentHeight;
                }
            }, SCROLL_DELAY);
        });
    }

    function extractListings() {
        const results = [];

        // Primary selector for result cards
        const cards = document.querySelectorAll(
            'div.Nv2PK, div[jsaction*="mouseover"].THOPZb, a[href*="/maps/place/"]'
        );

        // Fallback: grab all place article elements
        const articleCards = document.querySelectorAll('div[role="article"]');
        const targetCards = articleCards.length > 0 ? articleCards : cards;

        const seen = new Set();

        targetCards.forEach((card) => {
            try {
                const result = extractSingleListing(card);
                if (result && result.name && !seen.has(result.name)) {
                    seen.add(result.name);
                    results.push(result);
                }
            } catch (e) {
                // Skip malformed cards
            }
        });

        return results;
    }

    function getText(el, selector) {
        const found = el.querySelector(selector);
        return found ? found.textContent.trim() : '';
    }

    function extractSingleListing(card) {
        // Name
        const nameEl =
            card.querySelector('.qBF1Pd') ||
            card.querySelector('span.fontHeadlineSmall') ||
            card.querySelector('[jsan*="t-text"]') ||
            card.querySelector('div[class*="fontHeadline"]');
        const name = nameEl ? nameEl.textContent.trim() : '';
        if (!name) return null;

        // Rating
        const ratingEl =
            card.querySelector('span[aria-label*="star"]') ||
            card.querySelector('span.MW4etd');
        const rating = ratingEl
            ? (ratingEl.getAttribute('aria-label') || ratingEl.textContent).replace(/[^0-9.]/g, '')
            : '';

        // Review count
        const reviewEl =
            card.querySelector('span[aria-label*="review"]') ||
            card.querySelector('span.UY7F9');
        const reviews = reviewEl
            ? reviewEl.textContent.trim().replace(/[()]/g, '')
            : '';

        // Category / Type — the small grey text lines
        const categoryEls = card.querySelectorAll('.W4Efsd span');
        let category = '';
        let address = '';
        let status = '';

        const textLines = [];
        categoryEls.forEach((el) => {
            const t = el.textContent.trim();
            if (t && t.length > 1) textLines.push(t);
        });

        // Heuristic parsing of the text lines
        for (let i = 0; i < textLines.length; i++) {
            const t = textLines[i];
            if (!category && /^[A-Z][a-z]/.test(t) && t.length < 40 && !/\d/.test(t)) {
                category = t;
            } else if (!address && /\d/.test(t) && t.length > 5) {
                address = t;
            } else if (!status && (t.toLowerCase().includes('open') || t.toLowerCase().includes('close'))) {
                status = t;
            }
        }

        // Phone number
        const phoneMatch = card.innerHTML.match(/(\+?[\d\s\-().]{7,20})/);
        const phone = phoneMatch ? phoneMatch[1].trim() : '';

        // Website link
        const websiteEl =
            card.querySelector('a[data-value="Website"]') ||
            card.querySelector('a[aria-label*="website" i]') ||
            card.querySelector('a[href*="http"]:not([href*="google"])');
        const website = websiteEl ? websiteEl.href : '';

        // Google Maps URL for this place
        const mapsLinkEl =
            card.closest('a[href*="/maps/place/"]') ||
            card.querySelector('a[href*="/maps/place/"]');
        const mapsUrl = mapsLinkEl ? mapsLinkEl.href : window.location.href;

        return {
            name,
            category,
            rating,
            reviews,
            address,
            phone,
            website,
            status,
            mapsUrl,
        };
    }
})();
