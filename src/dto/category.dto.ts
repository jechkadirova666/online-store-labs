import { Category } from '../models';

export class CategoryDto {
  public id: number;
  public name: string;
  public description: string;

  constructor(model: Category) {
    this.id = model.id;
    this.name = model.name;
    this.description = model.description;
  }
}

