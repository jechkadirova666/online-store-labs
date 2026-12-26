const { Router } = require('express');
const orderItemController = require('../controllers/orderItemController');

const router = Router();

router.get('/', orderItemController.getAll);
router.get('/:id', orderItemController.getById);
router.post('/', orderItemController.create);
router.put('/:id', orderItemController.update);
router.patch('/:id', orderItemController.update);
router.delete('/:id', orderItemController.delete);

module.exports = router;

