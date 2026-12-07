/** @typedef {import('./common.dto').CommonTaskDto} CommonTaskDto*/
/** @typedef {import('./common.dto').CommonWorkerDto} CommonWorkerDto */
/** @typedef {import('./common.dto').TaskCreatorDto} TaskCreatorDto */
/** @typedef {import('./common.dto').TaskStatus} TaskStatus */

/**
 * @typedef {Object} Tasks
 * @property {string} uuid
 * @property {CommonTaskDto} task
 * @property {TaskStatus} status
 * @property {TaskCreatorDto} createdBy
 * @property {CommonWorkerDto[]} workers
 * @property {string} createdAt
 * @property {string} [updatedAt]  
 */

module.exports = {};
