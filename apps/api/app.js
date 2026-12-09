const env = require('./src/config/env');
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // di belakang nginx CloudPanel

app.use(cors({ origin: env.corsOrigins }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use('/', require('./src/routes/route-adminweb'));

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

app.use((err, req, res, next) => {
  if (err.status === 404 || err.statusCode === 404) {
    return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
  }
  console.error(err);
  res.status(500).json({ pesan: 'Ada kesalahan di server' });
});

app.listen(env.port, '127.0.0.1', () => {
  console.log(`Remora API berjalan di port ${env.port}`);
});
