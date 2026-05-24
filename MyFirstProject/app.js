require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const db = require('./models/db');
const fileRoutes = require('./routes/files');

const app = express();
const PORT = process.env.PORT || 3000;
const uploadsDir = path.join(__dirname, 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({ storage });

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', async (req, res) => {
  const search = req.query.search || '';
  const sort = req.query.sort === 'oldest' ? 'uploaded_at ASC' : 'uploaded_at DESC';
  const folderFilter = req.query.folder || '';
  const typeFilter = req.query.type || '';
  const params = [];
  let whereClause = '1=1';

  if (folderFilter) {
    whereClause += ' AND folder = ?';
    params.push(folderFilter);
  }

  if (typeFilter) {
    whereClause += ' AND type LIKE ?';
    params.push(`${typeFilter}%`);
  }

  if (search.trim()) {
    const query = `%${search.trim()}%`;
    whereClause += ' AND (original_name LIKE ? OR type LIKE ? OR folder LIKE ? OR description LIKE ?)';
    params.push(query, query, query, query);
  }

  const files = await db.all(
    `SELECT * FROM uploaded_files WHERE ${whereClause} ORDER BY ${sort}`,
    params
  );

  const allCountRow = await db.get('SELECT COUNT(*) AS count FROM uploaded_files');
  const allCount = allCountRow?.count || 0;

  const folders = await db.all(
    `SELECT f.name AS folder, COUNT(u.id) AS count
     FROM folders f
     LEFT JOIN uploaded_files u ON u.folder = f.name
     WHERE f.name != 'Unsorted'
     GROUP BY f.name
     ORDER BY COALESCE(f.position, f.id) ASC`
  );

  res.render('dashboard', {
    files,
    folders,
    allCount,
    search,
    sort: req.query.sort || 'newest',
    folderFilter,
    typeFilter
  });
});

app.post('/upload', upload.array('file', 12), async (req, res) => {
  const folder = req.body.folder?.trim() || req.body.current_folder?.trim() || 'Unsorted';
  const description = req.body.description?.trim() || '';

  if (!folder) {
    return res.redirect('/');
  }

  await db.run(
    `INSERT INTO folders (name, position)
     SELECT ?, COALESCE(MAX(position), 0) + 1
     FROM folders
     WHERE NOT EXISTS (SELECT 1 FROM folders WHERE name = ?)`,
    [folder, folder]
  );

  if (!req.files || req.files.length === 0) {
    return res.redirect(`/?folder=${encodeURIComponent(folder)}`);
  }

  const insert = `
    INSERT INTO uploaded_files (original_name, saved_name, type, size, folder, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  await Promise.all(
    req.files.map(file =>
      db.run(insert, [file.originalname, file.filename, file.mimetype, file.size, folder, description])
    )
  );

  res.redirect(`/?folder=${encodeURIComponent(folder)}`);
});

app.post('/folders', async (req, res) => {
  const folder = req.body.new_folder?.trim();
  if (folder) {
    await db.run(
      `INSERT INTO folders (name, position)
       SELECT ?, COALESCE(MAX(position), 0) + 1
       FROM folders
       WHERE NOT EXISTS (SELECT 1 FROM folders WHERE name = ?)`,
      [folder, folder]
    );
  }
  res.redirect(folder ? `/?folder=${encodeURIComponent(folder)}` : '/');
});

app.post('/folders/order', async (req, res) => {
  const order = req.body.order;
  if (!Array.isArray(order)) {
    return res.status(400).json({ error: 'Invalid folder order' });
  }

  const validFolders = order.filter(name => typeof name === 'string' && name.trim());
  await Promise.all(
    validFolders.map((folder, index) =>
      db.run('UPDATE folders SET position = ? WHERE name = ?', [index + 1, folder.trim()])
    )
  );

  res.json({ ok: true });
});

app.post('/folders/delete', async (req, res) => {
  const folder = req.body.folder?.trim();
  if (folder && folder !== 'Unsorted') {
    await db.run('UPDATE uploaded_files SET folder = ? WHERE folder = ?', ['Unsorted', folder]);
    await db.run('DELETE FROM folders WHERE name = ?', [folder]);
  }
  res.redirect('/');
});

app.use('/files', fileRoutes);

app.use((req, res) => {
  res.status(404).render('index', { error: 'Page not found.' });
});

app.listen(PORT, () => {
  console.log(`App listening on http://localhost:${PORT}`);
});
