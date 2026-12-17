import { Router } from 'express';
import {
  getAdminStats,
  getAdminUsers,
  toggleUserStatus,
  changeUserRole,
  deleteUserAccount,
  getModerationQueues,
  moderateResource,
  deleteModeratedContent,
  resolveFlag,
  getAuditLogs,
} from '../controllers/adminController.js';
import protect from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));
router.param('id', validateObjectId('id'));

router.get('/stats', getAdminStats);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.patch('/users/:id/role', changeUserRole);
router.delete('/users/:id', deleteUserAccount);

router.get('/moderation', getModerationQueues);
router.patch('/moderation/:type/:id', moderateResource);
router.delete('/moderation/:type/:id', deleteModeratedContent);
router.patch('/flags/:id', resolveFlag);

router.get('/audit-logs', getAuditLogs);

export default router;

