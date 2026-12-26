import { NextFunction, Request, Response } from 'express';
import productService from '../services/product.service';
import { getUploadedFile } from '../utils/request';

class ProductController {
  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const products = await productService.getAll({
        categoryId: req.query.categoryId,
        search: req.query.search
      });
      return res.json(products);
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
      return res.json(await productService.getById(req.params.id));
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
      const product = await productService.create(req.body ?? {}, getUploadedFile(req, 'image'));
      return res.status(201).json(product);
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
      const product = await productService.update(
        req.params.id,
        req.body ?? {},
        getUploadedFile(req, 'image')
      );
      return res.json(product);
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
      await productService.delete(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new ProductController();

