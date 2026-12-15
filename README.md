# Olymp Diary — дневник олимпиадника

Интерактивный дневник для подготовки к ВсОШ по информатике: задачи Codeforces,
контесты, олимпиады, командные туры и демо-туры. Стрики, тепловая карта активности,
диаграммы рейтинга, автоподтяжка задач из Codeforces API.

Дизайн — **Liquid Glass** (WebGL2-стекло, как в iOS 26), адаптив под iPhone,
PWA: ставится на экран «Домой» и работает офлайн.

## Стек

- Vite + React 19 + TypeScript + Tailwind CSS v4
- Supabase (Auth + Postgres) — регистрация по email, никнейм, пароль
- Codeforces API — автоподтяжка задач, рейтинг, история контестов
- Liquid Glass UI — компоненты скопированы в `src/components/liquid-glass/` (MIT, https://liquidglass.onemorethink.dev)
- PWA (vite-plugin-pwa): manifest, service worker, иконки

## Быстрый старт (локально)

```bash
npm install
npm run dev        # http://localhost:5173
```

Без Supabase приложение работает в **демо-режиме**: данные хранятся в localStorage,
при регистрации подставляются тестовые записи. Удобно посмотреть всё до настройки бэкенда.

## Подключение Supabase

1. Создай проект на https://supabase.com
2. В **SQL Editor** выполни `supabase/migrations/001_init.sql` (таблицы + RLS)
3. В **Authentication → Providers → Email** оставь включённым (при желании выключи
   подтверждение email для мгновенной регистрации)
4. Скопируй `.env.example` в `.env.local` и впиши свои ключи:
   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
5. Перезапусти dev-сервер. Теперь регистрация и данные — в облаке.

## Деплой на Vercel

1. Запушь репозиторий на GitHub
2. На https://vercel.com → **Add New → Project** → выбери репозиторий
3. Framework Preset: **Vite** (определится сам), Build Command: `npm run build`
4. В **Environment Variables** добавь `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`
5. Deploy. Готово — у тебя будет `https://твой-проект.vercel.app`

## Установка на iPhone (Add to Home Screen)

1. Открой сайт в **Safari** (на iPhone PWA ставится только из Safari)
2. Нажми **«Поделиться»** (квадрат со стрелкой вверх)
3. Выбери **«На экран „Домой“»** → **«Добавить»**

Приложение откроется на весь экран без адресной строки, с иконкой на рабочем столе,
и будет работать офлайн (service worker кэширует оболочку и ответы Codeforces API).

## Возможности

- **Регистрация** по email + никнейм + пароль (Supabase Auth)
- **Быстрая запись** задачи: вставь ссылку Codeforces — название, рейтинг и теги
  подтянутся автоматически; слайдер рейтинга 800–3500, вердикты OK/WA/TLE/…
- **Дневник**: задачи, контесты, олимпиады, командные туры, демо-туры; поиск и фильтры
- **Статистика**: стрик, тепловая карта 14 недель, средний рейтинг, распределение по
  рейтингам и тегам, вердикты
- **Codeforces**: привяжи handle — подтянутся рейтинг, история контестов (график),
  решённые задачи по рейтингам и тегам
- **Цель ВсОШ**: дата + цель задач на неделю, прогресс-кольцо на главной
- **Liquid Glass**: стеклянные карточки, кнопки, табы, свайп-подтверждение удаления
  и выхода (защита от случайных нажатий)

## Структура

```
src/
  components/liquid-glass/  # Liquid Glass UI (копия, не модифицировать)
  components/               # шиты, графики (SVG), форма задачи
  lib/                      # supabase, codeforces API, статистика, стор
  screens/                  # Auth, Home, Diary, Stats, Profile
supabase/migrations/        # SQL: таблицы + RLS
public/icons/               # PWA-иконки (генерируются scripts/make-icons.py)
```
