<div align="center">

# М3102

Сайт группы М3102 (ИТМО, 1 курс): расписание, дедлайны, домашние задания и конспекты в одном месте.

**[Открыть сайт](https://redstonelord.github.io/itmo-m3102/app/go/)** · [Приложение](https://redstonelord.github.io/itmo-m3102/app/) · [Классическая версия](https://redstonelord.github.io/itmo-m3102/)

<a href="https://redstonelord.github.io/itmo-m3102/app/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/home-dark.webp" />
    <img src="docs/img/home-light.webp" width="880" alt="Главная: время и аудитория ближайшей пары над Петербургом, по холму идёт ёжик" />
  </picture>
</a>

</div>

Работает без регистрации, на компьютере и телефоне, открывается без интернета. Общие данные лежат в этом репозитории, личные отметки — только в вашем браузере.

## Что умеет

- **Главная** — ближайшая пара, аудитория и что сдавать. Солнце на картинке стоит там же, где сейчас над Петербургом.
- **Расписание** — день, неделя и месяц, замены из My ITMO каждый час, [подписка](https://redstonelord.github.io/itmo-m3102/m3102.ics) для Google и Apple Календаря.
- **Дедлайны и ДЗ** — сроки группы, очередь на сдачу и ваше место в ней.
- **Материалы** — конспекты и PDF по предметам, поиск по темам, закладки, «Продолжить» с того места, где остановились.
- **Самопроверка** — тесты и карточки к лекциям, ошибки возвращаются через несколько дней.
- **Схемы** — графы, графики, деревья, матрицы и 3D прямо в тексте конспекта, с редактором.
- **Для ИИ** — все конспекты предмета одной ссылкой.
- **И ещё** — `Ctrl+K` ищет по всему сайту, а в меню ждут мемы, радио, маджонг, казино на ягоды и «Ёжик-кувырок».

<table>
  <tr>
    <td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/subject-dark.webp" /><img src="docs/img/subject-light.webp" alt="Предмет: лекции по порядку, практики и учебники справа" /></picture></td>
    <td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/schedule-dark.webp" /><img src="docs/img/schedule-light.webp" alt="Расписание на неделю сеткой по часам" /></picture></td>
  </tr>
</table>

## Две версии

| | Приложение | Классическая версия |
|---|---|---|
| Адрес | [/app/](https://redstonelord.github.io/itmo-m3102/app/) | [корень сайта](https://redstonelord.github.io/itmo-m3102/), открывается первой |
| Из чего | React, TypeScript, Vite | HTML, CSS и ES-модули без сборки |
| Где в репозитории | [`app/`](app/README.md) | корень: `index.html`, `css/`, `js/` |
| Вид | Minimalism, Aurora и Liquid Glass, светлая и тёмная тема | Legacy и Classic, светлая и тёмная тема |

Данные у них общие, тема и палитра тоже. Переключаются кнопкой в шапке: откроется та же страница, а выбор запомнится.

Для чата есть общая ссылка — [/app/go/](https://redstonelord.github.io/itmo-m3102/app/go/). Она открывает приложение, а тем, кто выбрал классическую версию, — её. Ссылку на конспект копирует кнопка с цепочкой над текстом.

У классической версии два оформления: Legacy открывается по умолчанию, Classic включается в «Настройки → Версия сайта».

<table>
  <tr>
    <th width="50%">Legacy</th>
    <th width="50%">Classic</th>
  </tr>
  <tr>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/legacy-dark.webp" /><img src="docs/img/legacy-light.webp" alt="Главная в оформлении Legacy: пары на сегодня, сроки, домашние задания и материалы" /></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/classic-dark.webp" /><img src="docs/img/classic-light.webp" alt="Главная в оформлении Classic: следующая пара, расписание на сегодня и материалы" /></picture></td>
  </tr>
</table>

## Как помочь

| Хочу | Что сделать |
|---|---|
| добавить конспект | положить `.md` или PDF в `Конспекты/<Предмет>/Лекция_N/`: на сайте он появится сам |
| нарисовать схему | собрать её в [редакторе](https://redstonelord.github.io/itmo-m3102/app/#/diagrams) или написать по [описанию](docs/DIAGRAMS.md) |
| записать ДЗ или замену в расписании | [сделать это на сайте](docs/EDITING.md), нужен токен GitHub |
| исправить сайт | прочитать [AGENTS.md](AGENTS.md): правила, команды и устройство кода |

Коммиты — по [Conventional Commits](docs/agents/git.md#conventional-commits), например `fix(reader): keep the place when the menu folds`.

## Запуск

Приложение, нужен Node.js 22.12 или новее:

```bash
cd app
npm install
npm run dev
```

Откроется на `http://localhost:5173`, классическая версия — рядом, на `/classic/`. Её можно запустить и отдельно, без сборки:

```bash
python3 -m http.server 8000
```

Пуш в `master` публикует сайт через GitHub Actions, если он собрался и открывается. Остальные проверки идут рядом и публикацию не держат.

## Как устроено

```mermaid
flowchart LR
  G[("Этот репозиторий<br/>конспекты, расписание,<br/>сроки, очередь в Issues")]
  I["My ITMO"]
  A["Приложение<br/>/app/"]
  C["Классическая версия<br/>корень сайта"]
  B[("Ваш браузер<br/>отметки, заметки,<br/>закладки")]
  G --> A
  G --> C
  I -->|раз в час| A
  I -->|раз в час| C
  A <--> B
  C <--> B
```

Своего сервера нет, поэтому нет аккаунтов, а отметки не переезжают между устройствами сами: для этого есть резервная копия в настройках. Пароли ИТМО сайт не спрашивает. План сервера — в [BACKEND_PLAN.md](docs/BACKEND_PLAN.md).

| Папка | Что в ней |
|---|---|
| `app/` | приложение |
| `index.html`, `css/`, `js/`, `img/`, `tests/` | классическая версия |
| `Конспекты/`, `Материалы/`, `Лабораторные/`, `Записи лекций/` | учебные материалы |
| `data/`, `Дедлайны/` | расписание, ДЗ, ссылки, мемы, сроки |
| `docs/` | документация |

---

Спасибо всем, кто пишет конспекты, и [RedstoneLord](https://github.com/RedstoneLord) за сайт группы.
