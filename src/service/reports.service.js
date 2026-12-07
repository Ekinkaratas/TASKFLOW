/** @template T @typedef {import('../dto/response/baseResponse.dto').BaseResponseType<T>} BaseResponseType */

const { readTasksDB } = require('../utils/fsModule');
const { hasResponse } = require('../utils/response');

/** @typedef {import('../dto/tasks.model.dto').TaskStatus} TaskStatus */

/**
 * @returns {Promise<BaseResponseType<{"total": number, "pending": number, "inProgress": number, "completed": number}>>}
 * */
async function getSummary() {
  const tasks = await readTasksDB();

  const counts = tasks.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] ?? 0) + 1;
    return acc;
  }, /** @type {Partial<Record<TaskStatus, number>>} */ ({}));

  const data = {
    total: tasks.length,
    pending: counts.pending ?? 0,
    inProgress: counts['in-progress'] ?? 0,
    completed: counts.completed ?? 0,
  };

  return hasResponse(data);
}

/**
 * @param {TaskStatus} clientStatus
 * @returns {Promise<BaseResponseType<{ "status": TaskStatus, "count": number }>>}
 * */
async function getCountByStatus(clientStatus) {
  const tasks = await readTasksDB({ status: clientStatus });
  const count = tasks.length;

  /** @type {{ "status": TaskStatus, "count": number }} */
  const data = {
    status: clientStatus,
    count: count,
  };

  return hasResponse(data);
}

module.exports = {
  getSummary,
  getCountByStatus,
};
