const { Router } = require('express');
const reviewController = require('../controllers/reviewController');
const { checkRole } = require('../middlewares/checkRoleMiddleware');

const router = Router();

router.get('/', reviewController.getAll);
router.get('/:id', reviewController.getById);
router.post('/', checkRole('USER', 'ADMIN'), reviewController.create);
router.put('/:id', checkRole('USER', 'ADMIN'), reviewController.update);
router.patch('/:id', checkRole('USER', 'ADMIN'), reviewController.update);
router.delete('/:id', checkRole('USER', 'ADMIN'), reviewController.delete);

module.exports = router;
