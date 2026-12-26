import { ProductAttributes } from '../models';
import productRepository from '../repositories/product.repository';
import categoryRepository from '../repositories/category.repository';
import { ProductDto } from '../dto';
import { HttpError } from '../utils/httpError';
import {
  parseId,
  parseInteger,
  parseNumber,
  parseOptionalInteger,
  requireId,
  requireString
} from '../utils/validation';
import fileService, { UploadInput } from './file.service';

type ProductInput = Record<string, unknown>;

export interface ProductFiltersInput {
  categoryId?: unknown;
  search?: unknown;
}

class ProductService {
  private async ensureCategoryExists(categoryId: number | null): Promise<void> {
    if (categoryId === null) {
      return;
    }
    const category = await categoryRepository.findById(categoryId);
    if (!category) {
      throw new HttpError(400, 'Категория не найдена');
    }
  }

  private async findDto(id: number): Promise<ProductDto> {
    const product = await productRepository.findById(id);
    if (!product) {
      throw new HttpError(404, 'Товар не найден');
    }
    return new ProductDto(product);
  }

  public async getAll(filtersInput: ProductFiltersInput = {}): Promise<ProductDto[]> {
    const categoryId =
      filtersInput.categoryId === undefined
        ? undefined
        : requireId(filtersInput.categoryId, 'categoryId');
    const search =
      typeof filtersInput.search === 'string' && filtersInput.search.trim()
        ? filtersInput.search.trim()
        : undefined;

    const products = await productRepository.findAll({ categoryId, search });
    return products.map((product) => new ProductDto(product));
  }

  public async getById(idInput: unknown): Promise<ProductDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Товар не найден');
    }
    return this.findDto(id);
  }

  public async create(input: ProductInput, imageFile?: UploadInput): Promise<ProductDto> {
    let pendingImage: string | null = null;

    try {
      const name = requireString(input.name, 'name');
      const description = requireString(input.description, 'description');
      const price = parseNumber(input.price, 'price', 0);
      const stockQuantity = parseOptionalInteger(input.stockQuantity, 'stockQuantity', 0) ?? 0;
      const categoryId =
        input.categoryId === undefined || input.categoryId === null
          ? null
          : requireId(input.categoryId, 'categoryId');
      await this.ensureCategoryExists(categoryId);

      if (imageFile) {
        pendingImage = await fileService.saveImage(imageFile, 'product');
      }

      const product = await productRepository.create({
        name,
        description,
        price,
        image:
          pendingImage ||
          (input.image === undefined ? undefined : requireString(input.image, 'image')),
        categoryId,
        stockQuantity
      });
      pendingImage = null;

      return this.findDto(product.id);
    } catch (error) {
      if (pendingImage) {
        fileService.removeFile(pendingImage);
      }
      throw error;
    }
  }

  public async update(
    idInput: unknown,
    input: ProductInput,
    imageFile?: UploadInput
  ): Promise<ProductDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Товар не найден');
    }

    const product = await productRepository.findById(id);
    if (!product) {
      throw new HttpError(404, 'Товар не найден');
    }

    let pendingImage: string | null = null;
    try {
      const updates: Partial<ProductAttributes> = {};

      if (input.name !== undefined) updates.name = requireString(input.name, 'name');
      if (input.description !== undefined) {
        updates.description = requireString(input.description, 'description');
      }
      if (input.price !== undefined) updates.price = parseNumber(input.price, 'price', 0);
      if (input.stockQuantity !== undefined) {
        updates.stockQuantity = parseInteger(input.stockQuantity, 'stockQuantity', 0);
      }
      if (input.categoryId !== undefined) {
        updates.categoryId =
          input.categoryId === null ? null : requireId(input.categoryId, 'categoryId');
        await this.ensureCategoryExists(updates.categoryId);
      }

      if (imageFile) {
        pendingImage = await fileService.saveImage(imageFile, 'product');
        if (pendingImage) {
          updates.image = pendingImage;
        }
      } else if (input.image !== undefined) {
        updates.image = requireString(input.image, 'image');
      }

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      const oldImage = product.image;
      const updated = await productRepository.updateById(id, updates);
      pendingImage = null;
      if (!updated) {
        throw new HttpError(404, 'Товар не найден');
      }

      if (updates.image !== undefined && updates.image !== oldImage) {
        fileService.removeFile(oldImage);
      }

      return this.findDto(id);
    } catch (error) {
      if (pendingImage) {
        fileService.removeFile(pendingImage);
      }
      throw error;
    }
  }

  public async delete(idInput: unknown): Promise<void> {
    const id = parseId(idInput);
    const deleted = id === null ? null : await productRepository.deleteById(id);
    if (!deleted) {
      throw new HttpError(404, 'Товар не найден');
    }
    fileService.removeFile(deleted.image);
  }
}

export default new ProductService();
