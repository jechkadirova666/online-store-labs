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

## Express лабораторная 2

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
