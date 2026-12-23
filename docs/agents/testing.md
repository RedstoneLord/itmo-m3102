# Проверки, CI и окружение

## Команды из `app/`

| Команда | Что делает |
|---|---|
| `npm run dev` | собирает `/classic/` и запускает Vite. `.env` читается при старте |
| `npm test` · `test:watch` | Vitest, тесты лежат рядом с кодом |
| `npm run test:e2e` | собирает сайт целиком и гоняет Playwright по `app/site` |
| `npm run test:classic` · `test:itmo` | дополнения классики · выгрузка My ITMO (`node --test`) |
| `npm run typecheck` · `build` · `preview` | типы · типы и сборка в `dist/` · раздать `dist/` |
| `npm run size` | бюджет размера, после `build` |
| `npm run ics` | `dist/m3102.ics` из данных группы, после `build` |
| `npm run site` | готовый сайт `app/site`; `-- --fresh` — со свежими `data/` и `Дедлайны/` |
| `npm run classic` | классика для dev в `public/classic`; `-- --pull` скачивает её файлы с `master` в корень репозитория |
| `npm run cards:todo` · `cards:pdf` · `cards:check` | карточки к конспектам, см. [materials.md](materials.md) |
| `npm run lighthouse` | Lighthouse по `dist/`; на Windows — `CHROME_PATH=путь к msedge.exe` |
| `npm run format` · `format:check` | Prettier по `src/`: одинарные кавычки, строка до 150 |

Запускай из `app/`: из корня Prettier не увидит `.prettierignore` и переформатирует то, что трогать нельзя (код группы, тесты, карточки, набор Ice).
Markdown, `scripts/` и `e2e/` он не проверяет.

В корне: `npm test` — тесты классического сайта, `python3 -m http.server` — его запуск.

## Бюджет размера

`scripts/check-size.mjs`, gzip. Порог поднимаем осознанно и пишем почему.

| Что | Порог | Сейчас |
|---|---|---|
| JS первой загрузки | 215 КБ | ~195 |
| CSS первой загрузки | 40 КБ (из них ~16 — набор Ice) | ~37 |
| Одна страница сверх этого | 220 КБ | конспект ~218, `#/design` ~216 |

Новое в общем коде сразу выноси в ленивый кусок. Конспект и дизайн-система стоят впритык: любой импорт туда проверяй `npm run size`.

## Тесты в браузере

- Идут по готовому сайту (`vite preview --outDir site`): приложение на `/app/`, с сервис-воркером и чанками, как на Pages.
- GitHub подменён заглушками `e2e/github.ts`, остальной интернет обрывается. Часы стоят на 1 октября 2026, 12:00 МСК.
- Ждать синхронизацию — `openSynced()`, придержать GitHub — `holdGithub()`.
- Проекты: `desktop` и `phone` (тег `@phone`).
- Локально нужен Edge; без него — `PLAYWRIGHT_CHROMIUM=1`. В CI — Chromium.
- Уже запущенный сервер на `127.0.0.1:4173` тесты переиспользуют. Чужой `vite preview` на этом порту отдаёт старую сборку — проверь.
- Не собирай `app/site`, пока по ней идут тесты.
- Упало — `npx playwright show-trace test-results/…/trace.zip`.

**Известные падения** (23.12.2026), от твоей правки не зависят:

- пять сценариев `study-diagrams.spec.ts` падают и на `master`;
- «Legacy restores the original surfaces» на телефоне (`classic-versions.spec.ts`) проходит через раз: ёжик классики не успевает сдвинуться;
- `mahjong.spec.ts`, `casino.spec.ts` и `App.test.tsx` иногда не успевают на загруженной машине, по одному проходят.

Новое падение проверяй по одному и на прежнем коммите (`git worktree add --detach`), прежде чем записывать сюда.

## CI

`.github/workflows/deploy-pages.yml` — пуш в `master` и каждый час на 17-й минуте (ради My ITMO, календаря и данных):

приватная выгрузка My ITMO → Prettier → Vitest, `test:classic`, `test:itmo` → сборка → бюджет → `site -- --fresh` → `ics` → Playwright → Lighthouse → Pages.

Любой шаг упал — публикации нет. Трассы — в артефакте `e2e-traces`, отчёт — в `lighthouse`. Lighthouse: доступность и практики ≥ 0,9 и CLS ≤ 0,12 — ошибка,
производительность ≥ 0,5 — предупреждение. Воркфлоу группы (`normalize-names`, `lectures-index`, `label-deadline-signups`) от публикации не зависят.

`npm run ics` работает через `tsx`, без Vite: `import.meta.glob` и другое, что знает только Vite, в `src/services` статически не тянем.

## Как проверять вид

- Снимки — Playwright на собранном сайте, во всех трёх стилях, обеих темах, на телефоне и на широком экране (от 2000 px: там видно пустоту).
- «До» и «после» снимай на одних данных и одном времени.
- Плавность измеряй на сборке с замедлением процессора ×4. Dev-сервер шумит, свёрнутое окно останавливает `requestAnimationFrame`.
- Кадры в секунду не показывают лаги стекла: счётчик видит главный поток, а размытие считает видеокарта. Ищи по правилам: что размывается и что под ним
  движется.
- Данные для проверки в `localStorage` — только допустимые значения типов, иначе уронишь страницу сам.

## Подводные камни

- `vite preview` без `--host` слушает только `::1`, и Node к `localhost` не подключается. Везде пиши `--host 127.0.0.1`.
- Анонимный API GitHub — 60 запросов в час на сеть. Подставляй дерево: `gh api "repos/RedstoneLord/itmo-m3102/git/trees/master?recursive=1"`.
- В файлах бывает CRLF. На Windows с `core.autocrlf=true` падают `npm run classic`, `site`, `dev` и `classicPatch.test.ts`: точки подключения ищутся с `\n`.
  Приложение там запускай `npx vite`, e2e — в копии `git -c core.autocrlf=false worktree add`.
- Там же не правь TS и CSS через `node -e` или heredoc: оболочка съедает обратные кавычки и `${…}`.
- Странная ошибка после смены ветки — перезапусти dev-сервер, Vite кеширует модули.
