import { Router } from 'express';
import { body } from 'express-validator';
import {
  applyDefaultRoutine,
  completeTask,
  createTask,
  deleteTask,
  getCalendarTasks,
  getTaskStats,
  getTasks,
  updateTask,
} from '../controllers/taskController.js';
import {
  TASK_CATEGORIES,
  TASK_FREQUENCIES,
  TASK_STATUSES,
} from '../models/CareTask.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);

const createTaskRules = [
  body('pet').notEmpty().withMessage('Please select a pet.'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Title must be between 2 and 120 characters.'),
  body('category')
    .optional()
    .isIn(TASK_CATEGORIES)
    .withMessage('Invalid task category.'),
  body('frequency')
    .optional()
    .isIn(TASK_FREQUENCIES)
    .withMessage('Invalid task frequency.'),
  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required.')
    .isISO8601()
    .withMessage('Invalid due date.')
    .bail()
    .custom((value, { req }) => {
      // New tasks are scheduled for now or later, never in the past.
      const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
      const [hh, mm] = String(req.body.time || '09:00').split(':').map(Number);
      const when = new Date(y, m - 1, d, hh || 0, mm || 0);
      if (Number.isNaN(when.getTime())) throw new Error('Invalid due date.');
      if (when.getTime() < Date.now() - 2 * 60_000) {
        throw new Error('Due date and time cannot be in the past.');
      }
      return true;
    }),
  body('time')
    .optional({ values: 'falsy' })
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Time must be in HH:mm format.'),
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
];

const updateTaskRules = [
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid due date.'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Title must be between 2 and 120 characters.'),
  body('category')
    .optional()
    .isIn(TASK_CATEGORIES)
    .withMessage('Invalid task category.'),
  body('frequency')
    .optional()
    .isIn(TASK_FREQUENCIES)
    .withMessage('Invalid task frequency.'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Invalid task status.'),
  body('time')
    .optional({ values: 'falsy' })
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Time must be in HH:mm format.'),
];

router.get('/stats', getTaskStats);
router.get('/calendar', getCalendarTasks);
router.post('/default-routine', applyDefaultRoutine);
router.post('/apply-default/:petId', validateObjectId('petId'), applyDefaultRoutine);

router.route('/').get(getTasks).post(createTaskRules, validate, createTask);

router.param('id', validateObjectId('id'));

router
  .route('/:id')
  .put(updateTaskRules, validate, updateTask)
  .delete(deleteTask);

router.patch('/:id/complete', completeTask);

export default router;

