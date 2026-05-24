const express = require('express');
const passport = require('passport');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../models/db');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(uploadDir, req.user ? req.user.google_id : 'anonymous');
    fs.mkdirSync(userDir, { recursive: true });
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({ storage });

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    res.redirect('/dashboard');
  }
);

router.post('/upload', upload.single('file'), async (req, res, next) => {
  if (!req.user) return res.redirect('/login');
  if (!req.file) return res.redirect('/dashboard');

  const folder = req.body.folder?.trim() || 'Unsorted';
  await db.run(
    'INSERT INTO uploaded_files (user_id, original_name, saved_name, type, size, folder, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.user.id, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, folder, req.body.description || '']
  );

  res.redirect('/dashboard');
});

module.exports = router;
