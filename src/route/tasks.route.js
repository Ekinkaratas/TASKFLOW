const express = require('express');
const router = express.Router();

const taskController = require('../controller/tasks.controller');
const {
  validateCreateTask,
  validateAllTasks,
  validateSpecificTask,
  validateUpdateTask,
  validateUpdateWorkers,
  validateUpdateStatus,
  validateFilterTasks,
} = require('../middleware/validation.middleware');

router.post('/', validateCreateTask, taskController.createTask);
router.get('/', taskController.getAllTasksNoAUTH);
router.get('/filters/', validateFilterTasks, taskController.getfilterTasks);
router.get('/:userId', validateAllTasks, taskController.getTasks);
router.get('/:userId/:taskId', validateSpecificTask, taskController.getTask);
router.patch(
  '/:userId/:taskId',
  validateSpecificTask,
  validateUpdateTask,
  taskController.updateTask
);
router.patch(
  '/:userId/:taskId/workers',
  validateSpecificTask,
  validateUpdateWorkers,
  taskController.updateTaskWorkers
);
router.patch(
  '/:userId/:taskId/status',
  validateSpecificTask,
  validateUpdateStatus,
  taskController.updateTaskStatus
);
router.delete(
  '/:userId/:taskId',
  validateSpecificTask,
  taskController.deleteTask
);

module.exports = router;
