import { NextFunction, Request, Response } from 'express';
import reviewService from '../services/review.service';

class ReviewController {
  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const reviews = await reviewService.getAll({
        productId: req.query.productId,
        userId: req.query.userId
      });
      return res.json(reviews);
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
      return res.json(await reviewService.getById(req.params.id));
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
      return res.status(201).json(await reviewService.create(req.user!, req.body ?? {}));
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
      return res.json(
        await reviewService.update(req.params.id, req.user!, req.body ?? {})
      );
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
      await reviewService.delete(req.params.id, req.user!);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new ReviewController();

