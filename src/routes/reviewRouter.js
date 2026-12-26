const { Router } = require('express');
const reviewController = require('../controllers/reviewController');

const router = Router();

router.get('/', reviewController.getAll);
router.get('/:id', reviewController.getById);
router.post('/', reviewController.create);
router.put('/:id', reviewController.update);
router.patch('/:id', reviewController.update);
router.delete('/:id', reviewController.delete);

module.exports = router;

