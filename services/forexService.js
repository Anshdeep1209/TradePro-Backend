const axios = require('axios');

const MAJOR_PAIRS = ['INR', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED', 'CNY'];

const getForexRates = async (base = 'USD') => {
  const res = await axios.get(`https://api.exchangerate-api.com/v4/latest/${base}`);
  const rates = res.data.rates;
  if (!rates) throw new Error('No rates in response');

  return MAJOR_PAIRS.map((quote) => ({
    pair: `${base}/${quote}`,
    base,
    quote,
    rate: rates[quote],
    bid:    (rates[quote] * 0.9998).toFixed(5),
    ask:    (rates[quote] * 1.0002).toFixed(5),
    spread: (rates[quote] * 0.0004).toFixed(5),
  }));
};

const getAllPairs = async () => {
  const bases = ['USD', 'EUR', 'GBP'];
  const results = await Promise.all(bases.map(getForexRates));
  return results.flat();
};

module.exports = { getForexRates, getAllPairs };