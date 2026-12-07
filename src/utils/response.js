/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponse<T>} BaseResponse */
/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponseType<T>} BaseResponseType */

/**
 * @template T
 * @param {T} data
 * @param {string} [message]
 * @returns {BaseResponse<T>}
 */
function generateBaseResponse(data, message) {
  return { success: true, data: data, message: message };
}

/**
 * @param {string} [message]
 * @returns {BaseResponse<null>}
 */
function generateHttpErrorResponse(message) {
  return { success: false, data: null, message: message };
}

/**
 * @template T
 * @param {T} data
 * @param {string} [message]
 * @returns {BaseResponseType<T>}
 */
function hasResponse(data, message) {
  return { data, message };
}

module.exports = {
  generateBaseResponse,
  generateHttpErrorResponse,
  hasResponse,
};
