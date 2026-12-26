import { User } from '../models';

export class UserDto {
  public id: number;
  public email: string;
  public first_name: string;
  public last_name: string;
  public avatar: string;
  public role: string;
  public activated: boolean;

  constructor(model: User) {
    this.id = model.id;
    this.email = model.email;
    this.first_name = model.first_name;
    this.last_name = model.last_name;
    this.avatar = model.avatar;
    this.role = model.role;
    this.activated = model.activated;
    // Пароль, activationLink и resetToken сюда НЕ попадают!
  }
}

