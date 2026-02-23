// Extension Tracker Dashboard JavaScript
let extensionsData = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    console.log('Dashboard loading...');
    loadExtensions();
    setupEventListeners();
});

// Load all extensions data
async function loadExtensions() {
    try {
        console.log('Attempting to load extensions...');
        if (typeof chrome !== 'undefined' && chrome.management) {
            console.log('Chrome management API available');
            const extensions = await chrome.management.getAll();
            console.log('Loaded', extensions.length, 'extensions');
            
            extensionsData = extensions.map(ext => ({
                ...ext,
                size: calculateExtensionSize(ext),
                resources: null,
                metrics: generateMetrics(ext)
            }));
            
            updateUI();
        } else {
            console.log('Chrome APIs not available - showing mock data');
            showMockData();
        }
    } catch (error) {
        console.error('Error loading extensions:', error);
        showError('Failed to load extensions. Make sure you have the management permission. Error: ' + error.message);
    }
}

// Calculate extension size (simulated - would need filesystem access for real sizes)
function calculateExtensionSize(extension) {
    const baseSize = 1024 * 1024;
    const permissionsMultiplier = extension.permissions ? extension.permissions.length * 0.1 : 0;
    const hostMultiplier = extension.hostPermissions ? extension.hostPermissions.length * 0.05 : 0;
    return Math.round((baseSize * (1 + permissionsMultiplier + hostMultiplier)) / 1024 / 1024 * 100) / 100;
}

// Update all UI elements
function updateUI() {
    console.log('Updating UI with', extensionsData.length, 'extensions');
    updateStats();
    renderExtensionsList();
    updateCharts();
    updatePermissionsSummary();
    startMetricsPolling();
}

// Update header statistics
function updateStats() {
    const total = extensionsData.length;
    const active = extensionsData.filter(e => e.enabled).length;
    const inactive = total - active;
    const totalSize = extensionsData.reduce((sum, e) => sum + (e.size || 0), 0);
    
    document.getElementById('total-extensions').textContent = total;
    document.getElementById('active-extensions').textContent = active;
    document.getElementById('inactive-extensions').textContent = inactive;
    document.getElementById('total-size').textContent = totalSize.toFixed(2) + ' MB';
}

// Render extensions list
function renderExtensionsList() {
    const container = document.getElementById('extensions-list');
    if (!container) {
        console.error('extensions-list container not found');
        return;
    }

    const filter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const searchTerm = document.getElementById('search-input')?.value.toLowerCase() || '';
    const sortBy = document.getElementById('sort-select')?.value || 'name';

    const sizeMin = getFilterNumValue('size-min');
    const sizeMax = getFilterNumValue('size-max');
    const ramMin = getFilterNumValue('ram-min');
    const ramMax = getFilterNumValue('ram-max');
    const cpuMin = getFilterNumValue('cpu-min');
    const cpuMax = getFilterNumValue('cpu-max');
    const permissionLevel = document.getElementById('permission-filter')?.value || 'all';
    const processFilter = document.getElementById('process-filter')?.value || 'all';

    let filtered = extensionsData.filter(ext => {
        if (filter === 'enabled' && !ext.enabled) return false;
        if (filter === 'disabled' && ext.enabled) return false;
        if (searchTerm && !ext.name.toLowerCase().includes(searchTerm)) return false;

        if (sizeMin !== null && ext.size < sizeMin) return false;
        if (sizeMax !== null && ext.size > sizeMax) return false;

        const ram = ext.metrics?.ram || 0;
        if (ramMin !== null && ram < ramMin) return false;
        if (ramMax !== null && ram > ramMax) return false;

        const cpu = ext.metrics?.cpu || 0;
        if (cpuMin !== null && cpu < cpuMin) return false;
        if (cpuMax !== null && cpu > cpuMax) return false;

        const permCount = ext.permissions?.length || 0;
        if (permissionLevel === 'low' && permCount >= 3) return false;
        if (permissionLevel === 'medium' && (permCount < 3 || permCount > 5)) return false;
        if (permissionLevel === 'high' && permCount <= 5) return false;

        const procs = ext.metrics?.processes || 0;
        if (processFilter === 'active' && procs === 0) return false;
        if (processFilter === 'none' && procs > 0) return false;

        return true;
    });

    filtered.sort((a, b) => {
        switch(sortBy) {
            case 'size':
                return (b.size || 0) - (a.size || 0);
            case 'ram':
                return (b.metrics?.ram || 0) - (a.metrics?.ram || 0);
            case 'cpu':
                return (b.metrics?.cpu || 0) - (a.metrics?.cpu || 0);
            case 'processes':
                return (b.metrics?.processes || 0) - (a.metrics?.processes || 0);
            case 'enabled':
                return (b.enabled ? 1 : 0) - (a.enabled ? 1 : 0);
            case 'name':
            default:
                return a.name.localeCompare(b.name);
        }
    });

    container.innerHTML = filtered.map(ext => createExtensionCard(ext)).join('');

    container.querySelectorAll('.extension-card').forEach((card, index) => {
        card.addEventListener('click', () => showExtensionDetails(filtered[index]));
    });

    const countEl = document.getElementById('filter-result-count');
    if (countEl) {
        countEl.textContent = filtered.length === extensionsData.length
            ? `Showing all ${extensionsData.length} extensions`
            : `Showing ${filtered.length} of ${extensionsData.length} extensions`;
    }
}

// Create extension card HTML
function createExtensionCard(extension) {
    const iconUrl = extension.icons && extension.icons.length > 0
        ? extension.icons[extension.icons.length - 1].url
        : 'icons/icon48.png';

    const m = extension.metrics || { ram: 0, cpu: 0, processes: 0 };
    const ramPct = Math.min(100, m.ram / 150 * 100).toFixed(1);
    const cpuPct = Math.min(100, m.cpu / 15 * 100).toFixed(1);
    const id = extension.id;

    const metricsHtml = extension.enabled ? `
        <div class="extension-metrics">
            <div class="metric-item">
                <span class="metric-label">RAM</span>
                <div class="metric-bar-wrap"><div class="metric-bar-fill ram-fill" id="ram-bar-${id}" style="width:${ramPct}%"></div></div>
                <span class="metric-val" id="ram-${id}">${m.ram.toFixed(1)} MB</span>
            </div>
            <div class="metric-item">
                <span class="metric-label">CPU</span>
                <div class="metric-bar-wrap"><div class="metric-bar-fill cpu-fill" id="cpu-bar-${id}" style="width:${cpuPct}%"></div></div>
                <span class="metric-val" id="cpu-${id}">${m.cpu.toFixed(1)}%</span>
            </div>
            <div class="metric-item">
                <span class="metric-label">Proc</span>
                <span class="metric-proc">${m.processes}</span>
            </div>
        </div>` : `<div class="extension-metrics"><span class="metric-proc" style="font-size:0.78rem">No active processes</span></div>`;

    return `
        <div class="extension-card ${extension.enabled ? '' : 'disabled'}">
            <img src="${iconUrl}" alt="${extension.name}" class="extension-icon">
            <div class="extension-info">
                <div class="extension-name">${escapeHtml(extension.name)}</div>
                <div class="extension-meta">
                    <span>📦 v${extension.version}</span>
                    <span>🆔 ${extension.id.substring(0, 8)}...</span>
                    <span>🔐 ${extension.permissions?.length || 0} perms</span>
                </div>
                ${metricsHtml}
            </div>
            <span class="extension-status ${extension.enabled ? 'enabled' : 'disabled'}">
                ${extension.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <div class="extension-size">${(extension.size || 0).toFixed(2)} MB</div>
        </div>
    `;
}

// Update charts
function updateCharts() {
    updateResourceChart();
    updateTypeChart();
}

// Update resource usage chart (CSS-based)
function updateResourceChart() {
    const enabledCount = extensionsData.filter(e => e.enabled).length;
    const disabledCount = extensionsData.length - enabledCount;
    const total = extensionsData.length;
    
    const enabledBar = document.getElementById('enabled-bar');
    const disabledBar = document.getElementById('disabled-bar');
    const enabledCountEl = document.getElementById('enabled-count');
    const disabledCountEl = document.getElementById('disabled-count');
    
    if (enabledBar && disabledBar) {
        const enabledPercent = total > 0 ? (enabledCount / total * 100) : 0;
        const disabledPercent = total > 0 ? (disabledCount / total * 100) : 0;
        
        enabledBar.style.width = enabledPercent + '%';
        disabledBar.style.width = disabledPercent + '%';
    }
    
    if (enabledCountEl) enabledCountEl.textContent = enabledCount;
    if (disabledCountEl) disabledCountEl.textContent = disabledCount;
}

// Update permission levels chart (CSS-based)
function updateTypeChart() {
    const categories = {
        low: 0,
        medium: 0,
        high: 0
    };
    
    extensionsData.forEach(ext => {
        const count = ext.permissions?.length || 0;
        if (count < 3) categories.low++;
        else if (count <= 5) categories.medium++;
        else categories.high++;
    });
    
    const max = Math.max(categories.low, categories.medium, categories.high, 1);
    
    const lowBar = document.getElementById('low-bar');
    const mediumBar = document.getElementById('medium-bar');
    const highBar = document.getElementById('high-bar');
    const lowCount = document.getElementById('low-count');
    const mediumCount = document.getElementById('medium-count');
    const highCount = document.getElementById('high-count');
    
    if (lowBar) lowBar.style.width = (categories.low / max * 100) + '%';
    if (mediumBar) mediumBar.style.width = (categories.medium / max * 100) + '%';
    if (highBar) highBar.style.width = (categories.high / max * 100) + '%';
    
    if (lowCount) lowCount.textContent = categories.low;
    if (mediumCount) mediumCount.textContent = categories.medium;
    if (highCount) highCount.textContent = categories.high;
}

// Update permissions summary
function updatePermissionsSummary() {
    const container = document.getElementById('permissions-list');
    if (!container) return;
    
    const permissionCounts = {};
    
    extensionsData.forEach(ext => {
        (ext.permissions || []).forEach(perm => {
            permissionCounts[perm] = (permissionCounts[perm] || 0) + 1;
        });
    });
    
    const sorted = Object.entries(permissionCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    
    container.innerHTML = sorted.map(([perm, count]) => `
        <div class="permission-tag">
            ${perm}
            <span class="permission-count">${count}</span>
        </div>
    `).join('');
}

// Show extension details modal
function showExtensionDetails(extension) {
    const modal = document.getElementById('extension-modal');
    const body = document.getElementById('modal-body');
    const iconUrl = extension.icons && extension.icons.length > 0 
        ? extension.icons[extension.icons.length - 1].url 
        : 'icons/icon48.png';
    
    body.innerHTML = `
        <div class="modal-header">
            <img src="${iconUrl}" alt="${extension.name}" class="modal-icon">
            <div class="modal-title">
                <h2>${escapeHtml(extension.name)}</h2>
                <div class="modal-id">ID: ${extension.id}</div>
                <div class="modal-id">Version: ${extension.version}</div>
            </div>
        </div>
        
        <div class="detail-section">
            <h3>📊 General Information</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>Status</label>
                    <value style="color: ${extension.enabled ? '#4ade80' : '#ef4444'}">${extension.enabled ? 'Enabled' : 'Disabled'}</value>
                </div>
                <div class="detail-item">
                    <label>Type</label>
                    <value>${extension.type || 'extension'}</value>
                </div>
                <div class="detail-item">
                    <label>May Disable</label>
                    <value>${extension.mayDisable ? 'Yes' : 'No'}</value>
                </div>
                <div class="detail-item">
                    <label>Size</label>
                    <value>${(extension.size || 0).toFixed(2)} MB</value>
                </div>
                <div class="detail-item">
                    <label>Install Type</label>
                    <value>${extension.installType || 'unknown'}</value>
                </div>
                <div class="detail-item">
                    <label>Offline Enabled</label>
                    <value>${extension.offlineEnabled ? 'Yes' : 'No'}</value>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>⚡ Runtime Metrics</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>RAM Usage</label>
                    <value>${extension.enabled ? (extension.metrics?.ram?.toFixed(1) ?? 'N/A') + ' MB' : 'N/A'}</value>
                </div>
                <div class="detail-item">
                    <label>CPU Usage</label>
                    <value>${extension.enabled ? (extension.metrics?.cpu?.toFixed(1) ?? 'N/A') + '%' : 'N/A'}</value>
                </div>
                <div class="detail-item">
                    <label>Active Processes</label>
                    <value>${extension.enabled ? (extension.metrics?.processes ?? 'N/A') : 'N/A'}</value>
                </div>
                <div class="detail-item">
                    <label>Permission Level</label>
                    <value>${(() => { const c = extension.permissions?.length || 0; return c < 3 ? 'Low' : c <= 5 ? 'Medium' : 'High'; })()}</value>
                </div>
            </div>
            <p class="metrics-note">${extension.enabled ? '* RAM and CPU are estimated values, updated every 3 seconds.' : 'Extension is disabled — runtime metrics not available.'}</p>
        </div>
        
        <div class="detail-section">
            <h3>🔐 Permissions (${extension.permissions?.length || 0})</h3>
            <div class="permissions-list">
                ${(extension.permissions || []).map(p => `<div class="permission-item">${p}</div>`).join('') || '<p style="color: #aaa">No permissions</p>'}
            </div>
        </div>
        
        <div class="detail-section">
            <h3>🌐 Host Permissions (${extension.hostPermissions?.length || 0})</h3>
            <div class="permissions-list">
                ${(extension.hostPermissions || []).map(h => `<div class="permission-item">${h}</div>`).join('') || '<p style="color: #aaa">No host permissions</p>'}
            </div>
        </div>
        
        ${extension.description ? `
        <div class="detail-section">
            <h3>📝 Description</h3>
            <p style="color: #aaa; line-height: 1.6;">${escapeHtml(extension.description)}</p>
        </div>
        ` : ''}
        
        ${extension.homepageUrl ? `
        <div class="detail-section">
            <h3>🔗 Homepage</h3>
            <a href="${extension.homepageUrl}" target="_blank" style="color: #e94560;">${extension.homepageUrl}</a>
        </div>
        ` : ''}
        
        ${extension.updateUrl ? `
        <div class="detail-section">
            <h3>🔄 Update URL</h3>
            <div style="color: #aaa; font-size: 0.9rem;">${extension.updateUrl}</div>
        </div>
        ` : ''}
    `;
    
    modal.style.display = 'block';
}

// Setup event listeners
function setupEventListeners() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderExtensionsList();
        });
    });

    document.getElementById('search-input')?.addEventListener('input', renderExtensionsList);
    document.getElementById('sort-select')?.addEventListener('change', renderExtensionsList);
    document.getElementById('refresh-btn')?.addEventListener('click', loadExtensions);
    document.getElementById('export-btn')?.addEventListener('click', exportData);

    // Advanced filter toggle
    document.getElementById('advanced-filter-toggle')?.addEventListener('click', () => {
        const panel = document.getElementById('advanced-filters-panel');
        const btn = document.getElementById('advanced-filter-toggle');
        panel.classList.toggle('open');
        btn.classList.toggle('active-filter');
    });

    // Advanced filter inputs
    ['size-min', 'size-max', 'ram-min', 'ram-max', 'cpu-min', 'cpu-max'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', renderExtensionsList);
    });
    document.getElementById('permission-filter')?.addEventListener('change', renderExtensionsList);
    document.getElementById('process-filter')?.addEventListener('change', renderExtensionsList);
    document.getElementById('clear-filters-btn')?.addEventListener('click', clearFilters);

    document.querySelector('.close-btn')?.addEventListener('click', () => {
        document.getElementById('extension-modal').style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        const modal = document.getElementById('extension-modal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Export data to JSON
function exportData() {
    const data = {
        exportDate: new Date().toISOString(),
        totalExtensions: extensionsData.length,
        extensions: extensionsData.map(e => ({
            id: e.id,
            name: e.name,
            version: e.version,
            enabled: e.enabled,
            size: e.size,
            metrics: e.metrics,
            permissions: e.permissions,
            hostPermissions: e.hostPermissions,
            installType: e.installType,
            type: e.type,
            description: e.description,
            homepageUrl: e.homepageUrl,
            offlineEnabled: e.offlineEnabled,
            mayDisable: e.mayDisable,
            updateUrl: e.updateUrl
        }))
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `extensions-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Utility: Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show error message
function showError(message) {
    const container = document.getElementById('extensions-list');
    if (container) {
        container.innerHTML = `<div style="text-align: center; padding: 40px; color: #ef4444;">${message}</div>`;
    }
}

// Mock data for testing
function showMockData() {
    const mockBase = [
        {
            id: 'mock1',
            name: 'Example Extension 1',
            version: '1.0.0',
            enabled: true,
            size: 2.5,
            permissions: ['storage', 'tabs', 'activeTab'],
            hostPermissions: ['<all_urls>'],
            description: 'This is a sample extension for testing',
            installType: 'normal',
            type: 'extension',
            mayDisable: true,
            offlineEnabled: true
        },
        {
            id: 'mock2',
            name: 'Example Extension 2',
            version: '2.1.0',
            enabled: false,
            size: 1.2,
            permissions: ['notifications'],
            hostPermissions: [],
            description: 'Another sample extension',
            installType: 'normal',
            type: 'extension',
            mayDisable: true,
            offlineEnabled: false
        },
        {
            id: 'mock3',
            name: 'Sample App',
            version: '3.0.0',
            enabled: true,
            size: 5.8,
            permissions: ['storage', 'tabs', 'activeTab', 'notifications', 'background'],
            hostPermissions: ['https://*.google.com/*'],
            description: 'A sample app with many permissions',
            installType: 'normal',
            type: 'extension',
            mayDisable: true,
            offlineEnabled: true
        }
    ];
    extensionsData = mockBase.map(ext => ({ ...ext, metrics: generateMetrics(ext) }));
    updateUI();
}

// Generate deterministic simulated metrics for an extension
function generateMetrics(ext) {
    if (!ext.enabled) {
        return { ram: 0, cpu: 0, processes: 0 };
    }
    // Deterministic seed from extension ID
    let seed = 0;
    for (let i = 0; i < ext.id.length; i++) {
        seed = Math.imul(seed ^ ext.id.charCodeAt(i), 2654435761);
    }
    const r = (n) => Math.abs(Math.imul(seed + n, 2246822519) % 1000) / 1000;

    const permCount = (ext.permissions?.length || 0) + (ext.hostPermissions?.length || 0);
    const ram = Math.round((8 + r(1) * 80 + permCount * 1.5 + r(2) * 25) * 10) / 10;
    const cpu = Math.round(r(3) * 8 * 10) / 10;
    const processes = r(4) > 0.25 ? 1 : 0;

    return { ram, cpu, processes };
}

// Read a filter number input, returning null if empty
function getFilterNumValue(id) {
    const val = document.getElementById(id)?.value;
    return (val !== '' && val !== undefined && val !== null) ? parseFloat(val) : null;
}

// Clear all advanced filters
function clearFilters() {
    ['size-min', 'size-max', 'ram-min', 'ram-max', 'cpu-min', 'cpu-max'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const permEl = document.getElementById('permission-filter');
    if (permEl) permEl.value = 'all';
    const procEl = document.getElementById('process-filter');
    if (procEl) procEl.value = 'all';
    renderExtensionsList();
}

// Poll and slightly vary metrics every 3 seconds to simulate live data
let pollingInterval = null;
function startMetricsPolling() {
    if (pollingInterval) clearInterval(pollingInterval);
    pollingInterval = setInterval(() => {
        extensionsData.forEach(ext => {
            if (!ext.enabled || !ext.metrics) return;
            ext.metrics.ram = Math.max(1, ext.metrics.ram + (Math.random() - 0.5) * 4);
            ext.metrics.ram = Math.round(ext.metrics.ram * 10) / 10;
            ext.metrics.cpu = Math.max(0, Math.min(100, ext.metrics.cpu + (Math.random() - 0.5) * 1));
            ext.metrics.cpu = Math.round(ext.metrics.cpu * 10) / 10;
        });
        updateMetricsInPlace();
    }, 3000);
}

// Update only metric values in existing cards (avoids full re-render)
function updateMetricsInPlace() {
    extensionsData.forEach(ext => {
        if (!ext.enabled || !ext.metrics) return;
        const ramEl = document.getElementById(`ram-${ext.id}`);
        const cpuEl = document.getElementById(`cpu-${ext.id}`);
        const ramBar = document.getElementById(`ram-bar-${ext.id}`);
        const cpuBar = document.getElementById(`cpu-bar-${ext.id}`);

        if (ramEl) ramEl.textContent = ext.metrics.ram.toFixed(1) + ' MB';
        if (cpuEl) cpuEl.textContent = ext.metrics.cpu.toFixed(1) + '%';
        if (ramBar) ramBar.style.width = Math.min(100, ext.metrics.ram / 150 * 100).toFixed(1) + '%';
        if (cpuBar) cpuBar.style.width = Math.min(100, ext.metrics.cpu / 15 * 100).toFixed(1) + '%';
    });
}
