import { Op } from 'sequelize';
import {
  Category,
  Product,
  ProductAttributes,
  ProductCreationAttributes
} from '../models';

export interface ProductFilters {
  categoryId?: number;
  search?: string;
}

const includeCategory = [{ model: Category, as: 'category' }];

class ProductRepository {
  async findAll(filters: ProductFilters = {}): Promise<Product[]> {
    // Sequelize's WhereAttributeHash typing does not allow symbol keys (Op.or),
    // therefore this builder object is intentionally loosely typed.
    const where: Record<string | symbol, unknown> = {};

    if (filters.categoryId !== undefined) {
      where.categoryId = filters.categoryId;
    }
    if (filters.search) {
      const search = `%${filters.search}%`;
      where[Op.or] = [
        { name: { [Op.like]: search } },
        { description: { [Op.like]: search } }
      ];
    }

    return Product.findAll({
      where,
      include: includeCategory,
      order: [['id', 'ASC']]
    });
  }

  async findById(id: number): Promise<Product | null> {
    return Product.findByPk(id, { include: includeCategory });
  }

  async create(data: ProductCreationAttributes): Promise<Product> {
    return Product.create(data);
  }

  async updateById(id: number, data: Partial<ProductAttributes>): Promise<Product | null> {
    const product = await Product.findByPk(id);
    if (!product) {
      return null;
    }
    await product.update(data);
    return product;
  }

  async deleteById(id: number): Promise<Product | null> {
    const product = await Product.findByPk(id);
    if (!product) {
      return null;
    }
    await product.destroy();
    return product;
  }
}

export default new ProductRepository();
