// popup.js — Popup logic, messaging, and Excel export via SheetJS

let scrapedData = [];

const scrapeBtn = document.getElementById('scrapeBtn');
const scrapeBtnText = document.getElementById('scrapeBtnText');
const downloadBtn = document.getElementById('downloadBtn');
const spinner = document.getElementById('spinner');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const messageArea = document.getElementById('messageArea');
const messageText = document.getElementById('messageText');
const resultCount = document.getElementById('resultCount');
const statsRow = document.getElementById('statsRow');

// ── On popup open: check active tab URL ──────────────────────────
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = (tabs[0] && tabs[0].url) || '';
    if (url.includes('google.com/maps') || url.includes('maps.google.com')) {
        if (url.includes('/search/') || url.includes('?q=') || url.includes('&q=')) {
            setStatus('green', '✓ Google Maps search detected — ready!');
        } else {
            setStatus('warning', 'On Google Maps — search for places first');
        }
    } else {
        setStatus('error', 'Not on Google Maps');
        scrapeBtn.disabled = true;
        showMessage('Please open Google Maps and search for something (e.g. "restaurants in Delhi") first.', 'error');
    }
});

// ── Scrape button ────────────────────────────────────────────────
scrapeBtn.addEventListener('click', () => {
    setScraping(true);
    setStatus('loading', 'Scrolling & harvesting results…');
    hideMessage();

    chrome.runtime.sendMessage({ action: 'scrape' }, (response) => {
        setScraping(false);

        if (chrome.runtime.lastError) {
            setStatus('error', 'Extension error');
            showMessage(chrome.runtime.lastError.message, 'error');
            return;
        }

        if (!response) {
            setStatus('error', 'No response from page');
            showMessage('Could not talk to the page. Try refreshing Google Maps and try again.', 'error');
            return;
        }

        if (!response.success) {
            setStatus('error', 'Scraping failed');
            showMessage(response.error || 'Unknown error during scraping.', 'error');
            return;
        }

        scrapedData = response.data || [];
        const count = scrapedData.length;
        resultCount.textContent = count;
        statsRow.style.display = 'flex';

        if (count === 0) {
            setStatus('warning', 'No listings found');
            showMessage('No listings captured. Make sure the sidebar shows search results and scroll down a bit before scraping.', 'error');
        } else {
            setStatus('green', `✓ ${count} listing${count !== 1 ? 's' : ''} captured!`);
            showMessage(`${count} result${count !== 1 ? 's' : ''} ready. Click "Download Excel" to export.`, 'success');
            downloadBtn.disabled = false;
        }
    });
});

// ── Download button ──────────────────────────────────────────────
downloadBtn.addEventListener('click', () => {
    if (!scrapedData.length) return;
    try {
        exportToExcel(scrapedData);
        showMessage('📥 Excel file saved to your Downloads folder!', 'success');
    } catch (err) {
        showMessage('Export failed: ' + err.message, 'error');
    }
});

// ── Excel Export (SheetJS) ───────────────────────────────────────
function exportToExcel(data) {
    const HEADERS = ['Name', 'Category', 'Rating', 'Reviews', 'Address', 'Phone', 'Website', 'Status', 'Google Maps URL'];
    const KEYS = ['name', 'category', 'rating', 'reviews', 'address', 'phone', 'website', 'status', 'mapsUrl'];

    // Build array-of-arrays
    const aoa = [
        HEADERS,
        ...data.map(row => KEYS.map(k => row[k] || ''))
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);

    // Column widths (characters)
    ws['!cols'] = [28, 20, 8, 10, 36, 16, 36, 14, 55].map(w => ({ wch: w }));

    // Freeze top row
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };

    // Bold + green header cells
    const headerStyle = {
        font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
        fill: { patternType: 'solid', fgColor: { rgb: '16A34A' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: false },
        border: {
            bottom: { style: 'medium', color: { rgb: '15803D' } }
        }
    };

    HEADERS.forEach((_, c) => {
        const ref = XLSX.utils.encode_cell({ r: 0, c });
        if (ws[ref]) ws[ref].s = headerStyle;
    });

    // Alternate row shading for data rows
    const lightFill = { patternType: 'solid', fgColor: { rgb: 'F0FDF4' } };
    data.forEach((_, r) => {
        if (r % 2 === 0) return; // only shade odd rows
        KEYS.forEach((_, c) => {
            const ref = XLSX.utils.encode_cell({ r: r + 1, c });
            if (!ws[ref]) ws[ref] = { t: 's', v: '' };
            ws[ref].s = { fill: lightFill };
        });
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Google Maps Results');

    // Timestamp the filename
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
    XLSX.writeFile(wb, `google_maps_results_${ts}.xlsx`);
}

// ── UI Helpers ───────────────────────────────────────────────────
function setStatus(type, text) {
    statusText.textContent = text;
    statusDot.className = 'status-dot' + (type !== 'green' ? ` ${type}` : '');
}

function setScraping(active) {
    scrapeBtn.disabled = active;
    spinner.style.display = active ? 'block' : 'none';
    scrapeBtnText.textContent = active ? 'Scraping…' : 'Start Scraping';
    scrapeBtn.querySelector('.btn-icon').style.display = active ? 'none' : 'flex';
}

function showMessage(text, type = 'info') {
    messageArea.style.display = 'block';
    messageText.textContent = text;
    messageArea.className = `message-area ${type}`;
}

function hideMessage() {
    messageArea.style.display = 'none';
}
