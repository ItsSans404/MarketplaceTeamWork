# Backend Core (NestJS)

Бэкенд проекта маркетплейса. Сейчас здесь подготовлена рабочая база под дальнейшую разработку:
- аутентификация через JWT;
- подключение к PostgreSQL через TypeORM;
- базовая сущность пользователя.

## Запуск

```bash
npm install
npm run start:dev
```

По умолчанию сервер стартует на `http://localhost:3001` и использует глобальный префикс `/api`.

## Что дальше добавлять

- модули `products`, `categories`, `cart`, `orders`, `reviews`;
- роли `buyer`, `seller`, `admin`;
- Redis для корзины и кэша;
- Swagger и DTO-валидацию.
