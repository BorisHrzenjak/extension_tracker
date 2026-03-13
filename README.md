# Extension Tracker Dashboard

A comprehensive Chrome extension that provides detailed information about all your installed Chrome extensions, including their sizes, resource usage, permissions, and more.

<img width="1919" height="907" alt="image" src="https://github.com/user-attachments/assets/e3f173c3-6593-473e-8537-d4cac3b0b823" />


## Features

### 📊 Detailed Dashboard
- **Complete Extension List**: View all installed extensions (enabled and disabled)
- **Resource Monitoring**: Track which extensions are active and their resource usage
- **Size Analysis**: Estimated storage footprint for each extension
- **Permission Analysis**: Complete breakdown of permissions and host access
- **Search & Filter**: Easily find specific extensions by name or status
- **Export Functionality**: Export all extension data to JSON

### 🎨 Modern UI
- Dark theme with gradient accents
- Responsive design that works on all screen sizes
- Interactive charts showing extension statistics
- Detailed modal views for each extension
- Smooth animations and transitions

### 📈 Statistics
- Total number of extensions
- Active vs. inactive count
- Combined storage size
- Permission distribution
- Extension categorization by permission level

## Installation

### Method 1: Developer Mode (Recommended)

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top-right corner
3. Click "Load unpacked"
4. Select the `extension-tracker` folder containing this extension
5. The extension will be installed and you can access it by clicking the icon or opening the dashboard

### Method 2: Create Icons (Optional)

The extension requires PNG icons. You can convert the provided SVG or create your own:

1. Convert `icons/icon.svg` to PNG format at sizes: 16x16, 32x32, 48x48, 128x128
2. Name them: `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`
3. Place them in the `icons/` folder

Quick conversion using ImageMagick (if installed):
```bash
cd icons
convert icon.svg -resize 16x16 icon16.png
convert icon.svg -resize 32x32 icon32.png
convert icon.svg -resize 48x48 icon48.png
convert icon.svg -resize 128x128 icon128.png
```

Or use online converters like:
- https://convertio.co/svg-png/
- https://cloudconvert.com/svg-to-png

## Usage

1. **Click the Extension Icon**: Opens a quick popup showing extension counts
2. **Click "Open Dashboard"**: Opens the full dashboard in a new tab
3. **Browse Extensions**: View all extensions with their details
4. **Click any Extension**: Opens detailed modal with complete information
5. **Search**: Use the search bar to find specific extensions
6. **Filter**: Use buttons to show only enabled or disabled extensions
7. **Sort**: Sort by name, size, or status
8. **Export**: Click "Export JSON" to save all extension data

## Dashboard Sections

### Header Stats
- Total extensions count
- Active extensions
- Inactive extensions  
- Total storage size

### Extensions List
- Icon and name
- Version number
- Extension ID (first 8 chars)
- Number of permissions
- Enabled/disabled status
- Estimated size

### Sidebar Charts
- **Resource Usage Chart**: Doughnut chart showing enabled vs disabled
- **Extension Types Chart**: Bar chart categorizing by permission count
- **Common Permissions**: List of most-used permissions across extensions

### Extension Details Modal
- Full extension information
- Complete permissions list
- Host permissions
- Installation details
- Description

## Permissions Required

- `management`: Access extension information (required)
- `processes`: Monitor resource usage (optional, enhances functionality)
- `storage`: Save preferences (optional)
- `tabs`: Open dashboard in new tab

## File Structure

```
extension-tracker/
├── manifest.json        # Extension configuration
├── background.js        # Service worker
├── dashboard.html       # Main dashboard page
├── dashboard.css        # Dashboard styles
├── dashboard.js         # Dashboard functionality
├── popup.html           # Extension popup
├── popup.js             # Popup functionality
├── icons/
│   └── icon.svg         # Extension icon (convert to PNG)
└── README.md            # This file
```

## Notes

- Extension sizes are estimates based on permission complexity (actual file system access is restricted by Chrome for security)
- Resource monitoring requires the `processes` permission which may not be available in all Chrome versions
- The extension only reads information and does not modify other extensions
- All data is processed locally - no external servers are contacted

## Troubleshooting

**"Management permission denied"**
- Make sure you loaded the extension in Developer mode
- Check that the manifest.json has the correct permissions

**Icons not showing**
- Convert the SVG icons to PNG format as described in Installation

**Dashboard not opening**
- Check browser console for errors
- Ensure all files are in the correct location
- Try refreshing the extension in chrome://extensions

## License

MIT License - Feel free to modify and distribute!
