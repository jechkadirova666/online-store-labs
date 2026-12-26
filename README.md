# Online Store — лабораторные работы (Express → Docker → TypeScript)

Учебный backend интернет-магазина. В репозитории последовательно представлены:

1. **Express. Лабораторная работа №1-1** — сервер на Node.js + Express, CRUD товаров в памяти.
2. **Express. Лабораторная работа №2** — PostgreSQL/Sequelize: модели и CRUD всех сущностей.
3. **Express. Лабораторная работа №3** — загрузка изображений, статика, JWT-авторизация и активация e-mail.
4. **Docker. Лабораторные работы №1–2** — базовые команды Docker, Dockerfile, оптимизация и multi-stage.
5. **TypeScript-миграция** — чистая архитектура (controller → service → repository), DTO и типизированные модели.

Вариант: в исходных документах варианты не указаны, поэтому выполнены общие задания (вариант 7).

## Текущий этап: Express лабораторная 1-1

### Запуск

```bash
npm install
npm start        # http://localhost:3000
```

### API

| Метод | Маршрут | Описание |
|---|---|---|
| GET | `/api/products` | Список товаров (фильтры `?search=...`, `?manufacturer=...`) |
| GET | `/api/products/:id` | Товар по id |
| POST | `/api/products` | Создать товар |
| PUT / PATCH | `/api/products/:id` | Обновить товар |
| DELETE | `/api/products/:id` | Удалить товар (204) |
| GET | `/health` | Проверка доступности |

Товар: `id`, `name`, `description`, `manufacturer`, `price`.

Пример:

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Мышь Logitech M185","description":"Беспроводная мышь","manufacturer":"Logitech","price":1290}'
```
