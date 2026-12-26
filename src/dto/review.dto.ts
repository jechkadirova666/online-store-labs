import { Review } from '../models';
import { ProductDto } from './product.dto';
import { UserDto } from './user.dto';

export class ReviewDto {
  public id: number;
  public productId: number;
  public userId: number;
  public text: string;
  public product: ProductDto | null;
  public user: UserDto | null;

  constructor(model: Review) {
    this.id = model.id;
    this.productId = model.productId;
    this.userId = model.userId;
    this.text = model.text;
    this.product = model.product ? new ProductDto(model.product) : null;
    this.user = model.user ? new UserDto(model.user) : null;
  }
}

