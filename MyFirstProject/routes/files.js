const express = require('express');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const db = require('../models/db');

const router = express.Router();
const uploadsDir = path.join(__dirname, '..', 'uploads');

router.get('/:id/download', async (req, res) => {
  const file = await db.get('SELECT * FROM uploaded_files WHERE id = ?', [req.params.id]);
  if (!file) return res.status(404).send('File not found');

  const filePath = path.join(uploadsDir, file.saved_name);
  if (!fs.existsSync(filePath)) return res.status(404).send('Backup file missing');

  res.download(filePath, file.original_name);
});

router.get('/:id/preview', async (req, res) => {
  const file = await db.get('SELECT * FROM uploaded_files WHERE id = ?', [req.params.id]);
  if (!file) return res.status(404).send('File not found');

  const filePath = path.join(uploadsDir, file.saved_name);
  if (!fs.existsSync(filePath)) return res.status(404).send('Backup file missing');

  res.type(mime.lookup(file.original_name) || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
});

router.post('/:id/delete', async (req, res) => {
  const file = await db.get('SELECT * FROM uploaded_files WHERE id = ?', [req.params.id]);
  if (!file) return res.status(404).send('File not found');

  const filePath = path.join(uploadsDir, file.saved_name);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  await db.run('DELETE FROM uploaded_files WHERE id = ?', [req.params.id]);
  res.redirect(req.get('Referer') || '/');
});

router.post('/bulk-delete', async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (ids.length === 0) {
    return res.status(400).json({ error: 'No files selected' });
  }

  const placeholders = ids.map(() => '?').join(',');
  const files = await db.all(`SELECT * FROM uploaded_files WHERE id IN (${placeholders})`, ids);

  files.forEach(file => {
    const filePath = path.join(uploadsDir, file.saved_name);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });

  await db.run(`DELETE FROM uploaded_files WHERE id IN (${placeholders})`, ids);
  res.json({ success: true });
});

router.post('/bulk-move', async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  const folder = req.body.folder?.trim();

  if (ids.length === 0 || !folder) {
    return res.status(400).json({ error: 'No files selected or folder missing' });
  }

  await db.run('INSERT OR IGNORE INTO folders (name) VALUES (?)', [folder]);
  const placeholders = ids.map(() => '?').join(',');
  await db.run(`UPDATE uploaded_files SET folder = ? WHERE id IN (${placeholders})`, [folder, ...ids]);
  res.json({ success: true });
});

router.post('/:id/copy', async (req, res) => {
  const file = await db.get('SELECT * FROM uploaded_files WHERE id = ?', [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });

  const sourcePath = path.join(uploadsDir, file.saved_name);
  if (!fs.existsSync(sourcePath)) {
    return res.status(404).json({ error: 'Backup file missing' });
  }

  const copyName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.original_name}`;
  const copyPath = path.join(uploadsDir, copyName);
  fs.copyFileSync(sourcePath, copyPath);

  await db.run(
    `INSERT INTO uploaded_files (original_name, saved_name, type, size, folder, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [file.original_name, copyName, file.type, file.size, file.folder, file.description]
  );

  res.json({ success: true });
});

router.post('/:id/move', async (req, res) => {
  const fileId = Number(req.params.id);
  const folder = req.body.folder?.trim();

  if (!folder) {
    return res.status(400).json({ error: 'Folder name required' });
  }

  const file = await db.get('SELECT * FROM uploaded_files WHERE id = ?', [fileId]);
  if (!file) return res.status(404).json({ error: 'File not found' });

  await db.run('INSERT OR IGNORE INTO folders (name) VALUES (?)', [folder]);
  await db.run('UPDATE uploaded_files SET folder = ? WHERE id = ?', [folder, fileId]);

  res.json({ success: true });
});

module.exports = router;
