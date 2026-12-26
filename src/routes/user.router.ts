import { Router } from 'express';
import userController from '../controllers/user.controller';
import { authMiddleware, checkRole } from '../middlewares/checkRoleMiddleware';

const router = Router();

// Public authentication routes
router.post('/registration', userController.registration);
router.post('/login', userController.login);
router.get('/activate/:link', userController.activate);
router.post('/forgot-password', userController.forgotPassword);
router.post('/reset-password/:token', userController.resetPassword);

// Current user
router.get('/check', authMiddleware, userController.check);
router.post('/avatar', authMiddleware, userController.uploadAvatar);

// CRUD (profile — for the owner or administrator, list/delete — for administrator)
router.get('/', checkRole('ADMIN'), userController.getAll);
router.get('/:id', authMiddleware, userController.getById);
router.post('/', checkRole('ADMIN'), userController.create);
router.put('/:id', authMiddleware, userController.update);
router.patch('/:id', authMiddleware, userController.update);
router.delete('/:id', checkRole('ADMIN'), userController.delete);

export default router;

