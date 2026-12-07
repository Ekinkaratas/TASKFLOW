/** @typedef {import('../common.dto').TaskCreatorDto} TaskCreatorDto */
/** @typedef {import('../common.dto').CommonTaskDto} CommonTaskDto */
/** @typedef {import('../common.dto').TaskStatus} TaskStatus */

/**
 *  @typedef {Object} CreateTaskReqDto
 *  @property {CommonTaskDto} task
 *  @property {TaskCreatorDto} createdBy
 */

/**
 * @typedef {Object} UpdateTaskReqDto
 * @property {Partial<CommonTaskDto>} [task]
 */

/**
 * @typedef {Object} UpdateTaskStatusReqDto
 * @property {TaskStatus} status
 */

module.exports = {};
