const { Category } = require('../models');
const { HttpError } = require('../utils/httpError');
const { requireString, parseId } = require('../utils/validation');

class CategoryController {
  async getAll(req, res, next) {
    try {
      const categories = await Category.findAll({ order: [['id', 'ASC']] });
      return res.json(categories);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const category = id === null ? null : await Category.findByPk(id);
      if (!category) {
        throw new HttpError(404, 'Категория не найдена');
      }
      return res.json(category);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body || {};
      const category = await Category.create({
        name: requireString(body.name, 'name'),
        description: requireString(body.description, 'description')
      });
      return res.status(201).json(category);
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const category = id === null ? null : await Category.findByPk(id);
      if (!category) {
        throw new HttpError(404, 'Категория не найдена');
      }

      const body = req.body || {};
      const updates = {};
      if (body.name !== undefined) updates.name = requireString(body.name, 'name');
      if (body.description !== undefined) updates.description = requireString(body.description, 'description');
      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      await category.update(updates);
      return res.json(category);
    } catch (error) {
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const category = id === null ? null : await Category.findByPk(id);
      if (!category) {
        throw new HttpError(404, 'Категория не найдена');
      }
      await category.destroy();
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new CategoryController();

