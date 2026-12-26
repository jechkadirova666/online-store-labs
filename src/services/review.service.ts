import { ReviewAttributes } from '../models';
import reviewRepository from '../repositories/review.repository';
import productRepository from '../repositories/product.repository';
import userRepository from '../repositories/user.repository';
import { ReviewDto } from '../dto';
import { HttpError } from '../utils/httpError';
import { parseId, requireId, requireString } from '../utils/validation';
import { CurrentUser } from './user.service';

type ReviewInput = Record<string, unknown>;

export interface ReviewFiltersInput {
  productId?: unknown;
  userId?: unknown;
}

class ReviewService {
  private async findDto(id: number): Promise<ReviewDto> {
    const review = await reviewRepository.findById(id);
    if (!review) {
      throw new HttpError(404, 'Отзыв не найден');
    }
    return new ReviewDto(review);
  }

  private canModify(review: { userId: number }, currentUser: CurrentUser): boolean {
    return currentUser.role === 'ADMIN' || review.userId === currentUser.id;
  }

  public async getAll(filtersInput: ReviewFiltersInput = {}): Promise<ReviewDto[]> {
    const productId =
      filtersInput.productId === undefined
        ? undefined
        : requireId(filtersInput.productId, 'productId');
    const userId =
      filtersInput.userId === undefined ? undefined : requireId(filtersInput.userId, 'userId');

    const reviews = await reviewRepository.findAll({ productId, userId });
    return reviews.map((review) => new ReviewDto(review));
  }

  public async getById(idInput: unknown): Promise<ReviewDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Отзыв не найден');
    }
    return this.findDto(id);
  }

  /** The review author is always taken from the JWT (currentUser), never from the body. */
  public async create(currentUser: CurrentUser, input: ReviewInput): Promise<ReviewDto> {
    const productId = requireId(input.productId, 'productId');
    const text = requireString(input.text, 'text');

    const [product, user] = await Promise.all([
      productRepository.findById(productId),
      userRepository.findById(currentUser.id)
    ]);
    if (!product) {
      throw new HttpError(400, 'Товар не найден');
    }
    if (!user) {
      throw new HttpError(400, 'Пользователь не найден');
    }

    const review = await reviewRepository.create({
      productId,
      userId: currentUser.id,
      text
    });
    return this.findDto(review.id);
  }

  public async update(
    idInput: unknown,
    currentUser: CurrentUser,
    input: ReviewInput
  ): Promise<ReviewDto> {
    const id = parseId(idInput);
    const review = id === null ? null : await reviewRepository.findById(id);
    if (!review) {
      throw new HttpError(404, 'Отзыв не найден');
    }
    if (!this.canModify(review, currentUser)) {
      throw new HttpError(403, 'Вы можете редактировать только свои отзывы');
    }

    const updates: Partial<ReviewAttributes> = {};
    if (input.productId !== undefined) {
      updates.productId = requireId(input.productId, 'productId');
      const product = await productRepository.findById(updates.productId);
      if (!product) {
        throw new HttpError(400, 'Товар не найден');
      }
    }
    if (input.text !== undefined) updates.text = requireString(input.text, 'text');

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'Нет полей для обновления');
    }

    const updated = await reviewRepository.updateById(id as number, updates);
    if (!updated) {
      throw new HttpError(404, 'Отзыв не найден');
    }
    return this.findDto(updated.id);
  }

  public async delete(idInput: unknown, currentUser: CurrentUser): Promise<void> {
    const id = parseId(idInput);
    const review = id === null ? null : await reviewRepository.findById(id);
    if (!review) {
      throw new HttpError(404, 'Отзыв не найден');
    }
    if (!this.canModify(review, currentUser)) {
      throw new HttpError(403, 'Вы можете удалять только свои отзывы');
    }

    await reviewRepository.deleteById(review.id);
  }
}

export default new ReviewService();
