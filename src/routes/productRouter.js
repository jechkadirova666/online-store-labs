const { Router } = require('express');
const productController = require('../controllers/productController');
const { checkRole } = require('../middlewares/checkRoleMiddleware');

const router = Router();

router.get('/', productController.getAll);
router.get('/:id', productController.getById);
router.post('/', checkRole('ADMIN'), productController.create);
router.put('/:id', checkRole('ADMIN'), productController.update);
router.patch('/:id', checkRole('ADMIN'), productController.update);
router.delete('/:id', checkRole('ADMIN'), productController.delete);

module.exports = router;
