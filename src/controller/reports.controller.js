const reportsService = require('../service/reports.service');
const { generateBaseResponse } = require('../utils/response');

/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponse<T>} BaseResponseDto */
/** @typedef {import('../dto/tasks.model.dto').Tasks} Tasks */
/** @typedef {import('../dto/tasks.model.dto').TaskStatus} TaskStatus */

/**
 * @param {import('express').Request} req
 * @param {import('express').Response<BaseResponseDto<{"total": number, "pending": number, "inProgress": number, "completed": number }>>} res
 */
const getSummary = async (req, res) => {
  const reportsServiceResponse = await reportsService.getSummary();

  res
    .status(200)
    .json(
      generateBaseResponse(
        reportsServiceResponse.data,
        reportsServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{status: TaskStatus}, {}, {}, {}>} req
 * @param {import('express').Response<BaseResponseDto<{ "status": TaskStatus, "count": number }>>} res
 */
const getCountByStatus = async (req, res) => {
  const clientStatus = req.params.status;

  const reportsServiceResponse =
    await reportsService.getCountByStatus(clientStatus);

  res
    .status(200)
    .json(
      generateBaseResponse(
        reportsServiceResponse.data,
        reportsServiceResponse.message
      )
    );
};

module.exports = { getSummary, getCountByStatus };
