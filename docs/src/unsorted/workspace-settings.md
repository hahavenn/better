# Workspace Settings — дизайн настроек workspace

> Рабочий документ. Не является частью документацией проекта (VitePress).
> Описывает вынос настроек, зависящих от типа workspace, из таблицы `workspaces`.
>
> ✅ **Реализовано — вариант C** («таблица настроек на каждый тип workspace»): каждый тип владеет своей таблицей настроек и приносит её сам (миграцией), как это будет происходить и с плагинными типами в будущем. Раздел «Реализованное состояние» описывает текущий код; миграция проведена (см. «Заметки о миграции»).
>
> ✅ **Настройки опциональны per-type**: тип workspace может не иметь настроек вовсе — он просто не регистрирует свои настройки в map-объектах, и все операции с настройками для него пропускаются. Отсутствие записи в map — валидное состояние, а не ошибка.

## Состояние до миграции (история)

Настройки хранятся прямо в таблице `workspaces`. Сейчас настройка одна — `progressBar`, и она имеет смысл только для workspace типа `notes`.

```mermaid
erDiagram
    users ||--o{ workspaces : "userId"
    workspaces ||--o{ notes : "workspaceId"
    notes ||--o{ notesValues : "noteId"

    users {
        text id PK
    }
    workspaces {
        text id PK
        text type "enum: notes"
        text name "nullable"
        text description "nullable"
        integer progressBar "boolean, NOT NULL — имеет смысл только для type: notes"
        text userId FK
        text afterId FK "nullable, self-reference"
        text createdAt
        text updatedAt
    }
    notes {
        text id PK
        text name "nullable"
        integer canBeComplete "boolean"
        text workspaceId FK
        text afterId FK "nullable, self-reference"
    }
    notesValues {
        text id PK
        text type "enum"
        text value
        integer complete "boolean"
        text noteId FK
    }
```

Проблема: с каждым новым типом workspace в `workspaces` добавляются свои колонки настроек, большинство из которых для любой конкретной строки — `NULL`. Таблица становится широкой и теряет связность.

## Реализованное состояние

Каждый тип workspace владеет **своей таблицей настроек**. Для типа `notes` — `workspace_notes_settings` (`server/db/schemas/workspaceNotesSettings.ts`, экспорт `workspaceNotesSettingsTable`): одна строка на workspace (1:1), `progressBar` — `NOT NULL`, без nullable-семантики и CHECK-констрейнтов. Core-таблицы настроек не хранят вовсе. Тип **может не иметь настроек** — тогда он не приносит таблицу и не регистрирует её в map-объектах.

### Базовые настройки (`baseSettings`) — общий core-механизм

Помимо per-type настроек существует **общая для всех типов** таблица `workspace_base_settings` (`server/db/schemas/workspaceBaseSettings.ts`, экспорт `workspaceBaseSettingsTable`): одна строка на workspace (1:1, `workspaceId` PK + FK `ON DELETE CASCADE`), сейчас — `pinned` (boolean, `NOT NULL`, закрепление workspace в начале списка). Ключ `baseSettings` **всегда присутствует** в entity (базовая схема `WorkspaceBaseSchema`, объект, не optional — нет «мелькания» ключей), в отличие от типоспецифичного `settings` (объект или `null`). Механика:

- **Схемы:** `shared/schemas/workspaces/baseSettings/_.ts` (`WorkspaceBaseSettingsSchema`), дефолт — `DEFAULT_BASE_SETTINGS` (`shared/constants/workspaces/baseSettings.ts`), тип — `WorkspaceBaseSettings` (`shared/types/workspaces/baseSettings.ts`). При создании `baseSettings` обязателен (валидируется базовой `toCreate`-схемой), при обновлении валидируется отдельной partial-схемой в `__toUpdate` (как `settings`).
- **Репозиторий:** `server/repositories/workspaces/baseSettings/` (контракт тот же, что у per-type репозиториев настроек: `getByWorkspaceId`, `getByWorkspaceIds`, `runCreateTransaction`, `runUpdateByWorkspaceIdTransaction`, `runDeleteByWorkspaceIdTransaction`).
- **Сервисы:** строка создаётся/удаляется в той же транзакции, что и workspace (колбэки `runBaseSettings*Transaction` репозитория `workspaces`); `__getFullById` мержит её под ключом `baseSettings`; списочный `__getWithFilters` left-join'ит таблицу — список тоже несёт `baseSettings` (нужно для сортировки табов).
- **Клиент:** `app/components/workspaces/WorkspaceBaseOptions.vue` — UI общих настроек (чекбокс «Закрепить в списке»), используется в `CreateWorkspace.vue`; переключение закрепления активного workspace — в dropdown `ActiveWorkspace.vue` (PATCH `{ baseSettings: { pinned } }`); `WorkspacesTabList.vue` сортирует список: закреплённые первыми (по `updatedAt` по убыванию), затем остальные.
- **Порядок workspace:** механика `afterId` у workspace удалена (закрепление + сортировка по `updatedAt` полностью её заменяют); `afterId` остаётся только у notes внутри workspace.

```mermaid
erDiagram
    users ||--o{ workspaces : "userId"
    workspaces ||--o| workspace_base_settings : "workspaceId"
    workspaces ||--o| workspace_notes_settings : "workspaceId"
    workspaces ||--o{ notes : "workspaceId"
    notes ||--o{ notesValues : "noteId"

    users {
        text id PK
    }
    workspaces {
        text id PK
        text type "enum: notes"
        text name "nullable"
        text description "nullable"
        text userId FK
        text createdAt
        text updatedAt "обновляется и при изменении настроек"
    }
    workspace_base_settings {
        text workspaceId PK "FK -> workspaces.id, ON DELETE CASCADE"
        integer pinned "boolean, NOT NULL — закрепление в списке"
    }
    workspace_notes_settings {
        text workspaceId PK "FK -> workspaces.id, ON DELETE CASCADE"
        integer progressBar "boolean, NOT NULL"
    }
    notes {
        text id PK
        text name "nullable"
        integer canBeComplete "boolean"
        text workspaceId FK
        text afterId FK "nullable, self-reference"
    }
    notesValues {
        text id PK
        text type "enum"
        text value
        integer complete "boolean"
        text noteId FK
    }
```

### Определение таблицы (SQLite / Drizzle)

```sql
CREATE TABLE workspace_notes_settings (
    workspaceId TEXT PRIMARY KEY
        REFERENCES workspaces(id) ON DELETE CASCADE,
    progressBar INTEGER NOT NULL  -- boolean
);
```

Эквивалент на Drizzle:

```ts
export const workspaceNotesSettingsTable = sqliteTable("workspace_notes_settings", {
    workspaceId: text()
        .primaryKey()
        .references(() => workspacesTable.id, { onDelete: "cascade" }),
    progressBar: integer({ mode: "boolean" }).notNull(),
});
```

### Проектные решения

- **Таблица настроек принадлежит типу, а не core.** `workspace_notes_settings` — часть пакета типа `notes` (как его миграция, репозиторий и сервис). Будущий плагинный тип устроен так же: принес свою миграцию, репозиторий, сервис и таблицу настроек. Единый контракт вместо отдельного core-механизма.
- **1:1 через `workspaceId` как PK + FK.** Гарантирует ровно одну строку настроек на workspace, без дублей. `ON DELETE CASCADE` привязывает жизненный цикл настроек к workspace — нет строк-сирот и ручной очистки.
- **`progressBar` — `NOT NULL`.** Таблица обслуживает только тип `notes`, поэтому nullable-семантика («настройка неприменима к типу») не нужна: настройка обязательна всегда, целостность гарантирует сама колонка, без CHECK.
- **Без `createdAt` / `updatedAt`.** Настройки создаются вместе с workspace (значит, `createdAt` всегда совпал бы с `workspaces.createdAt`) и логически являются частью сущности workspace, а не самостоятельной сущностью. При изменении настроек тот же поток `PATCH /workspaces/:workspaceId` (или будущий отдельный эндпоинт, в той же транзакции) обновляет `workspaces.updatedAt` — вторая временная метка только создавала бы риск рассинхронизации.
- **Контракт типа.** Тип через свои зарегистрированные сервис/репозиторий (map-объекты: `shared/schemas/workspaces/__fullMap/_.ts` и др.) отдаёт свои настройки в полный workspace API-ответ (`getFull` под ключом `settings`) и принимает их на создание/изменение. Core ничего не знает о наборе настроек конкретного типа. Списочный `GET /workspaces` настроек не возвращает вовсе.
- **Настройки опциональны, ключ `settings` — всегда присутствует в полном ответе.** Реестр настроек (`__settingsRepositoryMap`) — обычный map-объект «тип → репозиторий настроек»: при индексации по типу без настроек возвращается `undefined`, что означает «у типа нет настроек» — операции с настройками для него пропускаются (не запрашиваются, не создаются, не удаляются), а в полном API-ответе такой тип получает `settings: null`. Ключ `settings` никогда не отсутствует и не делается optional — нет «мелькания» ключей: полная per-type схема каждого типа объявляет `settings` явно (типы с настройками — своей схемой настроек, типы без — `z.null()`); базовая схема workspace ключ не объявляет — он типоспецифичен, как `values`. Для типов **с** настройками отсутствие строки в БД — рассинхрон данных (`FATAL`), т.к. строка создаётся в одной транзакции с workspace.
- **Репозиторий `workspaces` не знает о настройках.** Все операции с настройками в транзакциях workspace выполняются через колбэки, которые строят сервисы (`server/services/workspaces`): `create(toCreate, runSettingsCreateTransaction?)`, `updateById(id, toUpdate, runSettingsUpdateTransaction?)`, `deleteById(id, runSettingsDeleteTransaction?)`. Сервис выбирает колбэк по типу workspace (дискриминация по `type` / map-объекты); для типа без настроек колбэк не передаётся.
- **Мерж настроек в API-ответ — универсальный.** Настройки мерджатся в полный workspace API-ответ (`getFull`) **под единым ключом `settings`** (объект всех полей строки настроек, кроме служебной колонки `workspaceId`, — `__extractSettings`), поэтому добавление новой настройки типа (колонка в таблице + поле в схеме) не требует правок сервисов. Тип без настроек получает `settings: null`.
- **Единый реестр настроек.** Per-type знание о настройках собрано в одном месте — `server/repositories/workspaces/settings/_.ts` (`__settingsRepositoryMap`). Каждый тип с настройками регистрирует там **свой репозиторий настроек** (`server/repositories/workspaces/settings/<type>/`) с контрактным набором методов: `getByWorkspaceId`, `getByWorkspaceIds`, `runCreateTransaction`, `runUpdateByWorkspaceIdTransaction`, `runDeleteByWorkspaceIdTransaction`. Сервисы (`__getFullById`, `__create`, `__updateById`, `__deleteById`) импортируют только реестр и не знают о конкретных репозиториях настроек; строки настроек приходят из реестра обобщённо (`Record<string, unknown>`), per-type типизация (`DbNotesSettings` и т.п.) живёт внутри самих репозиториев настроек. Тип без настроек просто не имеет записи в реестре. Списочный `__getWithFilters` реестра не касается — настройки в списке не отдаются.
- **Создание и обновление настроек — универсальные.** Настройки приходят вложенными под ключом `settings` в данных создания/обновления. При создании базовые поля workspace валидируются общей схемой `toCreate`, а per-type части (`type`, `settings`, `values`) — per-type схемой из `__toCreateMap` (map содержит **только** per-type части, без дублирования базовых полей); при обновлении базовые поля валидируются общей схемой `toUpdate`, а переданный `settings` — per-type схемой настроек из `__toUpdateMap` (экспорт `__workspaceToUpdateSettingsSchemaMap` — map содержит **только** settings-схемы). Сервисы не разделяют данные на «поля workspace» и «настройки» по спискам ключей: `__create` деструктурирует `settings` из данных создания, `__updateById` — из данных обновления (его типу знает PATCH-эндпоинт), и передают их в метод репозитория из реестра. Списки ключей настроек (бывший `__settingsKeysMap` и сплиттеры) не нужны вовсе.

**Чек-лист добавления новой настройки типа** (пример: `color` для `notes`):
1. Колонка в таблице настроек типа — `server/db/schemas/workspaceNotesSettings.ts` (`workspaceNotesSettingsTable`)
2. Поле в Zod-схеме настроек — `shared/schemas/workspaces/settings/notes/_.ts`, и в per-type схемах: `__fullMap/notes.ts` (ответ), `__toCreateMap/notes.ts` (создание — per-type-only схема: `type`, `settings`, `values`, базовые поля в неё не входят), `__toUpdateMap/notes.ts` (обновление — settings-only схема, базовые поля в неё не входят)
3. Клиент: поле в дефолте — `shared/constants/workspaces/settings/notes.ts` (`DEFAULT_NOTES_SETTINGS`), контрол в UI настроек — `app/components/workspaces/settings/notes/index.vue`

Сервисы (`__getFullById`, `__getWithFilters`, `__updateById`, `__create`, `__deleteById`), реестры настроек (серверный и клиентские), репозиторий `workspaces`, эндпоинты и `WorkspaceOptions.vue` при этом не меняются.

**Чек-лист добавления типа с настройками** (core или плагин — одинаково):
1. Тип приносит свой пакет: миграцию таблицы настроек (`<type>_settings`), репозиторий настроек (`server/repositories/workspaces/settings/<type>/`) с методами из контракта реестра, Zod-схему настроек (`shared/schemas/workspaces/settings/<type>/_.ts`), типы (`shared/types/workspaces/settings/<type>.ts`, `server/types/workspaces/settings/<type>.ts`) и per-type схемы в map-объектах `shared/schemas/workspaces/` (`__fullMap/<type>.ts`, `__toCreateMap/<type>.ts` — per-type-only схема: `type`, `settings`, `values`; `__toUpdateMap/<type>.ts` — settings-only схема обновления). Тип без настроек записей в `__toCreateMap` / `__toUpdateMap` не имеет: создание такого типа тогда требует отдельного решения (per-type toCreate-схема), обновление базовых полей работает без записи в map
2. Одна запись репозитория настроек в реестре `server/repositories/workspaces/settings/_.ts` (`__settingsRepositoryMap`)
3. Клиентский пакет типа: дефолт настроек (`shared/constants/workspaces/settings/<type>.ts`) с записью в реестре `shared/constants/workspaces/settings/_.ts` (`__workspaceDefaultSettingsMap`), компонент UI настроек (`app/components/workspaces/settings/<type>/index.vue`) с записью в реестре `app/components/workspaces/settings/_.ts` (`__workspaceSettingsComponentMap`) и имя типа (`app/constants/workspaces/typeNames/<type>.ts`) с записью в реестре `app/constants/workspaces/typeNames/_.ts` (`__workspaceTypeNameMap`)
4. Если тип новый — значение `type` в `WORKSPACE_TYPES` и схема в map-объектах `shared/schemas/workspaces/`

Больше нигде per-type код не нужен: сервисы, репозиторий `workspaces`, `WorkspaceOptions.vue` и существующие компоненты настроек остаются без изменений. Для плагинного типа шаги 2–3 в будущем выполняет загрузчик плагинов (сливает адаптеры плагинов в те же реестры, как и map-объекты схем).
- **Runtime-guards в валидаторах.** `__toCreate` проверяет, что для типа зарегистрирована схема в `__toCreateMap`, и возвращает ошибку `Unsupported workspace type` вместо падения — тип может быть в константах, но без схемы (например, недорегистрированный плагин); при создании per-type части обязательны, поэтому guard нужен всегда. `__toUpdate` устроен иначе: базовые поля валидируются общей схемой `toUpdate` (с `settings: z.unknown()` внутри для strict-отсечения неизвестных ключей), затем переданный `settings` — per-type схемой из `__workspaceToUpdateSettingsSchemaMap`. Отсутствие записи в этом map — тип без настроек: обновление базовых полей разрешено, а переданный `settings` даёт ошибку `Workspace type has no settings`.
- **`exactOptionalPropertyTypes: true` в `tsconfig`.** При передаче `settings` (Zod-тип с `.partial().optional()`, генерирующим `| undefined`) в репозиторийные методы (`Partial<Pick<...>>`) TypeScript ругается на несовместимость `undefined`. Фикс — явное добавление `| undefined` в тип параметра через маппед-тип (`{ [K in keyof T]?: T[K] | undefined }`), что семантически верно и сохраняет возможность передавать только переданные поля без рантайм-очистки.

### Владение настройками по типам

| Тип | Таблица настроек | Настройки |
| --- | --- | --- |
| `notes` | `workspace_notes_settings` | `progressBar` (boolean, NOT NULL) |
| тип без настроек | — | не регистрирует настройки: адаптера в реестре нет, операции пропускаются, в полном API-ответе — `settings: null` |
| будущие официальные/плагинные типы | `<type>_settings` (приносит сам тип) | определяет сам тип |

Когда у будущего типа появится настройка, совпадающая по смыслу с настройкой другого типа (например, свой `progressBar`), каждая таблица хранит свою колонку независимо — дублирование на уровне схемы осознанное, оно и есть цена самостоятельности типов.

### Клиент: дефолты и UI настроек

Клиентская часть устроена тем же паттерном map-объектов, что и серверная. Оба клиентских реестра живут по правилу «тип без настроек не имеет записи в map — отсутствие записи валидно».

- **Дефолтные настройки — shared-реестр.** Per-type дефолт живёт в `shared/constants/workspaces/settings/<type>.ts` (для `notes` — `DEFAULT_NOTES_SETTINGS`, типизирована через `NotesSettings`), а собирается в реестр `shared/constants/workspaces/settings/_.ts` (`__workspaceDefaultSettingsMap`) — map «тип → дефолтные настройки». Селектор — `WorkspacesHelper.getDefaultSettings(type)` (`shared/helpers/workspaces/__getDefaultSettings.ts`): принимает `type: string`, возвращает дефолт настроек типа или `null` (тип без настроек или неизвестная строка). Реестр в `shared/`, а не в `app/`, потому что дефолт нужен и тест-хелперам: `tests/helpers/workspaces/settings/notes/__createBaseData.ts` берёт дефолт из той же константы — единственный источник правды, без дублей.
- **UI настроек — реестр компонентов.** `app/components/workspaces/settings/_.ts` (`__workspaceSettingsComponentMap`) — map «тип → компонент настроек» (`app/components/workspaces/settings/<type>/index.vue`). Компонент настроек сам владеет своим UI и своим `defineModel` settings-типа типа (nullable-обработка внутри компонента: `get` с фолбэком, `set` собирает объект настроек) — родитель о наборе контролов конкретного типа ничего не знает. Сейчас `notes/index.vue` — `UiCheckbox` прогрессбара; подпись контрола объявлена локально в самом компоненте (блок `<i18n lang="json">` с per-component сообщениями, ключи не попадают в общие json-локали) — UI типа полностью изолирован в его пакете.
- **`WorkspaceOptions.vue` не знает о типах.** Рендерит `<component :is>` по записи из `__workspaceSettingsComponentMap` (нет записи — не рендерит ничего) и в `onMounted` инициализирует модель через `WorkspacesHelper.getDefaultSettings(props.type)`. Компонент не меняется при добавлении типов и настроек.

### Клиент: имена типов

Имена типов workspace тоже вынесены из глобальных json-локалей в per-type пакет — по тому же принципу, что и настройки (имя принадлежит пакету типа, а не общим локалям).

- **Per-type имена — обязательный реестр.** Имя типа живёт в `app/constants/workspaces/typeNames/<type>.ts` (для `notes` — `WORKSPACE_NOTES_TYPE_NAMES`: `{ en, ru }`), а собирается в реестр `app/constants/workspaces/typeNames/_.ts` (`__workspaceTypeNameMap`) — map «тип → имена по локалям». В отличие от settings-реестров, запись **обязательна для каждого типа**: реестр типизирован как `Record<WorkspaceType, WorkspaceTypeNames>`, тип без имени нельзя показать пользователю — компилятор не даст добавить тип без записи. Тип `WorkspaceTypeNames` требует `en` и `ru` — добавление новой локали форсит перевод всех типов; неизвестные локали фолбэкаются на `en`.
- **Потребитель — `typesOptions`.** `app/constants/workspaces/typesOptions.ts` принимает `locale: string` (например, `useI18n().locale.value`) и строит список `{ type, name }` для селекта создания workspace, беря имена из `__workspaceTypeNameMap`. Блок `<i18n>` в SFC здесь не подходит: имя потребляется генериком (список типов), а не компонентом конкретного типа.

## Будущая плагинная архитектура

Планы по развитию проекта:

- Пользователи-разработчики создают **собственные типы workspace** по определённым правилам: миграция, сервис, репозиторий, эндпоинты; подключение новых `type`/`values` — через map-объекты (паттерн уже заложен в `shared/schemas/workspaces/__fullMap/_.ts` и др.).
- Автор выкладывает архив с перечнем файлов; другой пользователь скачивает его из каталога и загружает через админку — сервер сам распаковывает файлы, добавляет их и перезагружается.
- Набор настроек для типа **придумывает разработчик типа** — их может не быть вовсе: тип без настроек просто не регистрирует их в map-объектах. Поддержка пользовательских типов — отдельной фичей; сначала делается набор «официальных» типов.

Влияние на дизайн настроек:

- **Вариант A несовместим с плагинами.** Колонки core-таблицы `workspace_settings` известны только на этапе разработки core; разработчик типа не должен (и не может безопасно) добавлять колонки в core-таблицу своей миграцией — конфликт имён, деградация общей таблицы, непредсказуемые CHECK-констрейнты.
- **Вариант B (EAV в core) технически принял бы любые настройки**, но ценой нетипизированности и усложнения Drizzle/Zod для всех, включая официальные типы.
- **Вариант C ложится на плагинную модель идеально**: каждый тип **владеет своей таблицей настроек**, которую приносит сам (официальный `notes` — не исключение). Core не хранит настройки вовсе; контракт типа — отдать свои настройки в полный workspace API-ответ (`getFull` под ключом `settings`) через зарегистрированные сервисы/репозитории. Официальный тип тогда устроен ровно так же, как будущий плагин, — единый механизм вместо двух.

Дополнительный аргумент: общие настройки (нужные всем типам) живут в отдельном core-механизме `baseSettings` (см. выше) — не трогая тип-специфичные таблицы.

### Неймспейсинг плагинных типов

Чтобы два плагина (или плагин и core) не конфликтовали именами, принято правило: **core — без префикса, плагины — с префиксом автора/пакета**.

| Слой | Core | Плагин (пример автора `hahavenn`) |
| --- | --- | --- |
| Идентификатор типа (`workspaces.type`) | `notes` | `hahavenn-kanban` (префикс в значении) |
| Таблицы БД | `workspaces`, `notes`, `notesValues`, `workspace_notes_settings` | `hahavenn_kanban_settings`, `hahavenn_kanban_items`, ... |
| Файлы/модули | `server/repositories/workspaces/values/notes/` | `server/repositories/workspaces/values/<type>/` |
| Эндпоинты | `/api/workspaces`, `/api/workspaces/:id` | `/api/workspaces/hahavenn-kanban/...` |

Правила:

1. **Префикс плагина обязателен** во всех слоях. Формат префикса валидируется Zod-схемой (например, `[a-z0-9]+(-|_)`) — чтобы значение `type` и имена таблиц оставались парсируемыми.
2. **Зарезервированные имена.** Все core-таблицы и префикс `core_` — запрещены для плагинов. Валидатор при загрузке архива отклоняет миграции, создающие/изменяющие таблицы с зарезервированными именами или без префикса автора. Это закрывает коллизии (например, плагин с таблицей `notes`) одной проверкой вместо переименования core-таблиц.
3. **SQLite не имеет схем** (в смысле PostgreSQL `schema`) — префикс в имени таблицы является единственным механизмом неймспейсинга на уровне БД.
4. **Официальные типы — часть core** и живут без префикса по тем же правилам, что и сейчас. Если когда-нибудь официальные типы станут загружаемыми пакетами, им добавится префикс — механизм от этого не меняется.

### Открытые вопросы и нюансы загрузчика плагинов

Целевой пользовательский опыт — «скачал архив из каталога → загрузил через админку → тип появился», без консоли и ручной распаковки. Но между текущим состоянием (официальные типы подключены статически) и этим — ряд нерешённых вопросов; фиксируются заранее, чтобы дизайн map-реестров им не противоречил:

- **Загрузка кода плагина.** Node.js не подхватит распакованные `.ts`-файлы сам. Варианты: транспиляция при установке, требование к автору присылать собранный JS + d.ts, либо динамический импорт через jiti. Решение влияет на формат архива в каталоге.
- **Миграции БД плагина.** Должны применяться той же системой миграций, что и core, с валидацией имён таблиц (см. «Неймспейсинг» выше) — отдельного механизма для плагинов быть не должно.
- **Клиентские компоненты.** Самая нетривиальная часть: UI-компонент настроек (`<type>.vue`) должен попасть в клиентский бандл. Варианты: сервер отдаёт манифест, клиент грузит компонент динамически (`defineAsyncComponent` + Vite dynamic import по известному пути); либо плагины собираются отдельным Vite-билдом. Клиентские реестры (`__workspaceSettingsComponentMap`, `__workspaceTypeNameMap`, `__workspaceDefaultSettingsMap`) должны поддерживать слияние во время рантайма так же, как серверные.
- **Безопасность.** «Загрузил архив → сервер исполняет код» — это RCE как фича. Минимум: подписание пакетов автором, модерация/ревью в каталоге; в идеале — изоляция исполнения (воркеры/процессы с ограниченными правами).
- **«Перезагрузка» после установки.** На практике это скорее аккуратный graceful restart процесса (PM2/Docker restart), а не hot-reload рантайма: слияние map-объектов на живом процессе рискует рассинхронизироваться с уже созданными соединениями и кэшами. Решение — за эксплуатационной моделью деплоя.

## Рассмотренные альтернативы

Для наглядного сравнения — ER-схема каждого варианта (показаны только `workspaces` и таблицы настроек, остальные сущности опущены).

### A. Единая таблица с nullable-колонками

Проще всего для текущего набора фиксированных типов, но несовместима с планами плагинной архитектуры (см. выше).

```mermaid
erDiagram
    workspaces ||--o| workspace_settings : "workspaceId"

    workspaces {
        text id PK
        text type "enum: notes"
    }
    workspace_settings {
        text workspaceId PK "FK, ON DELETE CASCADE"
        text type "enum: notes, NOT NULL"
        integer progressBar "boolean, nullable — NULL для чужих типов"
    }
```

- **Плюсы:** простые запросы и join'ы; строгая типизация по колонкам; одна строка на workspace; общие настройки переиспользуют одну колонку для разных типов; тривиальное маппирование в Drizzle; CHECK держит применимость по типам честной.
- **Минусы:** широкая таблица при росте числа типов/настроек (много `NULL`-колонок); каждая новая настройка — миграция схемы; CHECK нужно обновлять при изменении применимости настройки.

### B. EAV (`workspace_settings(workspaceId, key, value)`)

```mermaid
erDiagram
    workspaces ||--o{ workspace_settings : "workspaceId"

    workspaces {
        text id PK
        text type "enum: notes"
    }
    workspace_settings {
        text workspaceId FK "FK, ON DELETE CASCADE"
        text key "имя настройки: progressBar, ..."
        text value "всегда TEXT — тип теряется"
        text valueType "enum: boolean | number | string (опционально)"
    }
```

Несколько строк на workspace — по одной на каждую настройку (связь 1:N).

- **Плюсы:** нет миграций схемы при добавлении настроек; единообразная обработка.
- **Минусы:** значения нетипизированы (`TEXT` — для boolean/чисел нужны приведения типов или колонка `valueType`); применимость по типам не проверить на уровне БД; «получить настройки workspace» превращается в pivot/агрегатный запрос; маппирование в Drizzle и Zod-валидация сильно усложняются без реальной выгоды при текущем масштабе.

### C. Таблица на каждый тип (`workspace_notes_settings`, ...) ✅ (выбранный вариант)

Core-типы — без префикса, плагинные типы — со своим префиксом (см. «Неймспейсинг плагинных типов»).

```mermaid
erDiagram
    workspaces ||--o| workspace_notes_settings : "workspaceId"
    workspaces ||--o| hahavenn_kanban_settings : "workspaceId"

    workspaces {
        text id PK
        text type "enum: notes | hahavenn-kanban"
    }
    workspace_notes_settings {
        text workspaceId PK "FK, ON DELETE CASCADE"
        integer progressBar "boolean, NOT NULL — строгая типизация"
    }
    hahavenn_kanban_settings {
        text workspaceId PK "FK, ON DELETE CASCADE — таблица плагина"
        integer futureSetting "пример настройки плагинного типа"
    }
```

По одной таблице на каждый тип workspace; связь 1:1 в пределах своей таблицы.

- **Плюсы:** самая строгая типизация — `progressBar` может быть `NOT NULL`, семантика NULL не нужна; CHECK'и не требуются.
- **Минусы:** общие настройки дублируются в каждую таблицу (настройка, используемая N типами, хранится/читается N способами); на каждый тип — ещё одна таблица + репозиторий + сервис + схема; join «workspace + его настройки» всё равно требует диспетчеризации по типу на клиенте или в сервисах. При плагинной архитектуре эти «минусы» превращаются в плюсы: тип и так приносит свою миграцию, репозиторий и сервис — его таблица настроек вписывается в тот же пакет без дополнительных механизмов в core.

## Заметки о миграции (перенос `progressBar` из `workspaces`) — выполнено

> Миграция проведена: все пункты ниже реализованы в коде и тестах; сохранены как история.

1. **Схема БД:** ✅ добавлена `workspace_notes_settings` (`server/db/schemas/workspaceNotesSettings.ts`, экспорт `workspaceNotesSettingsTable`); `progressBar` убран из `workspaces` (dev-база пересоздаётся через `npm run scripts:dev:db:init`, поэтому миграция данных для dev не нужна).
2. **Shared-схемы:** ✅ `progressBar` убран из `shared/schemas/workspaces/_.ts`; добавлен в per-type схему настроек типа `notes` (`shared/schemas/workspaces/settings/notes/_.ts` — `notes`-схема требует boolean). Дискриминация остаётся в `__fullMap/_.ts` / `__toCreateMap/_.ts` — теперь через неё же подключаются и настройки типа.
3. **Сервер:** ✅ появился репозиторий настроек `server/repositories/workspaces/settings/notes/` (пакет типа `notes`) и его запись в реестре `server/repositories/workspaces/settings/_.ts` (`__settingsRepositoryMap`). Сервисы `workspaces` диспетчеризируют настройки через этот реестр: для типа с настройками — колбэк создания/удаления/обновления в транзакции workspace и мерж настроек в API-ответ под ключом `settings`; для типа без настроек — пропуск операций. Репозиторий `workspaces` принимает опциональные колбэки настроек и сам о настройках не знает.
4. **API:** ✅ настройки приходят и уходят вложенными под ключом `settings` объекта workspace (`{ settings: { progressBar: ... } }`) — для типов без настроек ключ равен `null`; меняется и место хранения, и форма API (клиент ещё не потребляет настройки, поэтому ломающихся зависимостей нет). Отдельный эндпоинт — опционально, позже.
5. **Тесты:** ✅ проверки настроек в `tests/api/workspaces/*` переходят на вложенный `settings`; unit-тесты репозитория настроек (в т.ч. маппинг ошибок SQLite) добавлены в `tests/unit/repositories/workspaces/settings/notes/` (`getByWorkspaceId`, `getByWorkspaceIds`, `runCreateTransaction`, `runUpdateByWorkspaceIdTransaction`, `runDeleteByWorkspaceIdTransaction`), unit-тесты сервисов — в `tests/unit/services/workspaces/` (включая `extractSettings.test.ts`). Структура тестов зеркально повторяет структуру серверного кода: `tests/unit/repositories/workspaces/values/notes/` и `tests/unit/services/workspaces/values/notes/` (включая вложенность `notesValues`), все импорты и `vi.mock` указывают на новые пути.

## Организация тестов настроек — выполнено

> Дополнение к разделу «Заметки о миграции»: описывает итоговую структуру тестов и тест-хелперов после вынесения settings-проверок из общих workspace-тестов.

### Принцип разделения

Тесты workspace (`tests/api/workspaces/*.test.ts`) проверяют **только поля workspace** — без `values` и `settings`. Все проверки настроек живут в отдельной папке `tests/api/workspaces/settings/notes/`, зеркалирующей операции эндпоинтов:

```
tests/api/workspaces/settings/notes/
├── create.test.ts   # settings при создании: строка создаётся в БД вместе с workspace; ошибки валидации (null settings → 400, не-boolean progressBar → 400)
├── patch.test.ts    # settings при изменении: обновление строки в БД; неизменность settings при patch других полей; settings вместе с другими полями; ошибки валидации
├── getFull.test.ts  # settings в ответе GET_FULL соответствуют строке в БД
└── delete.test.ts   # каскадное удаление строки настроек; сохранение строки при неудачном удалении (404)
```

Тесты, проверяющие сам эндпоинт (401 без auth, 400 с невалидным id и т.п.), остаются в общих workspace-тестах — settings-папка покрывает только поведение настроек.

### Тест-хелперы

- **`tests/helpers/workspaces/settings/notes/`** — пакет настроек типа `notes`:
  - `__createBaseData.ts` — дефолтные настройки, типизированы через `NotesSettings`; дефолт берёт из shared-константы `DEFAULT_NOTES_SETTINGS` (`shared/constants/workspaces/settings/notes.ts`) — единственный источник дефолтов; общий хелпер `WorkspacesHelper.createBaseData` берёт дефолтные настройки отсюда
  - `__getByWorkspaceIdFromDb.ts` — строка настроек из БД по workspaceId (`null`, если строки нет)
  - `__expectToMatch.ts` — сравнение ожидаемых настроек с полученными; принимает и строку из БД, и `settings` из API-ответа
  - `__ensureNotInDb.ts` — отсутствие строки настроек (для каскадного удаления)
- **Общие хелперы workspace** (`tests/helpers/workspaces/`) о per-type настройках не знают: `__getByIdFromDb.ts` возвращает workspace с join'ом его базовых настроек (`DbWorkspaceWithBaseSettings`), `__expectToMatch.ts` не проверяет `settings` (но проверяет `baseSettings.pinned`).

### Правило «workspace-тесты без settings»

Проверки `settings?.progressBar` удалены из `tests/api/workspaces/create.test.ts`, `patch.test.ts`, `get.test.ts`, `getFull.test.ts` — инварианты настроек проверяются один раз в settings-тестах, а не повторяются в каждом тесте workspace. Единственное исключение — body-shape-проверка списочного `GET /workspaces` («в элементах списка нет ключа `settings`»): она живёт в общем `get.test.ts` (группа `other`), потому что относится к форме тела эндпоинта списка, а не к поведению настроек, и не требует settings-хелперов (`WorkspacesHelper.createBaseData` уже создаёт workspace с дефолтными настройками).

### Хелперы и валидные/невалидные кейсы

В settings-тестах (как и в общих тестах) действует правило из AGENTS.md: валидные кейсы идут через хелперы (`WorkspacesHelper.create` / `patch` / `delete` / `get` / `getById`), невалидные — хардкодом против сырого эндпоинта (хелперы принимают только типизированные валидные данные и бросают ошибку при не-2xx).

