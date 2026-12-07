const crypto = require('node:crypto');
const { requestContext } = require('../utils/requestContext');
const { logInfo } = require('../utils/logWriter');

const CORRELATION_HEADER = 'x-correlation-id';

/**
 * @typedef {Object} LoggerOptions
 * @property {string[]} [skip]
 */

/**
 * @param {LoggerOptions} [options]
 * @returns {import('express').RequestHandler}
 */
function logger(options = {}) {
  const skip = options.skip ?? [];

  return (req, res, next) => {
    const correlationId = crypto.randomUUID();

    res.set(CORRELATION_HEADER, correlationId);

    if (!skip.includes(req.path)) {
      const start = process.hrtime.bigint();

      res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;

        logInfo(
          `${new Date().toISOString()} [${correlationId}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs.toFixed(1)} ms`
        );
      });
    }

    requestContext.run({ correlationId }, next);
  };
}

module.exports = logger;
