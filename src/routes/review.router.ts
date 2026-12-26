import { Router } from 'express';
import reviewController from '../controllers/review.controller';
import { checkRole } from '../middlewares/checkRoleMiddleware';

const router = Router();

router.get('/', reviewController.getAll);
router.get('/:id', reviewController.getById);
router.post('/', checkRole('USER', 'ADMIN'), reviewController.create);
router.put('/:id', checkRole('USER', 'ADMIN'), reviewController.update);
router.patch('/:id', checkRole('USER', 'ADMIN'), reviewController.update);
router.delete('/:id', checkRole('USER', 'ADMIN'), reviewController.delete);

export default router;

