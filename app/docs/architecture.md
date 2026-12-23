# Архитектура приложения

Карта для тех, кто впервые открыл код: что в каком порядке запускается, где лежит состояние, откуда приходят данные. Правила — в [AGENTS.md](../../AGENTS.md), решения с причинами — в [docs/agents/](../../docs/agents/).

## Запуск

1. `index.html` до React ставит на `<html>` тему, стиль и размер текста из сохранённых настроек, чтобы страница не мигнула.
2. `src/main.tsx` подключает стили по порядку: набор Ice → его мост `components/ice/site.css` → `tokens` → `global` → `horizon` → `aurora` → `glass`.
3. Там же сверяется оформление с классической версией, подхватываются её отметки, наряжается набор (`startIce`) и ленивым куском запускается живое расписание.
4. `src/app/App.tsx` рисует каркас `AppShell` и страницу по адресу. Страницы — отдельные куски (`page()`), в простое докачиваются остальные.
5. После загрузки сборка регистрирует `sw.js`.

## Слои

```mermaid
flowchart TB
  A["app/ — маршруты и меню"] --> F["features/ — разделы"]
  F --> U["components/ — общие части"]
  F --> S["services/ — GitHub, My ITMO, офлайн"]
  U --> I["ice/ — набор интерфейса"]
  F --> L["lib/ — утилиты без интерфейса"]
  S --> L
  F --> D["data/ — предметы, студенты, тесты, карточки"]
```

Состояние раздела лежит рядом с ним (`features/<раздел>/*Store.ts`), общие утилиты — в `lib/`.

## Адреса

`HashRouter`: адрес страницы идёт после `#`, у GitHub Pages нет серверных маршрутов. `base: './'` позволяет сайту работать из любой подпапки.

| Адрес | Страница |
|---|---|
| `/today` | главная; `/` открывает стартовую страницу из настроек |
| `/schedule?view=day\|week\|month` | расписание, `/calendar` ведёт на месяц |
| `/deadlines`, `?tab=homework` | дедлайны и ДЗ, `/homework` ведёт сюда |
| `/materials?tab=…&s=…&q=…` | вкладка, предмет, поиск |
| `/materials/notes/*`, `/files/*` | конспект; файл репозитория |
| `/subjects`, `/subjects/:id?tab=…`, `/subjects/:id/exam` | предметы и «Перед контрольной» |
| `/review`, `/cards` | повторение ошибок; карточки |
| `/tasks`, `/notes`, `/links`, `/students`, `/memes`, `/diagrams` | личное, группа, редактор схем |
| `/game`, `/mahjong`, `/casino`, `/slots`, `/blackjack`, `/roulette`, `/collection/*` | игры |
| `/settings?tab=…`, `/more`, `/design` | настройки, «Ещё» на телефоне, дизайн-система |

## Состояние

Каждое хранилище — zustand с `persist` в `localStorage`, ключ `m3102:<имя>` (`src/lib/storage.ts`).

| Ключи | Что |
|---|---|
| `settings`, `semester` | настройки и границы семестра |
| `lecture-notes`, `subject-info`, `subjects`, `materials`, `schedule`, `queue`, `greetings` | данные группы и их копия |
| `tasks`, `notes`, `homework`, `group`, `marks`, `reading`, `quizzes`, `cards`, `events`, `me` | личное: план, заметки, отметки, закладки, место чтения, результаты |
| `last-sync`, `offline`, `changelog-seen`, `classic-marks-seen`, `appearance-sync` | служебное |

Токен GitHub — `m3102-github-token-v1`: в `sessionStorage`, а с галочкой «Запомнить» — в `localStorage`. Формат меняется только вместе с `version` и `migrate`.

## Данные группы

`syncGithubContent()` в `src/services/githubContent.ts`:

1. Берёт дерево файлов: готовый `data/tree.json`, а если его нет или формат не тот — один запрос к API GitHub.
2. Качает с `raw.githubusercontent.com` сроки, ДЗ, ссылки, расписание и те конспекты, у которых изменился sha.
3. Разбирает и раскладывает по хранилищам. Недоступный конспект пропускается, остаётся прошлая копия. Не пришли сроки или ДЗ — вся синхронизация неудачна, данные прежние.

PDF и картинки читаются по адресу при открытии. До первой синхронизации приложение показывает снимок, сделанный при сборке. Подробности и причины — в [data.md](../../docs/agents/data.md), живое расписание — в [schedule.md](../../docs/agents/schedule.md).

### Формат `data/tree.json`

Это ответ API дерева как есть:

```bash
gh api "repos/RedstoneLord/itmo-m3102/git/trees/master?recursive=1" > data/tree.json
```

```json
{
  "truncated": false,
  "tree": [
    { "path": "Конспекты/Дискретная_математика/Лекция_1/Графы.md", "type": "blob", "sha": "<git blob sha>", "size": 1234 },
    { "path": "Конспекты", "type": "tree", "sha": "<tree sha>" }
  ]
}
```

Приложение примет файл, если `truncated` не `true`, у каждого элемента есть строки `path`, `type`, `sha`, а в дереве есть `data/homework.json` и `Дедлайны/deadlines.json`. Пересоздавать его нужно при каждом изменении содержимого: пока он старее репозитория, новых файлов в приложении не видно.

## Сборка

`npm run build` → `dist/`, `npm run ics` → `dist/m3102.ics`, `npm run site` → `site/`: классическая версия в корне, приложение в `/app/`, файлы «Для ИИ» в `/app/ai/`. В Pages уходит `site/`. Шаги CI и бюджеты — в [testing.md](../../docs/agents/testing.md), сервис-воркер — в [shell.md](../../docs/agents/shell.md).
