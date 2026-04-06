# Full Stack Marketplace

Проект разложен по сервисам так, чтобы его было удобно развивать дальше.

## Структура

```text
full-stack-marketplace/
├── frontend-next/   # Next.js + Tailwind + GSAP
├── backend-core/    # NestJS + PostgreSQL
├── backend-ml/      # FastAPI microservice for recommendations
├── docker-compose.yml
├── project_analysis.md
└── .gitignore
```

## Быстрый старт

### 1. Frontend
```bash
cd frontend-next
npm install
npm run dev
```

### 2. Backend Core
```bash
cd backend-core
npm install
npm run start:dev
```

### 3. Backend ML
```bash
cd backend-ml
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Что сделано в `backend-core`
- добавлен `Swagger` на `http://localhost:3001/api/docs`
- включены `helmet` и `cookie-parser`
- добавлен `Throttler` для защиты от брутфорса
- реализовано структурированное логирование через `pino`
- добавлен глобальный `ExceptionFilter` для единообразных JSON-ошибок
- `login` / `register` теперь возвращают `httpOnly` cookie `access_token`
- JWT проверяется из `Authorization` заголовка и из cookie

## Как это проверить
1. Запустить сервер:
```bash
cd backend-core
npm install
npm run start:dev
```
2. Открыть `http://localhost:3001/api/docs`
3. В Swagger выполнить `POST /api/auth/register` и `POST /api/auth/login`
4. Убедиться, что в ответе есть `Set-Cookie: access_token=...; HttpOnly`
5. Выполнить `GET /api/auth/me` и получить данные пользователя

## Что ещё нужно сделать
- добавить документацию Swagger в DTO и контроллеры
- оформить `logout` и `refresh token`
- перенести логику `UsersModule` и `UsersService` в отдельные модули
- закончить `Products`, `Categories`, `Cart`, `Orders`, `Reviews`
- настроить загрузку файлов и роли/guards
- подключить фронтенд к новым API и httpOnly cookie

## Почему так разложено

- frontend и backend больше не конфликтуют из-за общих `package.json` и `tsconfig.json`;
- NestJS вынесен в отдельный сервис и готов к новым модулям;
- ML-часть отделена и может развиваться независимо;
- структура подходит под дальнейший перенос в монорепозиторий или Docker.
