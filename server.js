process.on('uncaughtException', (err) => {
  console.error('CRASH:', err.message);
  console.error(err.stack);
});

require('dotenv').config();

const express   = require('express');
const http      = require('http');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');
const { WebSocketServer } = require('ws');

const app    = express();
const server = http.createServer(app);
const wss    = new WebSocketServer({ server });

app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 60000, max: 100 }));

const authRoutes      = require('./routes/auth');
const cryptoRoutes    = require('./routes/crypto');
const forexRoutes     = require('./routes/forex');
const stockRoutes     = require('./routes/stocks');
const portfolioRoutes = require('./routes/portfolio');

console.log('auth type:',      typeof authRoutes);
console.log('crypto type:',    typeof cryptoRoutes);
console.log('forex type:',     typeof forexRoutes);
console.log('stocks type:',    typeof stockRoutes);
console.log('portfolio type:', typeof portfolioRoutes);

app.use('/api/auth',      authRoutes);
app.use('/api/crypto',    cryptoRoutes);
app.use('/api/forex',     forexRoutes);
app.use('/api/stocks',    stockRoutes);
app.use('/api/portfolio', portfolioRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.floor(process.uptime()), timestamp: Date.now() });
});

const { setupWebSocket } = require('./websocket/priceSocket');
setupWebSocket(wss);

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`REST  -> http://localhost:${PORT}`);
  console.log(`WS    -> ws://localhost:${PORT}`);
  console.log(`Health-> http://localhost:${PORT}/health`);
});