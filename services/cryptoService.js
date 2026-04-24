const axios    = require('axios');

const COINGECKO = 'https://api.coingecko.com/api/v3';
const cache     = {};
const TTL       = 15 * 60 * 1000;

const getTopCryptos = async (currency = 'inr', limit = 50) => {
  const key    = `markets_${currency}`;
  const cached = cache[key];
  if (cached && Date.now() - cached.ts < TTL) return cached.data;
  const res  = await axios.get(`${COINGECKO}/coins/markets`, {
    params: {
      vs_currency: currency, order: 'market_cap_desc',
      per_page: limit, page: 1, sparkline: false,
      price_change_percentage: '1h,24h,7d',
    },
    timeout: 15000,
  });
  cache[key] = { data: res.data, ts: Date.now() };
  return res.data;
};

const getCryptoDetail = async (id) => {
  const key    = `detail_${id}`;
  const cached = cache[key];
  if (cached && Date.now() - cached.ts < TTL) return cached.data;
  const res  = await axios.get(`${COINGECKO}/coins/${id}`, {
    params: { localization: false, tickers: false, community_data: false },
    timeout: 15000,
  });
  cache[key] = { data: res.data, ts: Date.now() };
  return res.data;
};

const generateMockCandles = (days, basePrice) => {
  const candles  = [];
  const now      = Math.floor(Date.now() / 1000);
  const interval = days <= 1 ? 3600 : days <= 7 ? 14400 : 86400;
  const total    = days <= 1 ? 24 : days <= 7 ? 42 : days <= 30 ? 30 : 365;
  let price      = basePrice * 0.85;
  for (let i = total; i >= 0; i--) {
    const time   = now - i * interval;
    const change = (Math.random() - 0.48) * price * 0.03;
    const open   = price;
    const close  = Math.max(price + change, price * 0.01);
    const high   = Math.max(open, close) * (1 + Math.random() * 0.015);
    const low    = Math.min(open, close) * (1 - Math.random() * 0.015);
    candles.push({ time, open, high, low, close });
    price = close;
  }
  return candles;
};

const getCandleData = async (id, days = 1) => {
  const validDays   = [1, 7, 14, 30, 90, 180, 365];
  const closestDays = validDays.reduce((prev, curr) =>
    Math.abs(curr - days) < Math.abs(prev - days) ? curr : prev
  );
  const key    = `candles_${id}_${closestDays}`;
  const cached = cache[key];

  if (cached && Date.now() - cached.ts < TTL) {
    console.log('Cache hit:', key);
    return cached.data;
  }

  const coins    = await getTopCryptos('inr', 50);
  const coin     = coins.find((c) => c.id === id);
  const base     = coin?.current_price || 100000;
  const mockData = generateMockCandles(closestDays, base);

  cache[key] = { data: mockData, ts: Date.now() };

  axios.get(`${COINGECKO}/coins/${id}/ohlc`, {
    params:  { vs_currency: 'inr', days: closestDays },
    headers: { Accept: 'application/json' },
    timeout: 15000,
  }).then((res) => {
    if (res.data && Array.isArray(res.data) && res.data.length > 0) {
      const realData = res.data.map(([time, open, high, low, close]) => ({
        time: Math.floor(time / 1000), open, high, low, close,
      }));
      cache[key] = { data: realData, ts: Date.now() };
      console.log('Background updated real candles for:', key);
    }
  }).catch(() => {
    console.warn('Background candle fetch failed, keeping mock for:', key);
  });

  return mockData;
};

module.exports = { getTopCryptos, getCryptoDetail, getCandleData };