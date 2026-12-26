import { Router } from 'express';
import productRouter from './product.router';
import userRouter from './user.router';
import categoryRouter from './category.router';
import reviewRouter from './review.router';
import orderRouter from './order.router';
import orderItemRouter from './orderItem.router';

const router = Router();

router.use('/products', productRouter);
router.use('/users', userRouter);
router.use('/categories', categoryRouter);
router.use('/reviews', reviewRouter);
router.use('/orders', orderRouter);
router.use('/order-items', orderItemRouter);

export default router;
