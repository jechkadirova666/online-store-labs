import { CategoryAttributes } from '../models';
import categoryRepository from '../repositories/category.repository';
import { CategoryDto } from '../dto';
import { HttpError } from '../utils/httpError';
import { parseId, requireString } from '../utils/validation';

type CategoryInput = Record<string, unknown>;

class CategoryService {
  public async getAll(): Promise<CategoryDto[]> {
    const categories = await categoryRepository.findAll();
    return categories.map((category) => new CategoryDto(category));
  }

  public async getById(idInput: unknown): Promise<CategoryDto> {
    const id = parseId(idInput);
    const category = id === null ? null : await categoryRepository.findById(id);
    if (!category) {
      throw new HttpError(404, 'Категория не найдена');
    }
    return new CategoryDto(category);
  }

  public async create(input: CategoryInput): Promise<CategoryDto> {
    const category = await categoryRepository.create({
      name: requireString(input.name, 'name'),
      description: requireString(input.description, 'description')
    });
    return new CategoryDto(category);
  }

  public async update(idInput: unknown, input: CategoryInput): Promise<CategoryDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Категория не найдена');
    }

    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Категория не найдена');
    }

    const updates: Partial<CategoryAttributes> = {};
    if (input.name !== undefined) updates.name = requireString(input.name, 'name');
    if (input.description !== undefined) {
      updates.description = requireString(input.description, 'description');
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'Нет полей для обновления');
    }

    const updated = await categoryRepository.updateById(id, updates);
    if (!updated) {
      throw new HttpError(404, 'Категория не найдена');
    }
    return new CategoryDto(updated);
  }

  public async delete(idInput: unknown): Promise<void> {
    const id = parseId(idInput);
    const deleted = id === null ? null : await categoryRepository.deleteById(id);
    if (!deleted) {
      throw new HttpError(404, 'Категория не найдена');
    }
  }
}

export default new CategoryService();

