import { NextFunction, Request, Response } from 'express';
import orderItemService from '../services/orderItem.service';

class OrderItemController {
  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const items = await orderItemService.getAll(req.user!, {
        orderId: req.query.orderId,
        productId: req.query.productId
      });
      return res.json(items);
    } catch (error) {
      return next(error);
    }
  }

  public async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await orderItemService.getById(req.params.id, req.user!));
    } catch (error) {
      return next(error);
    }
  }

  public async create(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.status(201).json(await orderItemService.create(req.body ?? {}));
    } catch (error) {
      return next(error);
    }
  }

  public async update(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await orderItemService.update(req.params.id, req.body ?? {}));
    } catch (error) {
      return next(error);
    }
  }

  public async delete(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      await orderItemService.delete(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new OrderItemController();
