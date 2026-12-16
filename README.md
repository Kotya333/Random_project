# ВсОШ Дневник 🏆

Интерактивный дневник олимпиадного программирования: решённые задачи Codeforces,
туры, демки, личные и командные олимпиады — с красивой статистикой и прогрессом
к ВсОШ по информатике.

**PWA**: открывается на весь экран на iPhone (Add to Home Screen), работает офлайн,
дизайн на Liquid Glass UI (WebGL2-стекло) в духе iOS — **чёрно-малиновая** палитра.

## Возможности

- **Регистрация по почте** (Supabase Auth): почта + никнейм + пароль.
- **Дневник задач**: вставляешь ссылку `codeforces.com/problemset/problem/1921/F`
  (или короткую запись `1921F`) — название, рейтинг и теги подтягиваются сами
  через серверный прокси к CF API (без CORS-проблем). Вердикт, дата, заметка.
- **Туры и олимпиады**: тур CF, демка, олимпиада, командная, виртуальный тур
  ВсОШ на 5 часов — старт подтверждается **свайпом** (GlassSlideToConfirm),
  идёт обратный отсчёт, завершение тоже свайпом.
- **Импорт по хэндлу**: кнопка «Импорт CF» в дневнике подтягивает все принятые
  решения с Codeforces (`user.status`) и добавляет их разом — с рейтингом,
  тегами и датами, без дублей.
- **Привязка Codeforces-хэндла**: в настройках, дальше — график рейтинга,
  ранг, пик.
- **Статистика**: распределение задач по рейтингам, активность по неделям,
  топ тем, вердикты, стрик, средний/максимальный рейтинг, история рейтинга CF.
- **Фильтры дневника**: период (всё/неделя/месяц), вердикт, минимальный
  рейтинг слайдером 800–3500, поиск.
- **PWA**: manifest, Service Worker (офлайн-оболочка + кэш открытых данных),
  иконки, safe-area, нижний таб-бар как в iOS.
- **Кнопка быстрого добавления** — плавающее стеклянное стекло над таб-баром.

## Стек

- **Next.js 15** (App Router) + **React 19** + **Tailwind CSS v4** → Vercel
- **Supabase** — auth (email/password) + Postgres с RLS
- **Liquid Glass UI** — компоненты скопированы в `src/components/liquid-glass/`
  из [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT)
  ⚠️ файлы внутри **не редактировать** — настройка только через пропсы/классы
- **Codeforces API** — серверные роуты `/api/cf/*`
- **Recharts** — графики, **Hugeicons** — иконки

## Быстрый старт (локально)

```bash
npm install
cp .env.example .env.local   # и вписать значения Supabase (см. ниже)
npm run dev                  # http://localhost:3000
```

## Настройка Supabase (5 минут)

1. Создай проект на [supabase.com](https://supabase.com) (Free вполне хватит).
2. **SQL Editor** → вставь и выполни целиком файл [`supabase/schema.sql`](supabase/schema.sql)
   (таблицы `profiles`, `problems`, `events` + RLS + триггер профиля при регистрации).
3. **Project Settings → API** → скопируй `Project URL` и `anon public` ключ
   в `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

4. **Authentication → URL Configuration** (иначе письма будут вести на `localhost`):
   - **Site URL** → прод-домен с Vercel (Vercel → Settings → Domains), например
     `https://olymp-notes.vercel.app`;
   - **Redirect URLs** → добавь `https://<твой-домен>/**` и `http://localhost:3000/**`.
5. **Authentication → Email Templates → Confirm signup** — замени ссылку в письме на:

   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/
   ```

   Подтверждение пойдёт через страницу приложения `/auth/confirm` с понятными
   ошибками и кнопкой «Отправить письмо повторно» на входе.
6. **Подтверждение почты — путь «в один тап»**: если не хочешь возиться с письмом,
   выключи **Authentication → Providers → Email → Confirm email** — тогда после
   регистрации сразу открываешь дневник (приложение поддерживает оба варианта).

## Деплой на Vercel

1. Запушь репозиторий на GitHub.
2. [vercel.com/new](https://vercel.com/new) → **Import** этого репозитория
   (Framework = Next.js определится сам).
3. В **Environment Variables** добавь те же две переменные, что в `.env.local`
   (Settings → Environment Variables).
4. **Deploy**. Готово — приложение живёт на твоём домене Vercel.

> Ничего специального (`vercel.json` и т.п.) не нужно: обычный Next.js проект.

## iPhone: добавить на экран «Домой»

1. Открой сайт в **Safari** на iPhone.
2. Тап по значку **«Поделиться»** (квадрат со стрелкой) внизу.
3. **«На экран “Домой”»** → **«Добавить»**.

Приложение откроется на весь экран без адресной строки, со своей иконкой и
статус-баром. Повторные заходы без интернета показывают кэшированную оболочку
и ранее открытые страницы (Service Worker).

## Структура

```
src/
├── app/
│   ├── page.tsx            # главная: прогресс к ВсОШ, стрик, свежие решения
│   ├── login/ register/    # авторизация
│   ├── diary/              # список задач + фильтры
│   │   └── new/            # быстрая запись (автоподтягивание с CF)
│   ├── contests/           # туры, демки, олимпиады (свайп-старт 5ч тура)
│   ├── stats/              # графики и аналитика
│   ├── settings/           # хэндл CF, цель, выход
│   ├── api/cf/*            # прокси Codeforces API
│   ├── manifest.ts         # PWA-манифест
│   └── layout.tsx          # мета iOS/PWA, обои, регистрация SW
├── components/
│   ├── app-frame.tsx       # шапка + нижний таб-бар + FAB
│   ├── problem-row.tsx     # строка дневника
│   └── liquid-glass/       # ⚠️ не редактировать (копия апстрима)
├── lib/
│   ├── supabase/           # клиенты browser/server
│   ├── cf.ts               # парсер ссылок + запросы к CF API
│   ├── stats.ts            # стрик, распределения, активность
│   └── use-profile.ts      # хук профиля
├── middleware.ts           # сессия + защита маршрутов
supabase/schema.sql         # схема БД (выполнить в Supabase)
public/
├── sw.js                   # Service Worker (офлайн)
└── icons/                  # иконки PWA (генерируются scripts/make-icons.mjs)
```

## Полезное

- Иконки пересобрать: `node scripts/make-icons.mjs` (нужен dev-зависимость `sharp`).
- Линт: `npm run lint` — файлы `src/components/liquid-glass/**` исключены
  намеренно (библиотека поставляется как есть).
- Codeforces API ходит только с сервера (`/api/cf/*`), поэтому в браузере
  CORS-ограничений CF нет. `problemset.problems` кэшируется в памяти инстанса
  на 10 минут.

## Дизайн

Компоненты стекла используются по правилам библиотеки
[Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/ai):

- стекло — на элементах управления и маленьких виджетах (`GlassCard`),
  списки и панели — лёгкие, обычные ( производительность на iPhone );
- одна высота строки в ряду (40/48 px), зазоры ≥ 8 px;
- `GlassActionButton` — по одному на экран (главное действие),
  `GlassSlideToConfirm` — для важных действий (старт/финиш тура),
  `RangeSlider` — выбор рейтинга, `GlassSelect` — вердикты и типы событий.
