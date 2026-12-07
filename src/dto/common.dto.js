/**
 * @typedef {Object} TaskCreatorDto
 * @property {string} creatorId
 */

/**
 * @typedef {Object} CommonTaskDto
 * @property {string} title
 * @property {string} [description]
 * @property {TaskPriority} [priority]
 */

/**
 * @typedef {Object} CommonWorkerDto
 * @property {string} workerId
 * @property {string} workerName
 */

/** @typedef {'pending' | 'in-progress' | 'completed'} TaskStatus */

/** @typedef {'low' | 'medium'| 'high'} TaskPriority */

module.exports = {};
