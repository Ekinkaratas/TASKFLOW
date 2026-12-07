const tasksService = require('../service/tasks.service');
const { generateBaseResponse } = require('../utils/response');

/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponse<T>} BaseResponseDto */
/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponseType<T>} BaseResponseType */
/** @typedef {import('../dto/request/tasks.request.dto').CreateTaskReqDto} CreateTaskReqDto */
/** @typedef {import('../dto/tasks.model.dto').Tasks} Tasks */
/** @typedef {import('../dto/request/tasks.request.dto').UpdateTaskReqDto} UpdateTaskReqDto */
/** @typedef {import('../dto/request/tasks.request.dto').UpdateTaskStatusReqDto} UpdateTaskStatusReqDto */
/** @typedef {import('../dto/tasks.model.dto').TaskStatus} TaskStatus */
/** @typedef {import('../dto/common.dto').TaskPriority} TaskPriority */

/**
 * @param {import('express').Request<{}, BaseResponseDto<Tasks>, CreateTaskReqDto>} req
 * @param {import('express').Response<BaseResponseDto<Tasks>>} res
 */
const createTask = async (req, res) => {
  const tasksServiceResponse = await tasksService.createTask(req.body);

  res
    .status(201)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string }, {}, {}, {}>} req
 * @param {import('express').Response<BaseResponseDto<Tasks[]>>} res
 */
const getTasks = async (req, res) => {
  const userId = req.params.userId;

  const tasksServiceResponse = await tasksService.getTasks(userId);
  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{}, {}, {}, {}>} req
 * @param {import('express').Response<BaseResponseDto<Tasks[]>>} res
 */
const getAllTasksNoAUTH = async (req, res) => {
  const tasksServiceResponse = await tasksService.getAllTasksNoAUTH();
  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string, taskId: string }, {}, {}, {}>} req
 * @param {import('express').Response<BaseResponseDto<Tasks>>} res
 */
const getTask = async (req, res) => {
  const userId = req.params.userId;

  const taskId = req.params.taskId;

  const tasksServiceResponse = await tasksService.getTask(userId, taskId);
  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string, taskId: string },{},UpdateTaskReqDto>} req
 * @param {import('express').Response<BaseResponseDto<Tasks>>} res
 */
const updateTask = async (req, res) => {
  const data = req.body;

  const userId = req.params.userId;

  const taskId = req.params.taskId;

  const tasksServiceResponse = await tasksService.updateTask(
    data,
    userId,
    taskId
  );
  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string, taskId: string },{},{ workerId: string[], isDelete?: boolean },{},{}>} req
 * @param {import('express').Response<BaseResponseDto<Tasks>>} res
 */
const updateTaskWorkers = async (req, res) => {
  const data = req.body;

  const userId = req.params.userId;

  const taskId = req.params.taskId;

  const tasksServiceResponse = await tasksService.updateTaskWorkers(
    data,
    userId,
    taskId
  );

  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string, taskId: string },{},UpdateTaskStatusReqDto>} req
 * @param {import('express').Response<BaseResponseDto<Tasks>>} res
 */
const updateTaskStatus = async (req, res) => {
  const data = req.body;

  const userId = req.params.userId;

  const taskId = req.params.taskId;

  const tasksServiceResponse = await tasksService.updateTaskStatus(
    data,
    userId,
    taskId
  );

  res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

/**
 * @param {import('express').Request<{ userId: string, taskId: string },{},{}>} req
 * @param {import('express').Response} res
 */
const deleteTask = async (req, res) => {
  const userId = req.params.userId;

  const taskId = req.params.taskId;

  await tasksService.deleteTask(userId, taskId);

  res.status(204).end();
};

/**
 * @param {import('express').Request<{},{},{},{ status?: TaskStatus, priority?: TaskPriority}>} req
 * @param {import('express').Response<BaseResponseDto<Tasks[]>>} res
 */
const getfilterTasks = async (req, res) => {
  const { status, priority } = req.query;

  const tasksServiceResponse = await tasksService.getfilterTasks({
    status,
    priority,
  });

  return res
    .status(200)
    .json(
      generateBaseResponse(
        tasksServiceResponse.data,
        tasksServiceResponse.message
      )
    );
};

module.exports = {
  createTask,
  getAllTasksNoAUTH,
  getTasks,
  getTask,
  updateTask,
  updateTaskWorkers,
  updateTaskStatus,
  deleteTask,
  getfilterTasks,
};
