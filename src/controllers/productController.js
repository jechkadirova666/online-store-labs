const { Op } = require('sequelize');
const { Product, Category } = require('../models');
const { HttpError } = require('../utils/httpError');
const {
  requireString,
  parseNumber,
  parseInteger,
  parseId,
  requireId
} = require('../utils/validation');
const fileService = require('../services/fileService');

const includeCategory = [{ model: Category, as: 'category' }];

async function ensureCategoryExists(categoryId) {
  if (categoryId === null) {
    return;
  }
  const category = await Category.findByPk(categoryId);
  if (!category) {
    throw new HttpError(400, 'Категория не найдена');
  }
}

async function findProduct(id) {
  return Product.findByPk(id, { include: includeCategory });
}

class ProductController {
  async getAll(req, res, next) {
    try {
      const where = {};
      if (req.query.categoryId !== undefined) {
        where.categoryId = requireId(req.query.categoryId, 'categoryId');
      }
      if (typeof req.query.search === 'string' && req.query.search.trim()) {
        const search = `%${req.query.search.trim()}%`;
        where[Op.or] = [{ name: { [Op.like]: search } }, { description: { [Op.like]: search } }];
      }

      const products = await Product.findAll({
        where,
        include: includeCategory,
        order: [['id', 'ASC']]
      });
      return res.json(products);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const product = id === null ? null : await findProduct(id);
      if (!product) {
        throw new HttpError(404, 'Товар не найден');
      }
      return res.json(product);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    let pendingImage = null;
    try {
      const body = req.body || {};
      const categoryId =
        body.categoryId === undefined || body.categoryId === null
          ? null
          : requireId(body.categoryId, 'categoryId');
      await ensureCategoryExists(categoryId);

      const imageFile = req.files && req.files.image;
      if (imageFile) {
        pendingImage = await fileService.saveImage(imageFile, 'product');
      }

      const product = await Product.create({
        name: requireString(body.name, 'name'),
        description: requireString(body.description, 'description'),
        price: parseNumber(body.price, 'price', { min: 0 }),
        image:
          pendingImage ||
          (body.image === undefined ? undefined : requireString(body.image, 'image')),
        categoryId,
        stockQuantity:
          body.stockQuantity === undefined
            ? 0
            : parseInteger(body.stockQuantity, 'stockQuantity', { min: 0 })
      });
      pendingImage = null;

      return res.status(201).json(await findProduct(product.id));
    } catch (error) {
      if (pendingImage) {
        fileService.removeFile(pendingImage);
      }
      return next(error);
    }
  }

  async update(req, res, next) {
    let pendingImage = null;
    try {
      const id = parseId(req.params.id);
      const product = id === null ? null : await Product.findByPk(id);
      if (!product) {
        throw new HttpError(404, 'Товар не найден');
      }

      const body = req.body || {};
      const updates = {};

      if (body.name !== undefined) updates.name = requireString(body.name, 'name');
      if (body.description !== undefined) updates.description = requireString(body.description, 'description');
      if (body.price !== undefined) updates.price = parseNumber(body.price, 'price', { min: 0 });
      if (body.stockQuantity !== undefined) {
        updates.stockQuantity = parseInteger(body.stockQuantity, 'stockQuantity', { min: 0 });
      }
      if (body.categoryId !== undefined) {
        updates.categoryId = body.categoryId === null ? null : requireId(body.categoryId, 'categoryId');
        await ensureCategoryExists(updates.categoryId);
      }

      const imageFile = req.files && req.files.image;
      if (imageFile) {
        pendingImage = await fileService.saveImage(imageFile, 'product');
        updates.image = pendingImage;
      } else if (body.image !== undefined) {
        updates.image = requireString(body.image, 'image');
      }

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      const oldImage = product.image;
      await product.update(updates);
      pendingImage = null;

      if (updates.image !== undefined && updates.image !== oldImage) {
        fileService.removeFile(oldImage);
      }

      return res.json(await findProduct(product.id));
    } catch (error) {
      if (pendingImage) {
        fileService.removeFile(pendingImage);
      }
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const product = id === null ? null : await Product.findByPk(id);
      if (!product) {
        throw new HttpError(404, 'Товар не найден');
      }

      const image = product.image;
      await product.destroy();
      fileService.removeFile(image);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new ProductController();
