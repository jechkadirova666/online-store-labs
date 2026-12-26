import { Router } from 'express';
import orderController from '../controllers/order.controller';
import { authMiddleware, checkRole } from '../middlewares/checkRoleMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/', orderController.getAll);
router.get('/:id', orderController.getById);
router.post('/', orderController.create);
router.put('/:id', checkRole('ADMIN'), orderController.update);
router.patch('/:id', checkRole('ADMIN'), orderController.update);
router.delete('/:id', checkRole('ADMIN'), orderController.delete);

export default router;

