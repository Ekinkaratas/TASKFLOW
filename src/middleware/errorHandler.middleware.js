const HttpError = require('../utils/httpError');
const { generateHttpErrorResponse } = require('../utils/response');
const { getCorrelationId } = require('../utils/requestContext');
const { logError } = require('../utils/logWriter');

/**
 * @param {Error | HttpError} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
// eslint-disable-next-line no-unused-vars
function globalErrorHandler(err, req, res, next) {
  if (
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500
  ) {
    return res.status(err.status).json(generateHttpErrorResponse(err.message));
  }

  logError(`[${getCorrelationId()}] Beklenmeyen Sunucu Hatası:`, err);

  const status = err instanceof HttpError ? err.status : 500;
  const message =
    err instanceof HttpError ? err.message : 'Sunucu kaynaklı bir hata oluştu.';

  res.status(status).json(generateHttpErrorResponse(message));
}

module.exports = { globalErrorHandler };
