const { Router } = require('express');
const productRouter = require('./productRouter');
const userRouter = require('./userRouter');
const categoryRouter = require('./categoryRouter');
const reviewRouter = require('./reviewRouter');
const orderRouter = require('./orderRouter');
const orderItemRouter = require('./orderItemRouter');

const router = Router();

router.use('/products', productRouter);
router.use('/users', userRouter);
router.use('/categories', categoryRouter);
router.use('/reviews', reviewRouter);
router.use('/orders', orderRouter);
router.use('/order-items', orderItemRouter);

module.exports = router;

