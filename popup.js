// Popup JavaScript
document.addEventListener('DOMContentLoaded', async () => {
    // Load extension counts
    await loadExtensionCounts();
    
    // Setup button click
    document.getElementById('open-dashboard').addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'openDashboard' });
        window.close();
    });
});

async function loadExtensionCounts() {
    try {
        const extensions = await chrome.management.getAll();
        const total = extensions.length;
        const active = extensions.filter(e => e.enabled).length;
        
        document.getElementById('total-count').textContent = total;
        document.getElementById('active-count').textContent = active;
    } catch (error) {
        console.error('Error loading extensions:', error);
        document.getElementById('total-count').textContent = '?';
        document.getElementById('active-count').textContent = '?';
    }
}
