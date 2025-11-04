const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const DATA_FILE = path.join(__dirname, 'bookings.json');

app.use(bodyParser.json());
app.use(express.static(__dirname)); // serve admin.html, index.html, scripts, css

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE,'utf8') || '[]'); }
  catch (e) { return []; }
}
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function normalizeDateString(d) {
  // expects YYYY-MM-DD or ISO; return YYYY-MM-DD
  if (!d) return null;
  const dt = new Date(d);
  if (isNaN(dt)) return null;
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function updatePastStatuses(list) {
  const today = new Date();
  const todayStr = normalizeDateString(today.toISOString());
  let changed = false;
  for (const b of list) {
    const bDate = normalizeDateString(b.date);
    if (!bDate) continue;
    // if booking date is strictly before today AND currently pending, mark completed
    if (b.status === 'pending' && bDate < todayStr) {
      b.status = 'completed';
      changed = true;
    }
  }
  if (changed) writeData(list);
}

// GET bookings (optional ?date=YYYY-MM-DD filter)
app.get('/api/bookings', (req, res) => {
  let list = readData();
  // auto-update statuses for past bookings
  updatePastStatuses(list);

  const { date } = req.query;
  let out = list;
  if (date) out = list.filter(b => (b.date || '').startsWith(date));
  res.json(out);
});

app.post('/api/bookings', (req, res) => {
  const payload = req.body;
  const list = readData();
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  const entry = {
    id,
    createdAt: new Date().toISOString(),
    status: payload.status || 'pending',
    service: payload.service || null,
    serviceName: payload.serviceName || payload.service || null,
    barber: payload.barber || null,
    barberName: payload.barberName || payload.barber || null,
    date: payload.date || null,
    time: payload.time || null,
    email: payload.email || null
  };
  list.push(entry);
  writeData(list);
  res.status(201).json(entry);
});

app.put('/api/bookings/:id', (req, res) => {
  const id = req.params.id;
  const list = readData();
  const i = list.findIndex(b => b.id === id);
  if (i === -1) return res.status(404).end();
  list[i] = { ...list[i], ...req.body };
  writeData(list);
  res.json(list[i]);
});

app.delete('/api/bookings/:id', (req, res) => {
  const id = req.params.id;
  let list = readData();
  list = list.filter(b => b.id !== id);
  writeData(list);
  res.status(204).end();
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server listening http://localhost:${port}`));