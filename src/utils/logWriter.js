const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');

const logFilePath = path.join(__dirname, '..', 'data', 'app.log');

const logStream = fs.createWriteStream(logFilePath, { flags: 'a' });

logStream.on('error', (err) => {
  console.error('Log dosyasına yazılamıyor:', err.message);
});

/**
 * @param {...unknown} args
 */
function logInfo(...args) {
  const line = util.format(...args);
  console.log(line);
  logStream.write(line + '\n');
}

/**
 * @param {...unknown} args
 */
function logError(...args) {
  const line = util.format(...args);
  console.error(line);
  logStream.write(line + '\n');
}

module.exports = { logInfo, logError };
