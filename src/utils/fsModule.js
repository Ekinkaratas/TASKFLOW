const fs = require('fs').promises;
const path = require('path');
const HttpError = require('./httpError');

const tasksFilePath = path.join(__dirname, '..', 'data', 'tasks.data.json');
const usersFilePath = path.join(__dirname, '..', 'data', 'users.data.json');

/** @typedef {import('../dto/request/tasks.request.dto').CreateTaskReqDto} CreateTaskReqDto*/
/** @typedef {import('../dto/common.dto').CommonWorkerDto} CommonWorkerDto*/
/** @typedef {import('../dto/request/tasks.request.dto').UpdateTaskReqDto} UpdateTaskReqDto*/
/** @typedef {import('../dto/users.model.dto').User} User */
/** @typedef {import('../dto/tasks.model.dto').Tasks} Tasks */
/** @typedef {import('../dto/common.dto').TaskStatus} TaskStatus */

/**
 * @template T
 * @param {T} item
 * @param {Partial<T>} filter
 * @param {boolean} useOR
 * @returns {boolean}
 */
function matchesFilter(item, filter, useOR = false) {
  const keys = /** @type {(keyof T)[]} */ (Object.keys(filter));

  if (keys.length === 0) return true;

  if (useOR) {
    return keys.some((key) => item[key] === filter[key]);
  }

  return keys.every((key) => item[key] === filter[key]);
}

/**
 * @param {(Partial<Tasks> )} filters
 * @param {boolean} [useOR]
 * @returns {Promise<Tasks[]>}
 */
async function readTasksDB(filters = {}, useOR = false) {
  try {
    const rawData = await fs.readFile(tasksFilePath, 'utf8');
    let tasks = JSON.parse(rawData);

    tasks = tasks.filter((/** @type {Tasks} */ task) => {
      return matchesFilter(task, filters, useOR);
    });

    return tasks;
  } catch (e) {
    if (/** @type {NodeJS.ErrnoException} */ (e).code === 'ENOENT') {
      return [];
    }
    throw e;
  }
}

/**
 * @param {(Partial<User> )} filters
 * @param {boolean} [useOR]
 * @returns {Promise<User[]>}
 */
async function readUsersDB(filters = {}, useOR = false) {
  try {
    const rawData = await fs.readFile(usersFilePath, 'utf8');
    let users = JSON.parse(rawData);

    users = users.filter((/** @type {User} */ user) =>
      matchesFilter(user, filters, useOR)
    );

    return users;
  } catch (e) {
    if (/** @type {NodeJS.ErrnoException} */ (e).code === 'ENOENT') {
      return [];
    }
    throw e;
  }
}

/**
 * @param {CreateTaskReqDto} data
 * @returns {Promise<Tasks>}
 */
async function createTaskDB(data) {
  const tasks = await readTasksDB();

  const randomId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  /** @type {Tasks} */
  const dataAddedUUID = {
    workers: [],
    status: 'pending',
    createdAt: createdAt,
    ...data,
    uuid: randomId,
  };
  tasks.push(dataAddedUUID);

  const saved = JSON.stringify(tasks, null, 2);

  await fs.writeFile(tasksFilePath, saved, 'utf8');
  return dataAddedUUID;
}

/**
 * @param {UpdateTaskReqDto} data
 * @param {string} taskId
 * @returns {Promise<Tasks>}
 */
async function updateTaskDB(data, taskId) {
  const tasks = await readTasksDB();

  const taskIndex = tasks.findIndex((item) => item.uuid === taskId);

  if (taskIndex === -1) {
    throw new Error(`updateTaskDB: görev bulunamadı (${taskId})`);
  }

  const existingTask = tasks[taskIndex];

  const updatedTask = {
    ...existingTask,
    task: {
      ...existingTask.task,
      ...data.task,
    },
    updatedAt: new Date().toISOString(),
  };

  tasks[taskIndex] = updatedTask;

  const saved = JSON.stringify(tasks, null, 2);

  await fs.writeFile(tasksFilePath, saved, 'utf8');

  return updatedTask;
}

/**
 * @param {string} taskId
 * @param {CommonWorkerDto[]} workers
 * @returns {Promise<Tasks>}
 */
async function updateTaskWorkersDB(taskId, workers) {
  const tasks = await readTasksDB();

  const taskIndex = tasks.findIndex((item) => item.uuid === taskId);

  if (taskIndex === -1) {
    throw new Error(`updateTaskWorkersDB: görev bulunamadı (${taskId})`);
  }

  const updatedTask = {
    ...tasks[taskIndex],
    workers: workers,
    updatedAt: new Date().toISOString(),
  };

  tasks[taskIndex] = updatedTask;

  await fs.writeFile(tasksFilePath, JSON.stringify(tasks, null, 2), 'utf8');

  return updatedTask;
}

/**
 * @param {string} taskId
 * @param {TaskStatus} status
 * @returns {Promise<Tasks>}
 */
async function updateTaskStatusDB(taskId, status) {
  const tasks = await readTasksDB();

  const taskIndex = tasks.findIndex((item) => item.uuid === taskId);

  if (taskIndex === -1) {
    throw new Error(`updateTaskStatusDB: görev bulunamadı (${taskId})`);
  }

  const updatedTask = {
    ...tasks[taskIndex],
    status: status,
    updatedAt: new Date().toISOString(),
  };

  tasks[taskIndex] = updatedTask;

  await fs.writeFile(tasksFilePath, JSON.stringify(tasks, null, 2), 'utf8');

  return updatedTask;
}

/**
 * @param {string} taskId
 * @returns {Promise<void>}
 */
async function deleteTaskDB(taskId) {
  const tasks = await readTasksDB();

  const remainingTasks = tasks.filter((task) => {
    return task.uuid !== taskId;
  });

  if (tasks.length === remainingTasks.length) {
    throw new HttpError(404, 'görev veri tabanında bulunamadı');
  }

  await fs.writeFile(
    tasksFilePath,
    JSON.stringify(remainingTasks, null, 2),
    'utf8'
  );
}

module.exports = {
  readTasksDB,
  readUsersDB,
  createTaskDB,
  updateTaskDB,
  updateTaskWorkersDB,
  updateTaskStatusDB,
  deleteTaskDB,
};
