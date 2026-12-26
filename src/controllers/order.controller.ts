import { NextFunction, Request, Response } from 'express';
import orderService from '../services/order.service';

class OrderController {
  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const orders = await orderService.getAll(req.user!, {
        userId: req.query.userId,
        status: req.query.status
      });
      return res.json(orders);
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
      return res.json(await orderService.getById(req.params.id, req.user!));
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
      return res.status(201).json(await orderService.create(req.user!, req.body ?? {}));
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
      return res.json(await orderService.update(req.params.id, req.body ?? {}));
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
      await orderService.delete(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new OrderController();

