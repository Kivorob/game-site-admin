# Game Site Admin

Отдельное приложение админ-панели. Общается с **game-site-backend** по API.

## Запуск

```bash
pnpm install
pnpm dev
```

Откроется http://localhost:5174. В разработке запросы к `/api` можно проксировать на backend через `vite.config.ts` (уже настроено на порт 3000).

## Переменные окружения

- `VITE_API_URL` — базовый URL API (по умолчанию при proxy — относительный `/api`).
- `VITE_ADMIN_KEY` — ключ для заголовка `X-Admin-Key` (должен совпадать с `ADMIN_API_KEY` на backend).

См. также `docs/ADMIN_AND_IMAGES.md` — архитектура галерей и описание API.
