const axios = require('axios');

const ALPHA = 'https://www.alphavantage.co/query';
const KEY = () => process.env.ALPHA_VANTAGE_KEY || 'demo';

const NIFTY50_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', sector: 'Energy' },
  { symbol: 'TCS',      name: 'Tata Consultancy Services', sector: 'IT' },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', sector: 'Banking' },
  { symbol: 'INFY',     name: 'Infosys', sector: 'IT' },
  { symbol: 'ICICIBANK',name: 'ICICI Bank', sector: 'Banking' },
  { symbol: 'HINDUNILVR',name: 'Hindustan Unilever', sector: 'FMCG' },
  { symbol: 'ITC',      name: 'ITC Limited', sector: 'FMCG' },
  { symbol: 'SBIN',     name: 'State Bank of India', sector: 'Banking' },
  { symbol: 'BHARTIARTL',name: 'Bharti Airtel', sector: 'Telecom' },
  { symbol: 'WIPRO',    name: 'Wipro', sector: 'IT' },
];

const getStockQuote = async (symbol) => {
  try {
    const res = await axios.get(ALPHA, {
      params: { function: 'GLOBAL_QUOTE', symbol: `${symbol}.BSE`, apikey: KEY() },
    });
    const q = res.data['Global Quote'];
    if (!q || !q['05. price']) return null;
    return {
      symbol,
      price: parseFloat(q['05. price']),
      change: parseFloat(q['09. change']),
      changePercent: parseFloat(q['10. change percent']),
      volume: parseInt(q['06. volume']),
      prevClose: parseFloat(q['08. previous close']),
    };
  } catch {
    return null;
  }
};

const getTopStocks = async () => {
  const results = await Promise.allSettled(
    NIFTY50_STOCKS.slice(0, 5).map((s) => getStockQuote(s.symbol))
  );
  return NIFTY50_STOCKS.slice(0, 5).map((stock, i) => ({
    ...stock,
    ...(results[i].status === 'fulfilled' ? results[i].value : { price: 0, change: 0, changePercent: 0 }),
  }));
};

module.exports = { getStockQuote, getTopStocks, NIFTY50_STOCKS };