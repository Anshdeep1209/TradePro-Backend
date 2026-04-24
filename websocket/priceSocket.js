const { getTopCryptos } = require('../services/cryptoService');
const { getForexRates }  = require('../services/forexService');

const clients = new Map();
let priceCache = { crypto: [], forex: [] };

const broadcast = (ws, type, data) => {
  if (ws.readyState === 1) ws.send(JSON.stringify({ type, data, timestamp: Date.now() }));
};

const broadcastToAll = (type, data) => {
  clients.forEach(({ ws }) => broadcast(ws, type, data));
};

const startPriceBroadcast = () => {
  const pushPrices = async () => {
    try {
      const [cryptos, forex] = await Promise.all([
        getTopCryptos('inr', 20),
        getForexRates('USD'),
      ]);
      priceCache = { crypto: cryptos, forex };
      broadcastToAll('CRYPTO_UPDATE', cryptos);
      broadcastToAll('FOREX_UPDATE', forex);
      console.log('Broadcast sent to', clients.size, 'clients');
    } catch (e) {
      console.warn('Broadcast skipped:', e.message);
      if (priceCache.crypto.length > 0) {
        broadcastToAll('CRYPTO_UPDATE', priceCache.crypto);
        broadcastToAll('FOREX_UPDATE', priceCache.forex);
        console.log('Broadcast used cached prices');
      }
    }
  };

  pushPrices();
  return setInterval(pushPrices, 120000);
};

const setupWebSocket = (wss) => {
  let broadcastInterval;

  wss.on('connection', (ws) => {
    const id = Date.now().toString();
    clients.set(id, { ws, subscriptions: new Set() });
    console.log(`WS client connected: ${id} | Total: ${clients.size}`);

    broadcast(ws, 'CONNECTED', { clientId: id });

    if (priceCache.crypto.length > 0) {
      broadcast(ws, 'CRYPTO_UPDATE', priceCache.crypto);
      broadcast(ws, 'FOREX_UPDATE',  priceCache.forex);
    }

    ws.on('message', (msg) => {
      try {
        const { action, market } = JSON.parse(msg);
        const client = clients.get(id);
        if (action === 'SUBSCRIBE'   && market) client.subscriptions.add(market);
        if (action === 'UNSUBSCRIBE' && market) client.subscriptions.delete(market);
      } catch {}
    });

    ws.on('close', () => {
      clients.delete(id);
      console.log(`WS disconnected: ${id} | Remaining: ${clients.size}`);
      if (clients.size === 0 && broadcastInterval) {
        clearInterval(broadcastInterval);
        broadcastInterval = null;
      }
    });

    ws.on('error', (err) => console.error('WS error:', err.message));

    if (!broadcastInterval) broadcastInterval = startPriceBroadcast();
  });
};

module.exports = { setupWebSocket };
