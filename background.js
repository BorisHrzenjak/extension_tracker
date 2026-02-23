// Background Service Worker
chrome.runtime.onInstalled.addListener(() => {
    console.log('Extension Tracker Dashboard installed');
});

// Open dashboard when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
    chrome.tabs.create({
        url: chrome.runtime.getURL('dashboard.html')
    });
});

// Listen for messages from popup or dashboard
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'openDashboard') {
        chrome.tabs.create({
            url: chrome.runtime.getURL('dashboard.html')
        });
        sendResponse({ success: true });
    }
    return true;
});
