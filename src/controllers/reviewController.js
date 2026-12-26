const { Review, Product, User } = require('../models');
const { HttpError } = require('../utils/httpError');
const { SAFE_USER_ATTRIBUTES } = require('../utils/constants');
const { requireString, parseId, requireId } = require('../utils/validation');

const includeReview = [
  { model: Product, as: 'product' },
  { model: User, as: 'user', attributes: SAFE_USER_ATTRIBUTES }
];

async function ensureReviewRefs(productId, userId) {
  const [product, user] = await Promise.all([Product.findByPk(productId), User.findByPk(userId)]);
  if (!product) {
    throw new HttpError(400, 'Товар не найден');
  }
  if (!user) {
    throw new HttpError(400, 'Пользователь не найден');
  }
}

async function findReview(id) {
  return Review.findByPk(id, { include: includeReview });
}

function canModifyReview(review, user) {
  return user.role === 'ADMIN' || review.userId === user.id;
}

class ReviewController {
  async getAll(req, res, next) {
    try {
      const where = {};
      if (req.query.productId !== undefined) {
        where.productId = requireId(req.query.productId, 'productId');
      }
      if (req.query.userId !== undefined) {
        where.userId = requireId(req.query.userId, 'userId');
      }

      const reviews = await Review.findAll({ where, include: includeReview, order: [['id', 'ASC']] });
      return res.json(reviews);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const review = id === null ? null : await findReview(id);
      if (!review) {
        throw new HttpError(404, 'Отзыв не найден');
      }
      return res.json(review);
    } catch (error) {
      return next(error);
    }
  }

  /** The review author is always taken from the JWT (req.user), never from the request body. */
  async create(req, res, next) {
    try {
      const body = req.body || {};
      const productId = requireId(body.productId, 'productId');
      const userId = req.user.id;
      await ensureReviewRefs(productId, userId);

      const review = await Review.create({
        productId,
        userId,
        text: requireString(body.text, 'text')
      });
      return res.status(201).json(await findReview(review.id));
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const review = id === null ? null : await Review.findByPk(id);
      if (!review) {
        throw new HttpError(404, 'Отзыв не найден');
      }
      if (!canModifyReview(review, req.user)) {
        throw new HttpError(403, 'Вы можете редактировать только свои отзывы');
      }

      const body = req.body || {};
      const updates = {};
      if (body.productId !== undefined) {
        updates.productId = requireId(body.productId, 'productId');
        const product = await Product.findByPk(updates.productId);
        if (!product) {
          throw new HttpError(400, 'Товар не найден');
        }
      }
      if (body.text !== undefined) updates.text = requireString(body.text, 'text');

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      await review.update(updates);
      return res.json(await findReview(review.id));
    } catch (error) {
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const review = id === null ? null : await Review.findByPk(id);
      if (!review) {
        throw new HttpError(404, 'Отзыв не найден');
      }
      if (!canModifyReview(review, req.user)) {
        throw new HttpError(403, 'Вы можете удалять только свои отзывы');
      }

      await review.destroy();
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new ReviewController();
