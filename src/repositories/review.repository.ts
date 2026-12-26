import { WhereOptions } from 'sequelize';
import {
  Product,
  Review,
  ReviewAttributes,
  ReviewCreationAttributes,
  User
} from '../models';
import { SAFE_USER_ATTRIBUTES } from '../utils/constants';

export interface ReviewFilters {
  productId?: number;
  userId?: number;
}

const includeReview = [
  { model: Product, as: 'product' },
  { model: User, as: 'user', attributes: SAFE_USER_ATTRIBUTES }
];

class ReviewRepository {
  async findAll(filters: ReviewFilters = {}): Promise<Review[]> {
    const where: WhereOptions<ReviewAttributes> = {};
    if (filters.productId !== undefined) {
      where.productId = filters.productId;
    }
    if (filters.userId !== undefined) {
      where.userId = filters.userId;
    }

    return Review.findAll({
      where,
      include: includeReview,
      order: [['id', 'ASC']]
    });
  }

  async findById(id: number): Promise<Review | null> {
    return Review.findByPk(id, { include: includeReview });
  }

  async create(data: ReviewCreationAttributes): Promise<Review> {
    return Review.create(data);
  }

  async updateById(id: number, data: Partial<ReviewAttributes>): Promise<Review | null> {
    const review = await Review.findByPk(id);
    if (!review) {
      return null;
    }
    await review.update(data);
    return review;
  }

  async deleteById(id: number): Promise<Review | null> {
    const review = await Review.findByPk(id);
    if (!review) {
      return null;
    }
    await review.destroy();
    return review;
  }
}

export default new ReviewRepository();

