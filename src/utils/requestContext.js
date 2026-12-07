const { AsyncLocalStorage } = require('node:async_hooks');

/**
 * @typedef {Object} RequestContext
 * @property {string} correlationId
 */

/** @type {AsyncLocalStorage<RequestContext>} */
const requestContext = new AsyncLocalStorage();

/**
 * @returns {string | undefined}
 */
function getCorrelationId() {
  return requestContext.getStore()?.correlationId;
}

module.exports = { requestContext, getCorrelationId };
