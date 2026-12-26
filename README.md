# Online Store — лабораторные работы (Express → Docker → TypeScript)

Учебный backend интернет-магазина. В репозитории последовательно представлены:

1. **Express. Лабораторная работа №1-1** — сервер на Node.js + Express, CRUD товаров в памяти.
2. **Express. Лабораторная работа №2** — Sequelize: база данных, модели и CRUD всех сущностей.
3. **Express. Лабораторная работа №3** — загрузка изображений, статика, JWT-авторизация и активация e-mail.
4. **Docker. Лабораторные работы №1–2** — базовые команды Docker, Dockerfile, оптимизация и multi-stage.
5. **TypeScript-миграция** — чистая архитектура (controller → service → repository), DTO и типизированные модели.

Вариант: в исходных документах варианты не указаны, поэтому выполнены общие задания (вариант 7).

## Этапы в истории Git

| Тег | Содержимое |
|---|---|
| `lab-express-1-1` | Express lab 1-1: CRUD в памяти |
| `lab-express-2` | Express lab 2: Sequelize, БД, модели, классы-контроллеры |
| `lab-express-3` | Express lab 3: файлы, JWT, активация e-mail |
| `docker-labs` | Docker labs 1–2 |
| `typescript-migration` | Финальная версия: TypeScript + чистая архитектура |

## Express лабораторная 1-1 (тег `lab-express-1-1`)

CRUD товаров в массиве: `GET /api/products` (фильтры `?search=...`, `?manufacturer=...`),
`GET /api/products/:id`, `POST /api/products`, `PUT|PATCH /api/products/:id`, `DELETE /api/products/:id`.
Поля товара этого этапа: `id`, `name`, `description`, `manufacturer`, `price`.

## Express лабораторная 2 (тег `lab-express-2`)

### Запуск

```bash
npm install
npm start        # http://localhost:3000
```

По умолчанию используется SQLite (`data/online-store.sqlite`) — отдельный сервер БД не нужен.
Таблицы создаются автоматически через `sequelize.sync()` из моделей Sequelize, вручную SQL не выполняется.

Для PostgreSQL скопируйте `.env.example` в `.env`, укажите `DB_DIALECT=postgres` и параметры `DB_NAME`,
`DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`; базу данных `online_store` нужно создать заранее.

### Модели (схема из документа)

- `users`: id, email, password, first_name, last_name, avatar, activationLink, activated, resetToken
- `categories`: id, name, description
- `products`: id, name, image, description, price, category_id → categories.id, stock_quantity
- `reviews`: id, product_id → products.id, user_id → users.id, text
- `orders`: id, user_id → users.id, date, amount, status
- `order_items`: id, order_id → orders.id, product_id → products.id, price_at_a_time, quantity

### API

Для каждой сущности реализован полный CRUD. Контроллеры — JS-классы с методами
`getAll`, `getById`, `create`, `update`, `delete`, обращающиеся к БД через модели Sequelize.

| Сущность | Базовый маршрут | Фильтры списка |
|---|---|---|
| Товары | `/api/products` | `categoryId`, `search` |
| Пользователи | `/api/users` | — |
| Категории | `/api/categories` | — |
| Отзывы | `/api/reviews` | `productId`, `userId` |
| Заказы | `/api/orders` | `userId`, `status` |
| Позиции заказов | `/api/order-items` | `orderId`, `productId` |

Шаблон маршрутов: `GET /` (список), `GET /:id`, `POST /`, `PUT|PATCH /:id` (частичное обновление), `DELETE /:id` (204).
Ошибки возвращаются в виде `{ "message": "..." }`. Поля `password`, `activationLink`, `resetToken`
не отдаются в ответах.

Пример:

```bash
curl -X POST http://localhost:3000/api/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"Электроника","description":"Гаджеты и техника"}'

curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Ноутбук Lenovo","description":"15.6 дюймов","price":54990,"categoryId":1,"stockQuantity":5}'
```

Проверка: `GET /health` → `{ "status": "ok" }`.

## Express лабораторная 3 (тег `lab-express-3`)

Лабораторная расширяет проект из лабы 2: добавлены загрузка изображений, раздача статики,
JWT-авторизация, регистрация с активацией по e-mail и восстановление пароля.

### Запуск

```bash
cp .env.example .env      # при необходимости отредактируйте секреты и SMTP
npm install
npm run seed              # администратор + категории + товары (идемпотентно)
npm start                 # http://localhost:3000
```

Администратор по умолчанию: `admin@online-store.local` / `Admin12345`
(меняется через `ADMIN_EMAIL` и `ADMIN_PASSWORD`). Пароли хранятся в виде bcrypt-хэшей.

### Почта

Если задан `SMTP_HOST`, письма отправляются через SMTP (параметры `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`). Без SMTP сервер работает в демо-режиме: письма
пишутся в `logs/mail.log` (или в каталог из `MAIL_LOG_DIR`) и дублируются в консоль — оттуда
можно взять ссылку активации/сброса пароля.

### Авторизация и пользователи

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| POST | `/api/users/registration` | все | Регистрация (JSON или multipart, файл `avatar`); отправляет письмо с ссылкой активации |
| POST | `/api/users/login` | все | Вход; возвращает `{ token, user }`. Неактивный аккаунт получает 403 |
| GET | `/api/users/activate/:link` | все | Активация аккаунта по ссылке из письма |
| POST | `/api/users/forgot-password` | все | Отправляет письмо со ссылкой восстановления (токен действует 1 час) |
| POST | `/api/users/reset-password/:token` | все | Новый пароль: `{ "password": "..." }` |
| GET | `/api/users/check` | USER, ADMIN | Проверка токена (`Authorization: Bearer <token>`) |
| POST | `/api/users/avatar` | USER, ADMIN | Загрузить свой аватар (multipart, поле `avatar`) |
| GET | `/api/users` | ADMIN | Список пользователей |
| GET | `/api/users/:id` | владелец, ADMIN | Профиль |
| POST | `/api/users` | ADMIN | Создать пользователя |
| PUT / PATCH | `/api/users/:id` | владелец, ADMIN | Изменить профиль; роль/активацию меняет только ADMIN |
| DELETE | `/api/users/:id` | ADMIN | Удалить пользователя |

JWT: `Authorization: Bearer <token>`, payload `{ id, email, role }`, срок `JWT_EXPIRES_IN` (10h).
Для восстановления пароля используется отдельный секрет `RESET_PASSWORD_KEY` и срок `RESET_TOKEN_EXPIRES_IN` (1h).

### Файлы

- изображения сохраняются в `uploads/` (или `UPLOAD_DIR`), в БД пишутся URL вида `/uploads/product-…png`;
- статика раздаётся по `/uploads/...`;
- аватар: поле формы `avatar`; картинка товара: поле `image`;
- допустимые типы: JPEG, PNG, WEBP, GIF; размер ограничен `MAX_UPLOAD_SIZE` (по умолчанию 5 МБ);
- старые загруженные файлы удаляются при замене и удалении сущности (default-картинки не удаляются).

### Права доступа

- **гость**: чтение товаров, категорий, отзывов; регистрация/активация/вход/восстановление пароля;
- **USER**: всё, что может гость, плюс свой профиль и аватар, отзывы (создание/редактирование/удаление только своих),
  свои заказы и их позиции;
- **ADMIN**: полный CRUD товаров, категорий, заказов, позиций заказов, пользователей; может редактировать/удалять любые отзывы.

Примеры:

```bash
# регистрация
curl -X POST http://localhost:3000/api/users/registration \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"User12345","first_name":"Иван","last_name":"Петров"}'
# ссылка активации — в консоли сервера или logs/mail.log

# вход
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"User12345"}'

# создание товара с картинкой (нужен токен ADMIN)
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer $TOKEN" \
  -F "name=Ноутбук Lenovo" -F "description=15.6 дюймов" -F "price=54990" \
  -F "stockQuantity=10" -F "categoryId=1" -F "image=@photo.png"

# заказ с позициями: цена, сумма и остатки считаются на сервере в транзакции
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer $USER_TOKEN" -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"quantity":2}]}'
```

Заказ создаётся с `status: "NEW"`; пользователь видит только свои заказы, позиции и может
создавать заказы со списком `items`. Менять статус/удалять заказы и напрямую управлять
позициями заказов (`/api/order-items`) может только ADMIN.

## Docker лабораторные работы №1–2 (тег `docker-labs`)

Материалы находятся в каталоге [`docker-labs`](docker-labs/README.md):

- [`docker-labs/lab1`](docker-labs/lab1/README.md) — базовые команды Docker (образы, контейнеры,
  порты, очистка) и безопасный скрипт `run-lab1.sh`;
- [`docker-labs/lab2`](docker-labs/lab2/README.md) — Flask-приложение, `Dockerfile`,
  `Dockerfile.optimized`, `.dockerignore` и multi-stage сборка Go-приложения.

Пример сборки Flask-образа:

```bash
cd docker-labs/lab2
docker build -t myflask:v1 .
docker build -f Dockerfile.optimized -t myflask:optimized .
docker run -d --name flask-app -p 5000:5000 myflask:v1
curl http://localhost:5000/health
```
