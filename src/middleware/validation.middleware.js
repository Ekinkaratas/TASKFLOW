/** @typedef {import('../dto/request/tasks.request.dto').CreateTaskReqDto} CreateTaskReqDto*/
/** @typedef {import('../dto/request/tasks.request.dto').CommonTaskDto} CommonTaskDto*/

const { generateHttpErrorResponse } = require('../utils/response');

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const TASK_STATUSES = ['pending', 'in-progress', 'completed'];

const TASK_PRIORITY = ['low', 'medium', 'high'];

/**
 * @param {string[]} errors
 * @param {import('express').Response} res
 */
function hasResponseErrors(errors, res) {
  if (errors.length > 0) {
    res.status(400).json(generateHttpErrorResponse(errors.join(', ')));
    return true;
  }
  return false;
}

// #region  TASKS
/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateCreateTask(req, res, next) {
  const body = req.body ?? {};

  /** @type {string[]} */
  const errors = [];

  if (typeof body.task === 'object' && body.task !== null) {
    if (typeof body.task.title !== 'string' || body.task.title.trim() === '') {
      errors.push('title zorunlu ve boş olmayan bir metin olmalı');
    } else if (body.task.title.length > 100) {
      errors.push('title en fazla 100 karakter olabilir');
    }

    if (body.task.description !== undefined && body.task.description !== null) {
      if (typeof body.task.description !== 'string') {
        errors.push('description bir metin olmalı');
      } else if (body.task.description.length > 500) {
        errors.push('description max. 500 karakter olmalı.');
      }
    }

    if (
      body.task.priority !== undefined &&
      body.task.priority !== null &&
      !TASK_PRIORITY.includes(body.task.priority)
    ) {
      errors.push(
        `priority alanı şu değerlerden biri olmalıdır: ${TASK_PRIORITY.join(', ')}`
      );
    }
  } else {
    errors.push('task zorunlu ve boş olmayan bir obje olmalı');
  }

  if (typeof body.createdBy === 'object' && body.createdBy !== null) {
    if (
      typeof body.createdBy.creatorId !== 'string' ||
      body.createdBy.creatorId.trim() === ''
    ) {
      errors.push('creatorId zorunlu ve boş olmayan bir metin olmalı');
    } else if (!UUID_REGEX.test(body.createdBy.creatorId.trim())) {
      errors.push('Geçersiz creatorId formatı. Geçerli bir UUID giriniz.');
    }
  } else {
    errors.push('createdBy zorunlu ve boş olmayan bir obje olmalı');
  }

  if (hasResponseErrors(errors, res)) return;

  /** @type {CreateTaskReqDto} */
  const cleanBody = {
    task: {
      title: body.task.title.trim(),
      description: body.task.description ? body.task.description.trim() : '',
    },
    createdBy: {
      creatorId: body.createdBy.creatorId.trim(),
    },
  };

  if (body.task.priority !== undefined && body.task.priority !== null) {
    cleanBody.task.priority = body.task.priority;
  }

  req.body = cleanBody;

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateAllTasks(req, res, next) {
  const userId = req.params.userId;

  /** @type {string[]} */
  const errors = [];

  if (typeof userId !== 'string') {
    errors.push('id alanı zorunlu ve string olmak zorundadır.');
  } else if (!UUID_REGEX.test(userId.trim())) {
    errors.push('Geçersiz id formatı. Geçerli bir UUID giriniz.');
  }

  if (hasResponseErrors(errors, res)) return;

  req.params = {
    userId: String(userId).trim(),
  };

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateSpecificTask(req, res, next) {
  const userId = req.params.userId;
  const taskId = req.params.taskId;

  /** @type {string[]} */
  const errors = [];

  if (typeof userId !== 'string') {
    errors.push('userId alanı zorunlu ve string olmak zorundadır.');
  } else if (!UUID_REGEX.test(userId.trim())) {
    errors.push('Geçersiz userId formatı. Geçerli bir UUID giriniz.');
  }

  if (typeof taskId !== 'string') {
    errors.push('taskId alanı zorunlu ve string olmak zorundadır.');
  } else if (!UUID_REGEX.test(taskId.trim())) {
    errors.push('Geçersiz taskId formatı. Geçerli bir UUID giriniz.');
  }

  if (hasResponseErrors(errors, res)) return;

  req.params = {
    userId: String(userId).trim(),
    taskId: String(taskId).trim(),
  };

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateUpdateTask(req, res, next) {
  const body = req.body ?? {};

  /** @type {string[]} */
  const errors = [];

  if (
    typeof body.task !== 'object' ||
    body.task === null ||
    Array.isArray(body.task)
  ) {
    errors.push('task alanı geçerli bir obje olmalıdır.');
    if (hasResponseErrors(errors, res)) return;
  }

  /** @type {Partial<CommonTaskDto>} */
  const cleanTask = {};

  if (body.task.title !== null && body.task.title !== undefined) {
    if (typeof body.task.title !== 'string' || body.task.title.trim() === '') {
      errors.push('title bir metin olmalı');
    } else if (body.task.title.trim().length > 100) {
      errors.push('title en fazla 100 karakter olabilir');
    } else {
      cleanTask.title = body.task.title.trim();
    }
  }

  if (body.task.description !== undefined && body.task.description !== null) {
    if (typeof body.task.description !== 'string') {
      errors.push('description bir metin olmalı');
    } else if (body.task.description.trim().length > 500) {
      errors.push('description max. 500 karakter olmalı.');
    } else {
      cleanTask.description = body.task.description.trim();
    }
  }

  if (body.task.priority !== undefined && body.task.priority !== null) {
    if (!TASK_PRIORITY.includes(body.task.priority)) {
      errors.push(
        `priority alanı şu değerlerden biri olmalıdır: ${TASK_PRIORITY.join(', ')}`
      );
    } else {
      cleanTask.priority = body.task.priority;
    }
  }

  if (errors.length === 0 && Object.keys(cleanTask).length === 0) {
    errors.push(
      'Güncellenecek en az bir geçerli alan (title, description, priority) göndermelisiniz.'
    );
  }

  if (hasResponseErrors(errors, res)) return;

  req.body = {
    task: cleanTask,
  };

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateUpdateWorkers(req, res, next) {
  const body = req.body ?? {};

  /** @type {string[]} */
  const errors = [];

  if (!Array.isArray(body.workerId) || body.workerId.length === 0) {
    errors.push('workerId en az bir eleman içeren bir dizi olmalıdır.');
  } else {
    const hasInvalidUuid = body.workerId.some(
      (/** @type {unknown} */ id) =>
        typeof id !== 'string' || !UUID_REGEX.test(id.trim())
    );

    if (hasInvalidUuid) {
      errors.push(
        'workerId dizisindeki tüm değerler geçerli bir UUID formatında olmalıdır.'
      );
    }
  }

  if (body.isDelete !== undefined && typeof body.isDelete !== 'boolean') {
    errors.push('isDelete alanı boolean (true veya false) olmalıdır.');
  }

  if (hasResponseErrors(errors, res)) return;

  const cleanWorkerIds = [
    ...new Set(body.workerId.map((/** @type {string} */ id) => id.trim())),
  ];

  req.body = {
    workerId: cleanWorkerIds,
    isDelete: body.isDelete ?? false,
  };

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateUpdateStatus(req, res, next) {
  const body = req.body ?? {};

  /** @type {string[]} */
  const errors = [];

  if (!TASK_STATUSES.includes(body.status)) {
    errors.push(
      `status alanı şu değerlerden biri olmalıdır: ${TASK_STATUSES.join(', ')}`
    );
  }

  if (hasResponseErrors(errors, res)) return;

  req.body = {
    status: body.status,
  };

  next();
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateFilterTasks(req, res, next) {
  const { status, priority } = req.query ?? {};

  /** @type {string[]} */
  const errors = [];

  if (
    status !== undefined &&
    (typeof status !== 'string' || !TASK_STATUSES.includes(status))
  ) {
    errors.push(
      `status alanı şu değerlerden biri olmalıdır: ${TASK_STATUSES.join(', ')}`
    );
  }

  if (
    priority !== undefined &&
    (typeof priority !== 'string' || !TASK_PRIORITY.includes(priority))
  ) {
    errors.push(
      `priority alanı şu değerlerden biri olmalıdır: ${TASK_PRIORITY.join(', ')}`
    );
  }

  if (hasResponseErrors(errors, res)) return;

  next();
}
// #endregion

// #region REPORTS
/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validateReportsStatus(req, res, next) {
  const { status } = req.params ?? {};

  /** @type {string[]} */
  const errors = [];

  if (typeof status === 'string') {
    if (!TASK_STATUSES.includes(status)) {
      errors.push(
        `status alanı şu değerlerden biri olmalıdır: ${TASK_STATUSES.join(', ')}`
      );
    }
  } else {
    errors.push(
      `status alanı zorunlu ve şu değerlerden biri olmalıdır: ${TASK_STATUSES.join(', ')}`
    );
  }
  if (hasResponseErrors(errors, res)) return;

  req.params = {
    status: status,
  };

  next();
}

// #endregion
module.exports = {
  validateCreateTask,
  validateAllTasks,
  validateSpecificTask,
  validateUpdateTask,
  validateUpdateWorkers,
  validateUpdateStatus,
  validateFilterTasks,
  validateReportsStatus,
};
