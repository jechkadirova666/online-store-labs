import 'dotenv/config';

import bcrypt from 'bcryptjs';
import { seq } from '../config/db';
import { Category, Product, User } from '../models';

async function seed(): Promise<void> {
  await seq.authenticate();
  await seq.sync();

  const email = process.env.ADMIN_EMAIL || 'admin@online-store.local';
  const password = process.env.ADMIN_PASSWORD || 'Admin12345';
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 10;

  let admin = await User.findOne({ where: { email } });
  if (!admin) {
    admin = await User.create({
      email,
      password: await bcrypt.hash(password, rounds),
      first_name: 'Администратор',
      last_name: 'Магазина',
      avatar: '/uploads/default-avatar.png',
      role: 'ADMIN',
      activationLink: '',
      activated: true
    });
    console.log(`Создан администратор: ${email} / ${password}`);
  } else {
    let changed = false;
    if (admin.role !== 'ADMIN') {
      admin.role = 'ADMIN';
      changed = true;
    }
    if (!admin.activated) {
      admin.activated = true;
      changed = true;
    }
    if (changed) {
      await admin.save();
    }
    console.log(`Администратор уже существует: ${email}`);
  }

  const categories = [
    { name: 'Электроника', description: 'Смартфоны, ноутбуки и другая техника' },
    { name: 'Аксессуары', description: 'Аксессуары для электроники' },
    { name: 'Аудио', description: 'Наушники и колонки' }
  ];

  const categoryByName: Record<string, Category> = {};
  for (const categoryData of categories) {
    let category = await Category.findOne({ where: { name: categoryData.name } });
    if (!category) {
      category = await Category.create(categoryData);
    }
    categoryByName[category.name] = category;
  }

  const products = [
    {
      name: 'Ноутбук Lenovo IdeaPad 3',
      description: '15.6", Ryzen 5, 16 ГБ RAM, SSD 512 ГБ',
      price: 54990,
      stockQuantity: 10,
      category: 'Электроника'
    },
    {
      name: 'Смартфон Xiaomi Redmi Note 13',
      description: '6.67", 8 ГБ RAM, 256 ГБ, камера 108 Мп',
      price: 21990,
      stockQuantity: 25,
      category: 'Электроника'
    },
    {
      name: 'Наушники Sony WH-1000XM5',
      description: 'Беспроводные наушники с активным шумоподавлением',
      price: 28990,
      stockQuantity: 15,
      category: 'Аудио'
    },
    {
      name: 'Мышь Logitech M185',
      description: 'Беспроводная мышь',
      price: 1290,
      stockQuantity: 40,
      category: 'Аксессуары'
    }
  ];

  for (const productData of products) {
    const existing = await Product.findOne({ where: { name: productData.name } });
    if (!existing) {
      const { category, ...data } = productData;
      await Product.create({
        ...data,
        image: '/uploads/default-product.png',
        categoryId: categoryByName[category].id
      });
    }
  }

  console.log('Начальные данные готовы.');
}

seed()
  .then(async () => {
    await seq.close();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    console.error('Ошибка seed:', error);
    try {
      await seq.close();
    } catch (closeError) {
      // ignore
    }
    process.exit(1);
  });
