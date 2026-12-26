// Integration tests for the final TypeScript build.
// Run: npm test  (builds with tsc, then runs `node --test tests/api.test.cjs`)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const tmpRoot = path.join(__dirname, '.tmp');
const uploadsDir = path.join(tmpRoot, 'uploads');
const mailLogDir = path.join(tmpRoot, 'mail');

// IMPORTANT: environment must be prepared before requiring the built app,
// because config/db and the file/mail services read it on module load.
fs.rmSync(tmpRoot, { recursive: true, force: true });
fs.mkdirSync(uploadsDir, { recursive: true });
fs.copyFileSync(
  path.join(repoRoot, 'uploads', 'default-avatar.png'),
  path.join(uploadsDir, 'default-avatar.png')
);
fs.copyFileSync(
  path.join(repoRoot, 'uploads', 'default-product.png'),
  path.join(uploadsDir, 'default-product.png')
);

process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';
process.env.BCRYPT_ROUNDS = '4';
process.env.UPLOAD_DIR = uploadsDir;
process.env.MAIL_LOG_DIR = mailLogDir;
process.env.API_URL = 'http://localhost:3000';
process.env.PRIVATEKEY = 'test-access-secret';
process.env.RESET_PASSWORD_KEY = 'test-reset-secret';
process.env.MAX_UPLOAD_SIZE = '5242880';
delete process.env.SMTP_HOST;
delete process.env.CLIENT_URL;

const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../dist/app.js').default;
const { seq } = require('../dist/config/db.js');
const { User, Category, Product } = require('../dist/models/index.js');

const mailLogFile = path.join(mailLogDir, 'mail.log');
const pngFile = path.join(repoRoot, 'uploads', 'default-product.png');
const ADMIN_EMAIL = 'admin@test.local';
const ADMIN_PASSWORD = 'Admin12345';

const state = {
  adminToken: '',
  user1Token: '',
  user2Token: '',
  user1Id: 0,
  user2Id: 0,
  categoryId: 0,
  product1Id: 0,
  product2Id: 0
};

function mails() {
  if (!fs.existsSync(mailLogFile)) return [];
  return fs
    .readFileSync(mailLogFile, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function latestMail(to, subjectPart) {
  return mails()
    .filter((mail) => mail.to === to && mail.subject.includes(subjectPart))
    .at(-1);
}

function linkPath(mail) {
  const match = mail && mail.text && mail.text.match(/https?:\/\/\S+/);
  if (!match) throw new Error('Link is not found in the mail');
  return new URL(match[0]).pathname;
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

before(async () => {
  await seq.sync({ force: true });

  await User.create({
    email: ADMIN_EMAIL,
    password: await bcrypt.hash(ADMIN_PASSWORD, 4),
    first_name: 'Администратор',
    last_name: 'Магазина',
    avatar: '/uploads/default-avatar.png',
    role: 'ADMIN',
    activationLink: '',
    activated: true
  });

  const electronics = await Category.create({
    name: 'Электроника',
    description: 'Гаджеты и техника'
  });
  const accessories = await Category.create({
    name: 'Аксессуары',
    description: 'Дополнительные товары'
  });
  state.categoryId = electronics.id;

  const laptop = await Product.create({
    name: 'Ноутбук Lenovo',
    description: '15.6 дюймов',
    price: 1000,
    stockQuantity: 10,
    categoryId: electronics.id
  });
  const mouse = await Product.create({
    name: 'Мышь Logitech',
    description: 'Беспроводная мышь',
    price: 100,
    stockQuantity: 20,
    categoryId: accessories.id
  });
  state.product1Id = laptop.id;
  state.product2Id = mouse.id;
});

after(async () => {
  await seq.close();
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('health check and public product catalog', async () => {
  const health = await request(app).get('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  const all = await request(app).get('/api/products');
  assert.equal(all.status, 200);
  assert.equal(all.body.length, 2);
  assert.equal(all.body[0].category.name, 'Электроника');
  assert.equal(all.body[0].price, 1000);
  assert.equal(all.body[0].image, '/uploads/default-product.png');

  const filtered = await request(app).get(`/api/products?categoryId=${state.categoryId}`);
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.length, 1);
  assert.equal(filtered.body[0].name, 'Ноутбук Lenovo');

  const searched = await request(app).get('/api/products?search=' + encodeURIComponent('мышь'));
  assert.equal(searched.status, 200);
  assert.equal(searched.body.length, 1);

  const missing = await request(app).get('/api/products/999999');
  assert.equal(missing.status, 404);
});

test('protected routes require a JWT', async () => {
  const createProduct = await request(app)
    .post('/api/products')
    .send({ name: 'X', description: 'Y', price: 1 });
  assert.equal(createProduct.status, 401);

  const createCategory = await request(app)
    .post('/api/categories')
    .send({ name: 'X', description: 'Y' });
  assert.equal(createCategory.status, 401);

  const orders = await request(app).get('/api/orders');
  assert.equal(orders.status, 401);

  const badToken = await request(app).get('/api/users/check').set(auth('not-a-jwt'));
  assert.equal(badToken.status, 401);
});

test('admin login, registration and e-mail activation', async () => {
  const adminLogin = await request(app)
    .post('/api/users/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'ADMIN');
  assert.equal(adminLogin.body.user.password, undefined);
  assert.equal(adminLogin.body.user.activationLink, undefined);
  state.adminToken = adminLogin.body.token;

  const shortPassword = await request(app)
    .post('/api/users/registration')
    .send({ email: 'user1@test.local', password: '123', first_name: 'Иван', last_name: 'Петров' });
  assert.equal(shortPassword.status, 400);

  const registration = await request(app)
    .post('/api/users/registration')
    .send({ email: 'user1@test.local', password: 'User12345', first_name: 'Иван', last_name: 'Петров' });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.activated, false);
  assert.equal(registration.body.user.role, 'USER');
  assert.equal(registration.body.user.password, undefined);
  assert.ok(registration.body.token);
  state.user1Id = registration.body.user.id;
  state.user1Token = registration.body.token;

  const duplicate = await request(app)
    .post('/api/users/registration')
    .send({ email: 'user1@test.local', password: 'User12345', first_name: 'Иван', last_name: 'Петров' });
  assert.equal(duplicate.status, 409);

  const loginBeforeActivation = await request(app)
    .post('/api/users/login')
    .send({ email: 'user1@test.local', password: 'User12345' });
  assert.equal(loginBeforeActivation.status, 403);

  const activationMail = latestMail('user1@test.local', 'Активация');
  assert.ok(activationMail);
  const activation = await request(app).get(linkPath(activationMail));
  assert.equal(activation.status, 200);
  assert.equal(activation.body.activated, true);

  const login = await request(app)
    .post('/api/users/login')
    .send({ email: 'user1@test.local', password: 'User12345' });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  state.user1Token = login.body.token;

  // Second user
  await request(app)
    .post('/api/users/registration')
    .send({ email: 'user2@test.local', password: 'User12345', first_name: 'Пётр', last_name: 'Иванов' })
    .expect(201);
  const secondMail = latestMail('user2@test.local', 'Активация');
  await request(app).get(linkPath(secondMail)).expect(200);
  const secondLogin = await request(app)
    .post('/api/users/login')
    .send({ email: 'user2@test.local', password: 'User12345' });
  assert.equal(secondLogin.status, 200);
  state.user2Token = secondLogin.body.token;
  state.user2Id = secondLogin.body.user.id;
});

test('profile access rules, role escalation protection and password reset', async () => {
  const check = await request(app).get('/api/users/check').set(auth(state.user1Token));
  assert.equal(check.status, 200);
  assert.equal(check.body.user.email, 'user1@test.local');

  const listAsUser = await request(app).get('/api/users').set(auth(state.user1Token));
  assert.equal(listAsUser.status, 403);

  const listAsAdmin = await request(app).get('/api/users').set(auth(state.adminToken));
  assert.equal(listAsAdmin.status, 200);
  assert.equal(listAsAdmin.body.length, 3);
  assert.ok(listAsAdmin.body.every((user) => user.password === undefined));

  const otherProfile = await request(app)
    .get(`/api/users/${state.user2Id}`)
    .set(auth(state.user1Token));
  assert.equal(otherProfile.status, 403);

  const ownProfile = await request(app)
    .get(`/api/users/${state.user1Id}`)
    .set(auth(state.user1Token));
  assert.equal(ownProfile.status, 200);

  const updateOwn = await request(app)
    .patch(`/api/users/${state.user1Id}`)
    .set(auth(state.user1Token))
    .send({ first_name: 'Иван-Пётр' });
  assert.equal(updateOwn.status, 200);
  assert.equal(updateOwn.body.first_name, 'Иван-Пётр');

  const escalate = await request(app)
    .patch(`/api/users/${state.user1Id}`)
    .set(auth(state.user1Token))
    .send({ role: 'ADMIN' });
  assert.equal(escalate.status, 403);

  const editOther = await request(app)
    .patch(`/api/users/${state.user1Id}`)
    .set(auth(state.user2Token))
    .send({ first_name: 'Взлом' });
  assert.equal(editOther.status, 403);

  // Forgot / reset password
  const unknown = await request(app)
    .post('/api/users/forgot-password')
    .send({ email: 'nobody@test.local' });
  assert.equal(unknown.status, 404);

  await request(app)
    .post('/api/users/forgot-password')
    .send({ email: 'user1@test.local' })
    .expect(200);
  const resetMail = latestMail('user1@test.local', 'Восстановление пароля');
  assert.ok(resetMail);
  const resetPath = linkPath(resetMail);
  assert.match(resetPath, /^\/api\/users\/reset-password\//);

  await request(app)
    .post(resetPath)
    .send({ password: 'NewUser12345' })
    .expect(200);

  await request(app)
    .post('/api/users/login')
    .send({ email: 'user1@test.local', password: 'User12345' })
    .expect(401);

  const newLogin = await request(app)
    .post('/api/users/login')
    .send({ email: 'user1@test.local', password: 'NewUser12345' });
  assert.equal(newLogin.status, 200);
  state.user1Token = newLogin.body.token;

  await request(app).post(resetPath).send({ password: 'Another12345' }).expect(400);
  await request(app).post('/api/users/reset-password/not-a-token').send({ password: 'Another12345' }).expect(400);
});

test('avatar upload, static files and upload validation', async () => {
  const uploaded = await request(app)
    .post('/api/users/avatar')
    .set(auth(state.user1Token))
    .attach('avatar', pngFile, { filename: 'avatar.png', contentType: 'image/png' });
  assert.equal(uploaded.status, 200);
  assert.match(uploaded.body.avatar, /^\/uploads\/avatar-/);

  const served = await request(app).get(uploaded.body.avatar);
  assert.equal(served.status, 200);
  assert.match(served.headers['content-type'], /image\/png/);

  const defaultAvatar = await request(app).get('/uploads/default-avatar.png');
  assert.equal(defaultAvatar.status, 200);

  const noFile = await request(app).post('/api/users/avatar').set(auth(state.user1Token));
  assert.equal(noFile.status, 400);

  const nonImage = await request(app)
    .post('/api/users/avatar')
    .set(auth(state.user1Token))
    .attach('avatar', Buffer.from('not an image'), { filename: 'note.txt', contentType: 'text/plain' });
  assert.equal(nonImage.status, 400);
});

test('admin creates and updates products with images and cleanup', async () => {
  const newCategory = await request(app)
    .post('/api/categories')
    .set(auth(state.adminToken))
    .send({ name: 'Игрушки', description: 'Тестовые товары' });
  assert.equal(newCategory.status, 201);
  const newCategoryId = newCategory.body.id;

  await request(app)
    .post('/api/categories')
    .set(auth(state.user1Token))
    .send({ name: 'X', description: 'Y' })
    .expect(403);

  const created = await request(app)
    .post('/api/products')
    .set(auth(state.adminToken))
    .field('name', 'Тестовый товар')
    .field('description', 'С картинкой')
    .field('price', '1500')
    .field('stockQuantity', '10')
    .field('categoryId', String(newCategoryId))
    .attach('image', pngFile, { filename: 'product.png', contentType: 'image/png' });
  assert.equal(created.status, 201);
  assert.match(created.body.image, /^\/uploads\/product-/);
  assert.equal(created.body.category.id, newCategoryId);
  assert.equal(created.body.price, 1500);
  const productId = created.body.id;
  const firstImage = created.body.image;

  const imageResponse = await request(app).get(firstImage);
  assert.equal(imageResponse.status, 200);
  assert.match(imageResponse.headers['content-type'], /image\/png/);

  const createdJson = await request(app)
    .post('/api/products')
    .set(auth(state.adminToken))
    .send({ name: 'JSON товар', description: 'Без картинки', price: 200, stockQuantity: 5 });
  assert.equal(createdJson.status, 201);
  assert.equal(createdJson.body.image, '/uploads/default-product.png');

  await request(app)
    .post('/api/products')
    .set(auth(state.user1Token))
    .send({ name: 'Hack', description: 'x', price: 1 })
    .expect(403);
  await request(app)
    .patch(`/api/products/${productId}`)
    .set(auth(state.user1Token))
    .send({ price: 1 })
    .expect(403);

  const updated = await request(app)
    .patch(`/api/products/${productId}`)
    .set(auth(state.adminToken))
    .field('price', '1700')
    .field('stockQuantity', '10')
    .attach('image', pngFile, { filename: 'product2.png', contentType: 'image/png' });
  assert.equal(updated.status, 200);
  assert.match(updated.body.image, /^\/uploads\/product-/);
  assert.notEqual(updated.body.image, firstImage);
  assert.equal(updated.body.price, 1700);
  assert.equal(updated.body.stockQuantity, 10);

  assert.equal((await request(app).get(firstImage)).status, 404);
  assert.equal((await request(app).get(updated.body.image)).status, 200);

  state.product1Id = productId;
  state.product2Id = createdJson.body.id;
  state.userUploadedAvatar = undefined;
});

test('reviews: JWT author, ownership checks and admin moderation', async () => {
  const created = await request(app)
    .post('/api/reviews')
    .set(auth(state.user1Token))
    .send({ productId: state.product1Id, userId: state.user2Id, text: 'Первый отзыв' });
  assert.equal(created.status, 201);
  assert.equal(created.body.userId, state.user1Id);
  assert.equal(created.body.user.id, state.user1Id);
  assert.equal(created.body.user.password, undefined);
  const review1 = created.body;

  const second = await request(app)
    .post('/api/reviews')
    .set(auth(state.user2Token))
    .send({ productId: state.product1Id, text: 'Второй отзыв' });
  assert.equal(second.status, 201);
  const review2 = second.body;

  await request(app)
    .post('/api/reviews')
    .send({ productId: state.product1Id, userId: state.user1Id, text: 'Без токена' })
    .expect(401);

  await request(app)
    .patch(`/api/reviews/${review1.id}`)
    .set(auth(state.user2Token))
    .send({ text: 'Чужой отзыв' })
    .expect(403);

  const edited = await request(app)
    .patch(`/api/reviews/${review1.id}`)
    .set(auth(state.user1Token))
    .send({ text: 'Обновлённый отзыв' });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.text, 'Обновлённый отзыв');

  await request(app)
    .delete(`/api/reviews/${review2.id}`)
    .set(auth(state.adminToken))
    .expect(204);

  const list = await request(app).get(`/api/reviews?productId=${state.product1Id}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);
});

test('orders: server-side total, price snapshot, stock transaction and ownership', async () => {
  const beforeProduct = await request(app).get(`/api/products/${state.product1Id}`);
  assert.equal(beforeProduct.body.stockQuantity, 10);

  const created = await request(app)
    .post('/api/orders')
    .set(auth(state.user1Token))
    .send({
      userId: 1,
      amount: 1,
      status: 'PAID',
      items: [
        { productId: state.product1Id, quantity: 2 },
        { productId: state.product2Id, quantity: 1 }
      ]
    });
  assert.equal(created.status, 201);
  assert.equal(created.body.userId, state.user1Id);
  assert.equal(created.body.status, 'NEW');
  assert.equal(created.body.items.length, 2);
  assert.equal(created.body.amount, 1700 * 2 + 200);
  assert.ok(
    created.body.items.some(
      (item) => item.productId === state.product1Id && item.priceAtATime === 1700 && item.quantity === 2
    )
  );
  assert.ok(
    created.body.items.some(
      (item) => item.productId === state.product2Id && item.priceAtATime === 200 && item.quantity === 1
    )
  );
  const order = created.body;

  const afterProduct = await request(app).get(`/api/products/${state.product1Id}`);
  assert.equal(afterProduct.body.stockQuantity, 8);
  const afterSecond = await request(app).get(`/api/products/${state.product2Id}`);
  assert.equal(afterSecond.body.stockQuantity, 4);

  const insufficient = await request(app)
    .post('/api/orders')
    .set(auth(state.user1Token))
    .send({ items: [{ productId: state.product1Id, quantity: 9999 }] });
  assert.equal(insufficient.status, 400);

  const ordersBefore = (await request(app).get('/api/orders').set(auth(state.adminToken))).body.length;
  const rollback = await request(app)
    .post('/api/orders')
    .set(auth(state.user1Token))
    .send({
      items: [
        { productId: state.product1Id, quantity: 1 },
        { productId: 999999, quantity: 1 }
      ]
    });
  assert.equal(rollback.status, 400);
  assert.equal(
    (await request(app).get(`/api/products/${state.product1Id}`)).body.stockQuantity,
    8,
    'stock must be rolled back together with the failed order'
  );
  assert.equal(
    (await request(app).get('/api/orders').set(auth(state.adminToken))).body.length,
    ordersBefore,
    'no empty order should be left after rollback'
  );

  const ownOrders = await request(app).get('/api/orders').set(auth(state.user1Token));
  assert.equal(ownOrders.status, 200);
  assert.equal(ownOrders.body.length, 1);
  assert.equal(ownOrders.body[0].id, order.id);

  await request(app).get(`/api/orders/${order.id}`).set(auth(state.user2Token)).expect(403);

  const allOrders = await request(app).get('/api/orders').set(auth(state.adminToken));
  assert.equal(allOrders.status, 200);
  assert.ok(allOrders.body.some((item) => item.id === order.id));

  await request(app)
    .patch(`/api/orders/${order.id}`)
    .set(auth(state.user1Token))
    .send({ status: 'CANCELLED' })
    .expect(403);

  const updated = await request(app)
    .patch(`/api/orders/${order.id}`)
    .set(auth(state.adminToken))
    .send({ status: 'SHIPPED' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, 'SHIPPED');

  const ownItems = await request(app)
    .get(`/api/order-items?orderId=${order.id}`)
    .set(auth(state.user1Token));
  assert.equal(ownItems.status, 200);
  assert.equal(ownItems.body.length, 2);

  const foreignItems = await request(app)
    .get(`/api/order-items?orderId=${order.id}`)
    .set(auth(state.user2Token));
  assert.equal(foreignItems.status, 200);
  assert.equal(foreignItems.body.length, 0);

  await request(app)
    .post('/api/order-items')
    .set(auth(state.user1Token))
    .send({ orderId: order.id, productId: state.product1Id, quantity: 1 })
    .expect(403);

  const extraItem = await request(app)
    .post('/api/order-items')
    .set(auth(state.adminToken))
    .send({ orderId: order.id, productId: state.product1Id, quantity: 1 });
  assert.equal(extraItem.status, 201);

  await request(app)
    .delete(`/api/order-items/${extraItem.body.id}`)
    .set(auth(state.adminToken))
    .expect(204);
});

test('product deletion removes its uploaded image', async () => {
  const product = await request(app).get(`/api/products/${state.product1Id}`);
  assert.equal(product.status, 200);
  const image = product.body.image;
  assert.match(image, /^\/uploads\/product-/);

  await request(app)
    .delete(`/api/products/${state.product1Id}`)
    .set(auth(state.user1Token))
    .expect(403);
  await request(app)
    .delete(`/api/products/${state.product1Id}`)
    .set(auth(state.adminToken))
    .expect(204);

  assert.equal((await request(app).get(image)).status, 404);
  assert.equal((await request(app).get(`/api/products/${state.product1Id}`)).status, 404);
});
