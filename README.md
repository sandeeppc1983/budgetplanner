# Monthly Budget Planner

A complete Progressive Web App (PWA) for tracking monthly income and expenses with offline support.

## Features

- **Monthly Budget Tracking**: View income, expenses, and balance by month
- **Expense Categories**: Predefined categories (Food, Transport, Shopping, Bills, etc.)
- **Visual Charts**: Pie chart showing expense breakdown by category
- **Budget Progress**: Visual indicator showing how much of your budget is used
- **Transaction Management**: Add, view, and delete transactions
- **Data Persistence**: All data saved locally in browser storage
- **Data Export/Import**: Backup and restore your data as JSON
- **Custom Categories**: Add your own expense/income categories
- **PWA Support**: Works offline and can be installed on mobile home screen

## File Structure

```
budget-planner/
├── index.html          # Main HTML file
├── styles.css          # Styling and responsive design
├── app.js              # Application logic
├── manifest.json       # PWA manifest
├── sw.js               # Service Worker for offline support
├── icons/              # App icons (need to add PNG files)
└── README.md           # This file
```

## Setup Instructions

### 1. Icons Setup (Important for PWA)

You need to create PNG icons in the `icons/` folder. Generate icons in these sizes:
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png

Use the provided `icon.svg` as a base, or use an online PWA icon generator.

### 2. Running the App

#### Option A: Open Directly
1. Double-click `index.html` to open in browser
2. Limited functionality (no service worker without HTTP)

#### Option B: Local Server (Recommended)
Using Python:
```bash
cd Desktop
python -m http.server 8000
```

Using Node.js (http-server):
```bash
npm install -g http-server
cd Desktop
http-server -p 8000
```

Then open: `http://localhost:8000`

### 3. Install as PWA on Mobile

#### Android (Chrome):
1. Open the app in Chrome
2. Tap the menu (⋮) → "Add to Home screen"
3. Follow the prompts to install

#### iOS (Safari):
1. Open the app in Safari
2. Tap Share button → "Add to Home Screen"
3. Tap "Add"

## Usage

1. **Set Monthly Budget**: Click ⚙️ settings icon and enter your monthly budget
2. **Add Transactions**: Tap the + button to add income or expenses
3. **View Summary**: See income, expenses, and balance at a glance
4. **Track Progress**: Monitor your budget usage with the progress bar
5. **Filter Transactions**: View All, Income, or Expense only
6. **Navigate Months**: Use arrows to switch between months

## Data Storage

All data is stored locally in your browser using `localStorage`. To backup:
1. Go to Settings → Export Data
2. Save the JSON file

To restore:
1. Go to Settings → Import Data
2. Select your JSON backup file

## Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari (iOS 11.3+)
- Samsung Internet

## Technical Details

- Pure HTML, CSS, JavaScript (no external dependencies)
- Canvas API for charts
- Service Worker for offline caching
- LocalStorage for data persistence
- Mobile-first responsive design
