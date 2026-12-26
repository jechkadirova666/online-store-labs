import { Router } from 'express';
import orderItemController from '../controllers/orderItem.controller';
import { authMiddleware, checkRole } from '../middlewares/checkRoleMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/', orderItemController.getAll);
router.get('/:id', orderItemController.getById);
router.post('/', checkRole('ADMIN'), orderItemController.create);
router.put('/:id', checkRole('ADMIN'), orderItemController.update);
router.patch('/:id', checkRole('ADMIN'), orderItemController.update);
router.delete('/:id', checkRole('ADMIN'), orderItemController.delete);

export default router;

