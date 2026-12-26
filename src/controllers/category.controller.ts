import { NextFunction, Request, Response } from 'express';
import categoryService from '../services/category.service';

class CategoryController {
  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await categoryService.getAll());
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
      return res.json(await categoryService.getById(req.params.id));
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
      return res.status(201).json(await categoryService.create(req.body ?? {}));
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
      return res.json(await categoryService.update(req.params.id, req.body ?? {}));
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
      await categoryService.delete(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new CategoryController();

