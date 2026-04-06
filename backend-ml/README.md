# Backend ML (FastAPI)

Заготовка под сервис рекомендаций.

## Запуск

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Что дальше добавлять

- сбор событий поведения пользователей;
- collaborative filtering;
- кэширование рекомендаций;
- эндпоинты обучения модели.
