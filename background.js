// Service Worker — background.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'scrape') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab) {
        sendResponse({ error: 'No active tab found.' });
        return;
      }

      const url = tab.url || '';
      if (!url.includes('google.com/maps') && !url.includes('maps.google.com')) {
        sendResponse({ error: 'Please navigate to a Google Maps search results page first.' });
        return;
      }

      chrome.scripting.executeScript(
        {
          target: { tabId: tab.id },
          files: ['content.js']
        },
        () => {
          if (chrome.runtime.lastError) {
            sendResponse({ error: chrome.runtime.lastError.message });
            return;
          }
          // After injecting, send scrape command to content script
          chrome.tabs.sendMessage(tab.id, { action: 'startScrape' }, (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({ error: chrome.runtime.lastError.message });
            } else {
              sendResponse(response);
            }
          });
        }
      );
    });
    return true; // Keep message channel open for async response
  }
});
