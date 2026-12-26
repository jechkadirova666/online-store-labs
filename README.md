# Online Store — лабораторные работы (Express → Docker → TypeScript)

Учебный backend интернет-магазина на Node.js + Express, выполненный по документам из папки
«web tkach». Проект развивается последовательно: Express-лабы №1-1, №2 и №3 → Docker-лабы №1–2 →
миграция на TypeScript и чистую архитектуру.

[![Docker labs 1-2](https://github.com/jechkadirova666/online-store-labs/actions/workflows/docker-labs.yml/badge.svg)](https://github.com/jechkadirova666/online-store-labs/actions/workflows/docker-labs.yml)

**Отчёт:** [PDF](docs/report/Отчет_Online_Store.pdf) · [DOCX](docs/report/Отчет_Online_Store.docx) —
16 страниц, включая приложение с реальными Docker-логами.

> **Вариант.** В исходных документах варианты заданий не указаны (проверены текст и вложенные
> изображения docx). Поэтому выполнены общие задания; если требуется обозначить вариант — это вариант 7.

## Что где лежит

| Лабораторная | Где смотреть | Тег в Git |
|---|---|---|
| Express №1-1 — CRUD товаров в памяти | коммит `Express lab 1-1` | `lab-express-1-1` |
| Express №2 — Sequelize, БД, модели, Router, классы-контроллеры | коммит `Express lab 2` | `lab-express-2` |
| Express №3 — загрузка фото, статика, JWT, активация e-mail | коммит `Express lab 3` | `lab-express-3` |
| Docker №1 — базовые команды | [`docker-labs/lab1`](docker-labs/lab1/README.md), `run-lab1.sh` | `docker-labs` |
| Docker №2 — Dockerfile, оптимизация, `.dockerignore`, Go multi-stage | [`docker-labs/lab2`](docker-labs/lab2/README.md) | `docker-labs` |
| TypeScript-миграция + чистая архитектура (финальная версия) | ветка `main` | `typescript-migration` |

`main` содержит финальную TypeScript-версию (Express-лаба 3 в новом качестве) и каталог
`docker-labs`. Исходные JavaScript-версии Express-лаб сохранены в истории и доступны, например:

```bash
git tag
git switch --detach lab-express-3   # JS-версия с JWT и загрузкой файлов
git switch main                     # финальная TypeScript-версия
```

## Быстрый старт

Требуется Node.js LTS (проверено на Node 22.24) и npm. Для SQLite отдельный сервер БД не нужен.

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run seed              # администратор, категории и товары (можно запускать повторно)
npm run dev               # http://localhost:3000 (ts-node-dev)

# production-запуск
npm run build
npm start
```

Администратор по умолчанию: **admin@online-store.local / Admin12345** (меняется в `.env`).
Для PostgreSQL укажите `DB_DIALECT=postgres` и параметры `DB_*`, базу `online_store` создайте заранее.
Таблицы создаёт `sequelize.sync()` из моделей — SQL вручную не выполняется.

Проверка: `GET /health` → `{ "status": "ok" }`.

### Тесты

```bash
npm test
```

9 интеграционных тестов (Node test runner + Supertest) проверяют здоровье сервиса, каталог,
JWT и роли, регистрацию/активацию через письмо, сброс пароля, загрузку и раздачу файлов,
отзывы, заказы с транзакционным списанием остатков и владение заказами. Тесты используют
SQLite `:memory:` и временный каталог `tests/.tmp`, не затрагивают `data/` и `uploads/`.

## Стек финальной версии

Node.js, Express 4, Sequelize 6, SQLite (по умолчанию) / PostgreSQL, TypeScript 5.9,
`jsonwebtoken`, `bcryptjs`, `express-fileupload`, `nodemailer`, `cors`, `dotenv`.

## Структура проекта (чистая архитектура)

```text
src/
├── app.ts                    # Express-приложение (middleware, статика, маршруты)
├── index.ts                  # точка входа: подключение БД, sync, запуск сервера
├── config/
│   └── db.ts                 # Sequelize: SQLite или PostgreSQL
├── models/                   # классы моделей Sequelize (User, Category, Product, Review, Order, OrderItem)
├── dto/                      # UserDto, CategoryDto, ProductDto, ReviewDto, OrderDto, OrderItemDto
├── repositories/             # только работа с БД (запросы Sequelize, транзакция заказа)
├── services/                 # бизнес-логика: user, category, product, review, order, orderItem,
│                             #   file, mail, token
├── controllers/              # только req/res, вызовы сервисов
├── routes/                   # Router: URL → middleware → controller
├── middlewares/
│   ├── checkRoleMiddleware.ts # проверка JWT и ролей (checkRole, authMiddleware)
│   └── errorMiddleware.ts     # 404 и единый обработчик ошибок
├── types/
│   ├── env.d.ts              # типизация process.env
│   └── express.d.ts          # расширение Request полем user
├── utils/                    # HttpError, валидация, helpers запроса, константы
└── scripts/seed.ts           # начальные данные
tests/api.test.cjs
uploads/                      # default-аватар, default-картинка товара и загруженные файлы
docker-labs/                  # материалы Docker-лабораторных №1–2
```

Направление зависимостей:
`routes → controllers → services → repositories → models (Sequelize)`. Контроллер не знает про БД
и JWT, сервис не работает с `req`/`res`, репозиторий отвечает только за доступ к данным.
Модели — классы, наследующие `Model` (как требует гайд), поэтому поля типизированы
(`user.activated`, `product.stockQuantity` и т.п. не дают ошибку «Property does not exist»).
DTO формируются в сервисах и не содержат `password`, `activationLink`, `resetToken`.

### Что именно сделано по гайду TypeScript

- `tsconfig.json` из гайда: `target ES2020`, `module commonjs`, `rootDir src`, `outDir dist`,
  `strict`, `esModuleInterop`, `experimentalDecorators`, `emitDecoratorMetadata`;
- скрипты `dev` (`ts-node-dev --respawn --transpile-only src/index.ts`), `build` (`tsc`),
  `start` (`node dist/index.js`), плюс `seed`, `test`, `typecheck`;
- `src/types/env.d.ts` и `src/types/express.d.ts` (расширение `Request.user`);
- модели переведены с `seq.define()` на классы `extends Model` с интерфейсами атрибутов;
- DTO вынесены в `src/dto`, HTTP-обработчики — в классы-контроллеры;
- бизнес-логика разделена на сервисы и репозитории для **всех** сущностей, а не только User;
- проверка ролей и ошибок — отдельные middleware.

Осознанные отличия от примера в гайде: используется `bcryptjs` вместо `bcrypt` (чистый JS,
без нативной сборки; API совместим), активационная ссылка генерируется встроенным
`crypto.randomUUID()` вместо пакета `uuid`, а сущности — товары, категории, отзывы, заказы и
позиции заказов из схемы БД Express-лабы (блог-пример `Post/Comment` из гайда заменён на них).
Для восстановления пароля отдельный JWT-токен дополнительно сверяется с `users.resetToken`
и очищается после смены пароля.

## Схема базы данных

- `users`: id, email (unique), password, first_name, last_name, avatar, role, activationLink, activated, resetToken
- `categories`: id, name, description
- `products`: id, name, image, description, price, category_id → categories.id, stock_quantity
- `reviews`: id, product_id → products.id, user_id → users.id, text
- `orders`: id, user_id → users.id, date, amount, status
- `order_items`: id, order_id → orders.id, product_id → products.id, price_at_a_time, quantity

Связи настроены так: `Category 1—N Product`, `Product 1—N Review`, `User 1—N Review`,
`User 1—N Order`, `Order 1—N OrderItem`, `Product 1—N OrderItem`. При удалении заказа его позиции
удаляются каскадно; у категории/товара внешние ключи обнуляются (`SET NULL`), чтобы не терять историю.

## API

Базовый путь — `/api`. Тело JSON (файлы — `multipart/form-data`). Ошибки: `{ "message": "..." }`.
JWT передаётся заголовком `Authorization: Bearer <token>`; в payload `{ id, email, role }`.
Цены, суммы и `priceAtATime` возвращаются числами, даты — в ISO-формате.

### Аутентификация и пользователи

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| POST | `/api/users/registration` | все | Регистрация (JSON или multipart с файлом `avatar`); роль всегда `USER`, письмо с активацией |
| POST | `/api/users/login` | все | Вход `{ email, password }` → `{ token, user }`; неактивированный аккаунт → 403 |
| GET | `/api/users/activate/:link` | все | Активация по ссылке из письма |
| POST | `/api/users/forgot-password` | все | Письмо со ссылкой сброса (токен 1 час) |
| POST | `/api/users/reset-password/:token` | все | Новый пароль `{ password }` |
| GET | `/api/users/check` | USER, ADMIN | Проверка токена |
| POST | `/api/users/avatar` | USER, ADMIN | Загрузка своего аватара (multipart, поле `avatar`) |
| GET | `/api/users` | ADMIN | Список пользователей |
| GET | `/api/users/:id` | владелец, ADMIN | Профиль |
| POST | `/api/users` | ADMIN | Создать пользователя (пароль хэшируется) |
| PUT / PATCH | `/api/users/:id` | владелец, ADMIN | Частичное обновление; роль/активацию меняет только ADMIN |
| DELETE | `/api/users/:id` | ADMIN | Удалить пользователя |

### Товары, категории, отзывы, заказы, позиции

| Ресурс | Маршруты | Доступ и особенности |
|---|---|---|
| Товары | `GET /api/products` (?`categoryId`, ?`search`), `GET /api/products/:id` | публично |
| | `POST /api/products`, `PUT/PATCH /api/products/:id`, `DELETE /api/products/:id` | ADMIN; картинка — multipart-поле `image` |
| Категории | `GET /api/categories`, `GET /api/categories/:id` | публично |
| | `POST /api/categories`, `PUT/PATCH /api/categories/:id`, `DELETE /api/categories/:id` | ADMIN |
| Отзывы | `GET /api/reviews` (?`productId`, ?`userId`), `GET /api/reviews/:id` | публично |
| | `POST /api/reviews`, `PUT/PATCH /api/reviews/:id`, `DELETE /api/reviews/:id` | USER/ADMIN; автор берётся из JWT, редактировать/удалять можно только свои (ADMIN — любые) |
| Заказы | `GET /api/orders` (?`userId`, ?`status`), `GET /api/orders/:id` | нужен JWT; USER видит только свои заказы, ADMIN — все |
| | `POST /api/orders` | любой авторизованный; можно передать `items: [{ productId, quantity }]` |
| | `PUT/PATCH /api/orders/:id`, `DELETE /api/orders/:id` | ADMIN |
| Позиции заказов | `GET /api/order-items` (?`orderId`, ?`productId`), `GET /api/order-items/:id` | нужен JWT; USER видит позиции только своих заказов |
| | `POST /api/order-items`, `PUT/PATCH /api/order-items/:id`, `DELETE /api/order-items/:id` | ADMIN |

Все сущности поддерживают полный CRUD (лаба №2); в финальной версии запись защищена ролями.

### Заказ

При создании заказа с `items` сервер в одной транзакции фиксирует цену `priceAtATime` из текущего
товара, считает `amount = Σ price × quantity`, проверяет и уменьшает `stock_quantity`. При ошибке
(нет товара, недостаточно на складе) транзакция откатывается целиком. `status` нового заказа —
`NEW`; для обычного пользователя поля `userId`, `amount`, `status` из тела игнорируются. ADMIN может
задать их сам, а также создать заказ без позиций. Пример:

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer $USER_TOKEN" -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"quantity":2}]}'
```

### Файлы

- сохраняются в `uploads/` (или `UPLOAD_DIR`), в БД пишется URL `/uploads/product-….png` или `/uploads/avatar-….png`;
- статика раздаётся по `/uploads/...`;
- поля формы: `avatar` (аватар), `image` (товар);
- допустимые MIME-типы: JPEG, PNG, WEBP, GIF; размер ограничен `MAX_UPLOAD_SIZE` (по умолчанию 5 МБ);
- при замене/удалении старого файла он удаляется; файлы `default-*` не удаляются.

### Почта

Если задан `SMTP_HOST`, письма отправляются через SMTP (`SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
`SMTP_PASSWORD`, `MAIL_FROM`). Без SMTP включается демо-режим: письмо пишется в `logs/mail.log`
(или в `MAIL_LOG_DIR`) и печатается в консоль — оттуда берётся ссылка активации/восстановления.
Ссылки строятся от `API_URL` (если не задан — от адреса запроса); для сброса пароля можно задать
`CLIENT_URL` (тогда ссылка ведёт на `${CLIENT_URL}/reset-password/<token>`).

## Переменные окружения

Полный список с комментариями — в [`.env.example`](.env.example). Основные:

| Переменная | Назначение |
|---|---|
| `PORT` | Порт сервера (по умолчанию 3000) |
| `DB_DIALECT`, `DB_STORAGE` | `sqlite` и путь к файлу (по умолчанию `./data/online-store.sqlite`; `:memory:` для тестов) |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | Подключение PostgreSQL при `DB_DIALECT=postgres` |
| `PRIVATEKEY`, `JWT_EXPIRES_IN` | Секрет и срок access-токена (по умолчанию 10h) |
| `RESET_PASSWORD_KEY`, `RESET_TOKEN_EXPIRES_IN` | Секрет и срок токена сброса пароля (по умолчанию 1h) |
| `BCRYPT_ROUNDS` | Число раундов хэширования bcrypt |
| `API_URL`, `CLIENT_URL` | Базовый URL для ссылок в письмах |
| `SMTP_*`, `MAIL_FROM`, `MAIL_LOG_DIR` | Отправка писем и демо-журнал |
| `UPLOAD_DIR`, `MAX_UPLOAD_SIZE` | Каталог загрузок и лимит размера файла |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Учётная запись для `npm run seed` |

В продакшене обязательно замените `PRIVATEKEY`, `RESET_PASSWORD_KEY` и пароль администратора.

## Примеры запросов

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

# вход администратора (токен нужен для записи)
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@online-store.local","password":"Admin12345"}'

# создание товара с картинкой
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "name=Ноутбук Lenovo" -F "description=15.6 дюймов" -F "price=54990" \
  -F "stockQuantity=10" -F "categoryId=1" -F "image=@photo.png"

# загрузка аватара
curl -X POST http://localhost:3000/api/users/avatar \
  -H "Authorization: Bearer $USER_TOKEN" -F "avatar=@avatar.png"
```

## Docker-лабораторные №1–2

Материалы вынесены в [`docker-labs`](docker-labs/README.md) и не требуются для запуска основного приложения:

- [`lab1`](docker-labs/lab1/README.md) — установка/проверка Docker, образы, контейнеры, порты,
  очистка; скрипт [`run-lab1.sh`](docker-labs/lab1/run-lab1.sh) повторяет задания и безопасно
  очищает только свои контейнеры/образы;
- [`lab2`](docker-labs/lab2/README.md) — Flask-приложение (`app/app.py`, `app/requirements.txt`),
  простой `Dockerfile`, оптимизированный `Dockerfile.optimized`, `.dockerignore` и multi-stage
  `Dockerfile` для Go-приложения (`go-app/`).

```bash
cd docker-labs/lab2
docker build -t myflask:v1 .
docker build -f Dockerfile.optimized -t myflask:optimized .
docker run -d --name flask-app -p 5000:5000 myflask:v1
curl http://localhost:5000/health
```

Docker-лабораторные также автоматически выполняются в GitHub Actions:
[`.github/workflows/docker-labs.yml`](.github/workflows/docker-labs.yml). На `ubuntu-latest`
workflow запускает безопасный скрипт lab1, собирает `myflask:v1`, `myflask:optimized` и
`mygo:multistage`, поднимает каждый контейнер, проверяет `/` и `/health`, печатает размеры
образов и удаляет контейнеры.

Последний успешный прогон: [run #52023011872](https://github.com/jechkadirova666/online-store-labs/actions/runs/52023011872)
(27.12.2026, 1 мин 35 с, Docker Engine 29.4.2, Ubuntu 26.04.1 LTS).

| Образ | Размер (`docker images`) | Проверка |
|---|---|---|
| `myflask:v1` | 1.63 GB | `/` и `/health` → 200 |
| `myflask:optimized` | 211 MB | `/` и `/health` → 200, `uid=1000(appuser)` |
| `mygo:multistage` | 35.2 MB | `/health` → 200, `/` → JSON, `uid=1000(appuser)` |

## Примечания

- Для локального запуска Docker на Windows включите WSL2 (или Hyper-V) и установите Docker Desktop —
  после чего доступны и ручные команды из README, и тот же workflow локально (`act`).
- Если `npm install` падает на сборке `sqlite3` из-за слишком новой версии Node, используйте LTS
  Node 20/22 (рекомендуется) или установите build tools.
- Отчёт о выполнении лежит в [`docs/report`](docs/report) в форматах PDF и DOCX.
