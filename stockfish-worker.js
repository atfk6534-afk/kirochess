/* public/stockfish-worker.js */
/* This worker loads Stockfish from CDN and proxies messages */

let stockfish = null;

function loadStockfish() {
  return new Promise((resolve, reject) => {
    try {
      importScripts('https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish.js');
      resolve();
    } catch (e1) {
      try {
        importScripts('https://unpkg.com/stockfish@16.0.0/src/stockfish.js');
        resolve();
      } catch (e2) {
        reject(new Error('Could not load Stockfish: ' + e2.message));
      }
    }
  });
}

self.onmessage = async function (e) {
  const msg = e.data;

  if (msg === 'init') {
    try {
      await loadStockfish();
      // Stockfish.js exposes itself as a global function
      if (typeof Stockfish !== 'undefined') {
        stockfish = Stockfish();
        stockfish.addMessageListener((line) => {
          self.postMessage(line);
        });
        stockfish.postMessage('uci');
        stockfish.postMessage('setoption name MultiPV value 3');
        stockfish.postMessage('setoption name Threads value 1');
        stockfish.postMessage('setoption name Hash value 16');
        stockfish.postMessage('isready');
      } else if (typeof STOCKFISH !== 'undefined') {
        stockfish = STOCKFISH();
        stockfish.onmessage = (event) => {
          self.postMessage(typeof event === 'string' ? event : event.data);
        };
        stockfish.postMessage('uci');
        stockfish.postMessage('setoption name MultiPV value 3');
        stockfish.postMessage('isready');
      } else {
        self.postMessage('error: Stockfish not found after load');
      }
    } catch (err) {
      self.postMessage('error: ' + err.message);
    }
    return;
  }

  if (stockfish) {
    if (typeof stockfish.postMessage === 'function') {
      stockfish.postMessage(msg);
    } else if (typeof stockfish === 'function') {
      stockfish(msg);
    }
  }
};
