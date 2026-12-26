import { NextFunction, Request, Response } from 'express';
import userService from '../services/user.service';
import { getBaseUrl, getUploadedFile } from '../utils/request';

class UserController {
  public async registration(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const data = await userService.registration({
        email: req.body?.email,
        password: req.body?.password,
        first_name: req.body?.first_name,
        last_name: req.body?.last_name,
        avatarFile: getUploadedFile(req, 'avatar'),
        baseUrl: getBaseUrl(req)
      });
      return res.status(201).json(data);
    } catch (error) {
      return next(error);
    }
  }

  public async login(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const data = await userService.login(req.body ?? {});
      return res.json(data);
    } catch (error) {
      return next(error);
    }
  }

  public async activate(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await userService.activate(req.params.link));
    } catch (error) {
      return next(error);
    }
  }

  public async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const message = await userService.forgotPassword(req.body?.email, getBaseUrl(req));
      return res.json({ message });
    } catch (error) {
      return next(error);
    }
  }

  public async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const message = await userService.resetPassword(req.params.token, req.body?.password);
      return res.json({ message });
    } catch (error) {
      return next(error);
    }
  }

  public check(req: Request, res: Response): Response {
    return res.json({ message: 'All correct!', user: req.user });
  }

  public async uploadAvatar(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await userService.uploadAvatar(req.user!.id, getUploadedFile(req, 'avatar')));
    } catch (error) {
      return next(error);
    }
  }

  public async getAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      return res.json(await userService.getAll());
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
      return res.json(await userService.getById(req.params.id, req.user!));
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
      return res.status(201).json(await userService.createUser(req.body ?? {}));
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
      return res.json(await userService.updateUser(req.params.id, req.body ?? {}, req.user!));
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
      await userService.deleteUser(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

export default new UserController();

