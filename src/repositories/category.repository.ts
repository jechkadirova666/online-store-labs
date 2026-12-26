import { Category, CategoryAttributes, CategoryCreationAttributes } from '../models';

class CategoryRepository {
  async findAll(): Promise<Category[]> {
    return Category.findAll({ order: [['id', 'ASC']] });
  }

  async findById(id: number): Promise<Category | null> {
    return Category.findByPk(id);
  }

  async findByName(name: string): Promise<Category | null> {
    return Category.findOne({ where: { name } });
  }

  async create(data: CategoryCreationAttributes): Promise<Category> {
    return Category.create(data);
  }

  async updateById(id: number, data: Partial<CategoryAttributes>): Promise<Category | null> {
    const category = await Category.findByPk(id);
    if (!category) {
      return null;
    }
    await category.update(data);
    return category;
  }

  async deleteById(id: number): Promise<Category | null> {
    const category = await Category.findByPk(id);
    if (!category) {
      return null;
    }
    await category.destroy();
    return category;
  }
}

export default new CategoryRepository();

