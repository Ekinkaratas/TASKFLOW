/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponseType<T>} BaseResponseType */

const HttpError = require('../utils/httpError');
const {
  createTaskDB,
  readUsersDB,
  readTasksDB,
  updateTaskDB,
  updateTaskWorkersDB,
  updateTaskStatusDB,
  deleteTaskDB,
} = require('../utils/fsModule');
const { hasResponse } = require('../utils/response');

/** @typedef {import('../dto/request/tasks.request.dto').CreateTaskReqDto} CreateTaskReqDto */
/** @typedef {import('../dto/request/tasks.request.dto').UpdateTaskReqDto} UpdateTaskReqDto*/
/** @typedef {import('../dto/request/tasks.request.dto').UpdateTaskStatusReqDto} UpdateTaskStatusReqDto*/
/** @typedef {import('../dto/tasks.model.dto').Tasks} Tasks */
/** @typedef {import('../dto/common.dto').CommonWorkerDto} CommonWorkerDto */
/** @typedef {import('../dto/tasks.model.dto').TaskStatus} TaskStatus */
/** @typedef {import('../dto/common.dto').TaskPriority} TaskPriority */

/**
 * @param {CreateTaskReqDto} data
 * @returns {Promise<BaseResponseType<Tasks>>}
 * */
async function createTask(data) {
  const creators = await readUsersDB({ id: data.createdBy.creatorId }, true);

  if (creators.length === 0) {
    throw new HttpError(
      404,
      `kullanıcı bulunamadı  id: ${data.createdBy.creatorId}`
    );
  }
  if (creators[0].role !== 'admin') {
    throw new HttpError(
      403,
      `görev oluşturmaya yetkiniz yok.(Görev oluşturmak için gerekli rol: admin)`
    );
  }

  const createdTask = await createTaskDB(data);
  return hasResponse(createdTask);
}

/**
 * @returns {Promise<BaseResponseType<Tasks[]>>}
 * */
async function getAllTasksNoAUTH() {
  const tasks = await readTasksDB();

  return hasResponse(tasks);
}

/**
 * @param {string} userId
 * @returns {Promise<BaseResponseType<Tasks[]>>}
 * */
async function getTasks(userId) {
  const allTasks = await readTasksDB();

  const userTasks = allTasks.filter(
    (t) =>
      t.createdBy.creatorId === userId ||
      t.workers.some((w) => w.workerId === userId)
  );

  return hasResponse(userTasks);
}

/**
 * @param {string} userId
 * @param {string} taskId
 * @returns {Promise<BaseResponseType<Tasks>>}
 * */
async function getTask(userId, taskId) {
  const allTasks = await readTasksDB({ uuid: taskId });

  if (allTasks.length === 0) {
    throw new HttpError(404, 'görev veri tabanında bulunamadı');
  }

  const userTasks = allTasks.filter(
    (t) =>
      t.createdBy.creatorId === userId ||
      t.workers.some((w) => w.workerId === userId)
  );

  if (userTasks.length === 0) {
    throw new HttpError(403, 'görevi görmeye yetkiniz yok');
  }

  const userTask = userTasks[0];

  return hasResponse(userTask);
}

/**
 * @param {UpdateTaskReqDto} data
 * @param {string} userId
 * @param {string} taskId
 * @returns {Promise<BaseResponseType<Tasks>>}
 * */
async function updateTask(data, userId, taskId) {
  const creators = await readUsersDB({ id: userId });

  if (creators.length === 0) {
    throw new HttpError(404, `kullanıcı bulunamadı  id: ${userId}`);
  }
  if (creators[0].role !== 'admin') {
    throw new HttpError(
      403,
      `görevi güncellemek için yetkiniz yok.(Görev güncellemek için gerekli rol: admin)`
    );
  }

  const tasks = await readTasksDB({ uuid: taskId });

  if (tasks.length === 0) {
    throw new HttpError(404, 'görev veri tabanında bulunamadı');
  }

  const updatedTask = await updateTaskDB(data, taskId);

  return hasResponse(updatedTask);
}

/**
 * @param {{ workerId: string[], isDelete?: boolean }} data
 * @param {string} userId
 * @param {string} taskId
 * @returns {Promise<BaseResponseType<Tasks>>}
 * */
async function updateTaskWorkers(data, userId, taskId) {
  const creators = await readUsersDB({ id: userId });

  if (creators.length === 0) {
    throw new HttpError(404, `kullanıcı bulunamadı  id: ${userId}`);
  }
  if (creators[0].role !== 'admin') {
    throw new HttpError(
      403,
      `görevin çalışanlarını düzenlemek için yetkiniz yok.(Gerekli rol: admin)`
    );
  }

  const tasks = await readTasksDB({ uuid: taskId });

  if (tasks.length === 0) {
    throw new HttpError(404, 'görev veri tabanında bulunamadı');
  }

  const currentWorkers = tasks[0].workers ?? [];

  /** @type {CommonWorkerDto[]} */
  let updatedWorkers;

  if (data.isDelete) {
    updatedWorkers = currentWorkers.filter(
      (worker) => !data.workerId.includes(worker.workerId)
    );
  } else {
    const allUsers = await readUsersDB();
    const foundUsers = allUsers.filter((u) => data.workerId.includes(u.id));

    if (foundUsers.length !== data.workerId.length) {
      const foundIds = foundUsers.map((u) => u.id);
      const missingIds = data.workerId.filter((id) => !foundIds.includes(id));
      throw new HttpError(404, `Çalışan bulunamadı: ${missingIds.join(', ')}`);
    }

    const existingIds = currentWorkers.map((w) => w.workerId);
    const newWorkers = foundUsers
      .filter((u) => !existingIds.includes(u.id))
      .map((u) => ({ workerId: u.id, workerName: u.name }));

    updatedWorkers = [...currentWorkers, ...newWorkers];
  }

  const updatedTask = await updateTaskWorkersDB(taskId, updatedWorkers);

  return hasResponse(updatedTask);
}

/**
 * @param {UpdateTaskStatusReqDto} data
 * @param {string} userId
 * @param {string} taskId
 * @returns {Promise<BaseResponseType<Tasks>>}
 * */
async function updateTaskStatus(data, userId, taskId) {
  const users = await readUsersDB({ id: userId });

  if (users.length === 0) {
    throw new HttpError(404, `kullanıcı bulunamadı  id: ${userId}`);
  }

  const tasks = await readTasksDB({ uuid: taskId });

  if (tasks.length === 0) {
    throw new HttpError(404, 'görev veri tabanında bulunamadı');
  }

  const isAdmin = users[0].role === 'admin';
  const isWorker = tasks[0].workers.some((w) => w.workerId === userId);

  if (!isAdmin && !isWorker) {
    throw new HttpError(
      403,
      `görevin durumunu değiştirmek için yetkiniz yok.(Gerekli: admin veya göreve atanmış çalışan)`
    );
  }

  const updatedTask = await updateTaskStatusDB(taskId, data.status);

  return hasResponse(updatedTask);
}

/**
 * @param {string} userId
 * @param {string} taskId
 * @returns {Promise<void>}
 * */
async function deleteTask(userId, taskId) {
  const creators = await readUsersDB({ id: userId });

  if (creators.length === 0) {
    throw new HttpError(404, `kullanıcı bulunamadı  id: ${userId}`);
  }
  if (creators[0].role !== 'admin') {
    throw new HttpError(
      403,
      `görevi silmek için yetkiniz yok.(Görev silmek için gerekli rol: admin)`
    );
  }

  await deleteTaskDB(taskId);
}

/**
 * @param {{status?: TaskStatus, priority?: TaskPriority}} data
 * @returns {Promise<BaseResponseType<Tasks[]>>}
 */
async function getfilterTasks(data) {
  /** @type {Partial<Tasks>} */
  const filters = {};

  if (data.status) {
    filters.status = data.status;
  }

  let filteredTasks = await readTasksDB(filters);

  if (data.priority) {
    filteredTasks = filteredTasks.filter(
      (t) => t.task.priority === data.priority
    );
  }

  return hasResponse(filteredTasks);
}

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
