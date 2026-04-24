const queue   = [];
let running   = false;
const DELAY   = 3000;

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

const enqueue = (fn) => new Promise((resolve, reject) => {
  queue.push({ fn, resolve, reject });
  if (!running) processQueue();
});

const processQueue = async () => {
  running = true;
  while (queue.length > 0) {
    const { fn, resolve, reject } = queue.shift();
    try { resolve(await fn()); }
    catch (e) { reject(e); }
    if (queue.length > 0) await wait(DELAY);
  }
  running = false;
};

module.exports = { enqueue };
