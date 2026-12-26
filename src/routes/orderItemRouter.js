const { Router } = require('express');
const orderItemController = require('../controllers/orderItemController');
const { checkRole, authMiddleware } = require('../middlewares/checkRoleMiddleware');

const router = Router();

router.use(authMiddleware);

router.get('/', orderItemController.getAll);
router.get('/:id', orderItemController.getById);
router.post('/', checkRole('ADMIN'), orderItemController.create);
router.put('/:id', checkRole('ADMIN'), orderItemController.update);
router.patch('/:id', checkRole('ADMIN'), orderItemController.update);
router.delete('/:id', checkRole('ADMIN'), orderItemController.delete);

module.exports = router;
