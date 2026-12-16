# Postboard

Тестовое задание: блог на **Next.js 16.5 (App Router, TypeScript)** с данными из
[JSONPlaceholder](https://jsonplaceholder.typicode.com/).

**Демо:** https://postboard-gold.vercel.app

| Страница | URL | Что делает |
|---|---|---|
| Главная | `/` | 12 постов со сниппетами, кнопка **Show More** подгружает следующие 12 |
| Пост | `/post-{id}` | Полный текст поста и кнопка к комментариям (с их числом) |
| Комментарии | `/post-{id}-comments` | Список комментариев и форма; новый комментарий сразу появляется на странице |

Эндпоинты: `GET /posts`, `GET /posts/{id}`, `GET /posts/{id}/comments`, `POST /posts/{id}/comments`.

## Запуск

```bash
docker compose up --build
```

Откройте http://localhost:3000. Без compose:

```bash
docker build -t postboard .
docker run --rm -p 3000:3000 postboard
```

Боевой адрес сайта передаётся **при сборке**: canonical, Open Graph, `sitemap.xml` и `robots.txt`
пререндерятся в `next build`, переменная окружения при запуске их уже не изменит.

```bash
SITE_URL=https://blog.example.com docker compose up --build
docker build --build-arg SITE_URL=https://blog.example.com -t postboard .
```

### Vercel

Проект `postboard` в Vercel импортирован из GitHub-репозитория: каждый push в `main` собирается и
выкатывается в production автоматически, отдельной команды для деплоя нет.

Production-домен `postboard-gold.vercel.app` задан явно через переменную окружения
`SITE_URL=https://postboard-gold.vercel.app` (Production), поэтому canonical, Open Graph, sitemap и
robots указывают на него. Без `SITE_URL` адрес берётся из системной переменной
`VERCEL_PROJECT_PRODUCTION_URL` (`lib/site.ts`), но при нескольких доменах Vercel может подставить
не тот. Технический домен `postboard-q9rw.vercel.app` отвечает 308-редиректом на основной.
На Vercel rewrites выполняет
его собственный edge-роутер, и `caseSensitiveRoutes` туда не доходит: `/POST-1` отдаёт пост, но
с canonical на `/post-1`, так что дубля в индексе нет.

Локально (Node.js 24+):

```bash
npm ci
npm run dev
```

### Dev Container

В `.devcontainer/devcontainer.json` описано готовое окружение: Node.js 24, Docker CLI (через
`docker-outside-of-docker`, чтобы собирать образ из контейнера), Chromium для Playwright и
расширения VS Code (ESLint, Tailwind CSS, Playwright, Vitest). Откройте папку в VS Code и выберите
**Reopen in Container**, или используйте CLI:

```bash
npx @devcontainers/cli up --workspace-folder .
npx @devcontainers/cli exec --workspace-folder . npm run dev
```

`node_modules`, `.next` и кэш браузеров Playwright хранятся в именованных томах: так установка не
смешивается с Windows/macOS-хостом и работает быстрее, чем через bind mount.

## Нестандартный роутинг

App Router не поддерживает частичные динамические сегменты: папка `app/post-[id]` создаст маршрут
с буквальным именем `post-[id]`, а не параметр. Поэтому:

1. **Внутренние маршруты** лежат там, где их ждёт App Router: `app/posts/[id]/page.tsx` и
   `app/posts/[id]/comments/page.tsx`.
2. **Публичные адреса** отображаются на них через `rewrites` в `next.config.ts`:
   `/post-:id([1-9]\d{0,8})-comments` → `/posts/:id/comments` и `/post-:id(...)` → `/posts/:id`.
   Regex отсекает `/post-abc`, `/post-0`, `/post-01` на уровне роутера: это настоящий **404**,
   страница даже не рендерится. Так же отображаются OG-картинки: `/post-1/opengraph-image` и
   `/post-1-comments/opengraph-image`, и в `og:image` попадает только публичный адрес. Правило для комментариев стоит первым, а regex `\d` не даёт правилу
   поста «съесть» `-comments`; это закреплено юнит-тестом.
3. **У каждой страницы один URL.** Внутренние адреса `/posts/1` и `/posts/1/comments` отвечают
   **308** на `/post-1` и `/post-1-comments`. Петли нет: redirects проверяются по исходному запросу,
   до rewrites. Дополнительно абсолютный `canonical` в metadata, а `sitemap.xml` содержит только
   публичные адреса. `robots.txt` внутренние адреса не закрывает: иначе краулер не увидит 308 и
   не склеит сигналы со страницей. Маршруты чувствительны к регистру
   (`experimental.caseSensitiveRoutes`): `/POST-1` отдаёт 404, а не дубль поста (на Vercel
   иначе, см. «Vercel»).
4. **Единственный источник правды** — `lib/routes.ts`: из него собираются ссылки
   (`routes.post(id)`), шаблоны rewrites и redirects, а также парсинг `id` и `page`. Шаблоны URL
   нигде не пишутся руками.
5. Rewrites работают и при клиентской навигации: `<Link href="/post-1">` открывает страницу без
   перезагрузки, адрес в строке остаётся публичным.
6. **Настоящий 404 для несуществующего поста.** `/post-999` проходит regex, а под Cache Components
   ответ начинает стримиться (статус `200`) раньше, чем страница узнаёт, что поста нет;
   `dynamicParams = false` с Cache Components недоступен. Поэтому `proxy.ts` срабатывает только на
   `/post-*` и `/posts/*` и до рендера переписывает на 404: id, которого нет в списке постов, и любой
   внутренний адрес `/posts/...`, не попавший под 308 (`/posts/abc`, `/posts/1/opengraph-image`).
   Список id (`lib/known-posts.ts`) загружается один раз и живёт сутки; если API недоступно, proxy
   пропускает запрос, и страница сама покажет 404 с `noindex`.

**Почему не другие варианты:**
- **Только `proxy.ts`** (бывший middleware) без rewrites: маппинг URL ушёл бы из декларативного
  конфига в код. Proxy здесь делает только то, что конфигом не выразить: проверку существования.
- **Один сегмент `app/[slug]`** с разбором `post-12` и `post-12-comments` смешал бы две разные
  страницы в одном файле с общими `loading`, `error` и `generateMetadata` и перехватывал бы любые
  адреса верхнего уровня.

## Данные и кэширование

- Включены **Cache Components** (`cacheComponents` + `partialPrefetching`): функции в `lib/api.ts`
  помечены `'use cache'` с `cacheLife('days')` для постов и `cacheLife('hours')` для комментариев,
  плюс `cacheTag` для точечной инвалидации.
- `generateStaticParams` пререндерит все 100 постов и 100 страниц комментариев при сборке (206
  страниц). Если при сборке API недоступен, возвращается placeholder-параметр: пустой массив с
  Cache Components — ошибка сборки. Страницы тогда рендерятся по первому запросу и кэшируются.
- Ответы API проходят валидацию **Zod**, запросы обрываются по таймауту 8 с.
- Главная: статическая оболочка отдаётся мгновенно, лента стримится внутри `<Suspense>` со
  скелетонами. Так требуют Cache Components для доступа к `searchParams`.

## Show More

- Кнопка — настоящая ссылка `/?page=N`. Клик вызывает Server Action `loadPostsPage`, который
  дописывает следующие 12 постов, прокручивает к первому новому посту и ставит на него фокус.
  Посты добавляются обычным `setState`, а не в transition: иначе React запускает View Transition,
  и тот обрывает плавную прокрутку.
- Адрес главной остаётся чистым `/`: номер страницы в адресную строку не пишется. При переходе
  в пост и обратно ленту сохраняет `<Activity>` из Cache Components, а после перезагрузки снова
  12 постов. Сервер по-прежнему понимает `/?page=3` (36 постов): это работает без JS, для
  поисковиков и при открытии ссылки в новой вкладке (Ctrl+клик).
- После 100 постов кнопка сменяется надписью «You have reached the end».

## Комментарии

JSONPlaceholder принимает `POST`, но ничего не сохраняет и всегда возвращает `id: 501`.

- В форме два поля, email и текст: `name` (заголовок) JSONPlaceholder в POST не требует. У
  комментариев из API заголовок показывается, у ваших его нет.
- Форма работает через `useActionState`. Валидация — одна Zod-схема на клиенте и в Server Action
  `addComment`, ошибки показываются у полей (`aria-invalid`, `role="alert"`).
- Перед отправкой Server Action проверяет, что пост существует: JSONPlaceholder отвечает `201`
  даже на `POST /posts/999/comments`.
- Комментарий появляется сразу через `useOptimistic` (полупрозрачный, «Sending…»), после ответа
  API сохраняется в `localStorage` по id поста и остаётся после перезагрузки с пометкой «Only visible
  to you». Его можно удалить. Ключи генерируются через `crypto.randomUUID()`, потому что `501`
  повторяется. Хранилище подключено через `useSyncExternalStore`, вкладки синхронизируются по
  событию `storage`.
- После первой успешной отправки email запоминается в `localStorage` (`postboard:author`, один на все
  посты, синхронизируется между вкладками) и подставляется в форму. Поле комментария очищается.
  Атрибуты для браузерного автозаполнения: email с `autocomplete="email"`, без автокоррекции и
  заглавной буквы на мобильных клавиатурах, у комментария `autocomplete="off"`.
- Если API упал, оптимистичный комментарий откатывается, введённые значения остаются в форме,
  а пользователь видит тост с ошибкой.

## Сверх задания

- Хлебные крошки в шапке через параллельный маршрут `app/@breadcrumbs`: каждая страница сама
  заполняет слот в корневом layout. Явный `@breadcrumbs/page.tsx` для главной очищает слот при
  клиентской навигации, `default.tsx` закрывает остальные адреса.
- Мета у постов: автор как «User N» из `userId` (эндпоинт `/users` не входит в задание) и число
  комментариев на карточках. Дат нет: в JSONPlaceholder их нет, а выдумывать их не стали.
- Комментарий: строка автора (email как `mailto:`, имя ярче домена, аватар с цветом от email),
  затем заголовок и текст. У комментариев из API есть якоря `#comment-{id}` с подсветкой через
  `:target` и кнопкой копирования ссылки.
- Редакционный дизайн: тёплая «бумажная» палитра с одним терракотовым акцентом, продуманная тёмная тема
  (`next-themes`), только системные шрифты (засечки в заголовках и текстах, sans в интерфейсе): нет загрузки
  шрифтов и сдвигов макета. Заголовок поста переезжает из ленты на страницу через `<ViewTransition>`.
- Скелетоны в `<Suspense>`, `error.tsx` с повтором, свой 404.
- SEO (общие значения в `lib/site.ts`, `metadataBase` в корневом layout):
  - title, description, абсолютные canonical, Open Graph и Twitter card на каждой странице;
  - у страницы комментариев свои title, `<h1>` и description из числа и текста комментариев;
  - главная и `/?page=N` указывают canonical на `/`: на `?page=N` те же посты, что и на главной,
    плюс следующие, а каждый пост и так есть в `sitemap.xml`;
  - OG-картинки 1200×630 через `next/og` (`opengraph-image.tsx`) для главной, поста и
    комментариев, пререндерятся при сборке;
  - JSON-LD (`lib/structured-data.ts`): `BlogPosting` и `BreadcrumbList` на посте,
    `BreadcrumbList` на комментариях; `<` экранируется, чтобы данные не закрыли `<script>`;
  - `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `apple-icon`.
- Счётчик комментариев на кнопке поста в отдельном `<Suspense>`.

## Тесты

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

- **Vitest** (54 теста): парсинг `id` и `page`, построение URL, правила rewrites и redirects
  из `next.config.ts`, классификация адресов и кэш списка id для proxy, Zod-схемы, текстовые хелперы, заголовки безопасности, JSON-LD и robots.
- **Playwright** (44 теста): SEO-метаданные, OG-картинки по публичным адресам, JSON-LD, регистр в URL, CSP без нарушений, `/post-{id}` и `/post-{id}-comments`, 308 с внутренних адресов, 404
  для неверных адресов, несуществующих постов и внутренних путей, клиентская навигация, Show More и `?page=N`, отправка, сохранение и удаление
  комментария, запоминание email и атрибуты autocomplete. `npm run test:e2e` сам собирает и запускает приложение. Прогнать тесты на уже
  запущенном контейнере: `E2E_BASE_URL=http://localhost:3000 npx playwright test`.

## Docker

Multi-stage сборка на `node:24-alpine` с `output: 'standalone'`: в образе только `server.js`,
трассированные зависимости и статика (≈320 МБ). Процесс работает от пользователя `node`, есть
`HEALTHCHECK`, кэш npm монтируется через BuildKit.

## Ограничения

- Без JavaScript лента на главной не отображается: под Cache Components чтение `searchParams`
  обязано быть внутри `<Suspense>`, а стриминговый контент подставляется скриптом. Сама кнопка
  при этом остаётся ссылкой `/?page=N`.
- Если JSONPlaceholder недоступен, proxy не может проверить id и пропускает запрос: тогда страница
  несуществующего поста придёт со статусом `200` и `<meta name="robots" content="noindex">`
  (стриминг уже начался, это документированное поведение Next.js).
- `SITE_URL` фиксируется при сборке (по умолчанию `http://localhost:3000`), см. «Запуск».

## Безопасность

- **Заголовки** (`lib/security-headers.ts`, подключены через `headers()` в `next.config.ts`):
  CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP.
  В CSP скриптам разрешён `'unsafe-inline'`: строгий CSP с nonce требует динамического рендеринга
  каждой страницы и несовместим с Partial Prerendering. Inline-скрипты нужны Next.js (RSC-payload)
  и `next-themes`. Сторонних источников нет, `frame-ancestors 'none'`, `form-action 'self'`.
  HSTS выставляет TLS-терминатор перед приложением: по HTTP браузер его игнорирует.
- **Ввод.** Все внешние данные проходят Zod: поля формы (на клиенте и в Server Action), ответы API
  и записи из `localStorage`. Id поста в `addComment` проверяется тем же правилом, что и в URL
  (`parsePostId`), поэтому в запрос к API попадает только число до 9 цифр. HTML вставляется
  вручную только в JSON-LD, и там `<` заменяется на `\u003c` (проверено юнит-тестом); остальной
  текст экранирует React.
- **Rate limit.** Server Actions `addComment` и `loadPostsPage` публичны, как и у любого блога без
  авторизации. Ограничение частоты запросов ставится на reverse proxy или WAF перед приложением
  (например, `limit_req` в nginx): в одном процессе без общего хранилища оно не масштабируется.
- **Комментарии в `localStorage`** хранятся вместе с email открытым текстом. Они видны любому,
  кто работает в этом браузере, и удаляются кнопкой у комментария.
- **Docker.** Базовый образ закреплён по digest. Процесс работает от `node`; код (`server.js`,
  `node_modules`) принадлежит root и только читается, запись разрешена в `.next`, где Next.js
  хранит кэш перегенерированных страниц. В `docker-compose.yml` сброшены все capabilities и
  включён `no-new-privileges`.

## Структура

```
app/
  page.tsx                     главная, лента в <Suspense>
  actions.ts                   Server Actions: loadPostsPage, addComment
  posts/[id]/page.tsx          пост          ← /post-{id}
  posts/[id]/comments/page.tsx комментарии   ← /post-{id}-comments
  sitemap.ts, robots.ts, manifest.ts, not-found.tsx, error.tsx
  opengraph-image.tsx, apple-icon.tsx   картинки для превью и иконка (есть и у поста, и у комментариев)
  @breadcrumbs/                 параллельный слот хлебных крошек в шапке
components/                    PostFeed, PostCard, CommentsSection, ui/ (shadcn/ui на Base UI)
lib/
  routes.ts                    URL: построение, шаблоны rewrites/redirects, парсинг
  site.ts                      имя, описание и абсолютный адрес сайта (SITE_URL)
  structured-data.ts           JSON-LD: BlogPosting, BreadcrumbList
  og-card.tsx                  шаблон OG-картинок
  security-headers.ts          CSP и остальные заголовки безопасности
  api.ts                       данные JSONPlaceholder с 'use cache'
  jsonplaceholder.ts           HTTP-клиент JSONPlaceholder (общий для api.ts и proxy)
  known-posts.ts               список существующих id для proxy
  schemas.ts                   Zod-схемы
  local-comments.ts            localStorage-хранилище комментариев
next.config.ts                 rewrites, redirects, standalone
proxy.ts                       404 для несуществующих постов и внутренних адресов
tests/unit, tests/e2e          Vitest и Playwright
```
