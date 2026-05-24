# Local Drive Backup App

A Google Drive-style local backup app with local uploads, folder browsing, search, preview, and theme switching.

## Features

- Local file upload for photos, videos, and documents
- Drag and drop upload area
- Folder creation, browser, and counts
- Search, type filtering, sort, and file preview
- Delete files directly from the dashboard
- Live playing, muted video thumbnails in the dashboard
- Modern UI with theme switching
- SQLite metadata storage and disk-based backups
- Included sample images for quick UI testing

## Setup

1. Copy `.env.example` to `.env`.
2. Install dependencies:

```bash
npm install
```

3. Start the app:

```bash
npm start
```

4. Open `http://localhost:3000` in your browser.

## Notes

- Uploaded files are stored in `uploads/`.
- Metadata is stored in `data/app.sqlite`.
- Sample images are included in `public/sample-images/` for quick testing.
- Customize the UI in `public/css/style.css`.
