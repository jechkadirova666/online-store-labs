const { Router } = require('express');
const orderController = require('../controllers/orderController');
const { checkRole, authMiddleware } = require('../middlewares/checkRoleMiddleware');

const router = Router();

router.use(authMiddleware);

router.get('/', orderController.getAll);
router.get('/:id', orderController.getById);
router.post('/', orderController.create);
router.put('/:id', checkRole('ADMIN'), orderController.update);
router.patch('/:id', checkRole('ADMIN'), orderController.update);
router.delete('/:id', checkRole('ADMIN'), orderController.delete);

module.exports = router;
