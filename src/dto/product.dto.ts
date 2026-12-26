import { Product } from '../models';
import { CategoryDto } from './category.dto';

export class ProductDto {
  public id: number;
  public name: string;
  public image: string;
  public description: string;
  public price: number;
  public categoryId: number | null;
  public stockQuantity: number;
  public category: CategoryDto | null;

  constructor(model: Product) {
    this.id = model.id;
    this.name = model.name;
    this.image = model.image;
    this.description = model.description;
    this.price = Number(model.price);
    this.categoryId = model.categoryId ?? null;
    this.stockQuantity = model.stockQuantity;
    this.category = model.category ? new CategoryDto(model.category) : null;
  }
}

