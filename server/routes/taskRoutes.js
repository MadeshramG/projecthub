const express = require('express');
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema } = require('../validators/workspaceValidator');

const router = express.Router();

router.post('/', protect, validate(createTaskSchema), taskController.createTask);
router.put('/:id', protect, validate(updateTaskSchema), taskController.updateTask);
router.patch('/:id', protect, validate(updateTaskSchema), taskController.updateTask);
router.delete('/:id', protect, taskController.deleteTask);

module.exports = router;
