import { Router } from 'express';
import { checkout, listMyOrders } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const orderRouter = Router();

orderRouter.use(requireAuth);
orderRouter.post('/orders', checkout);
orderRouter.get('/orders/me', listMyOrders);
