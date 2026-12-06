<div align="center">

<img src="assets/court_icon_one_ball.svg" alt="Areniq" width="140" />

# Areniq

**Аренда спортивных площадок без звонков и переписок**

Найди площадку на карте, выбери слот, оплати онлайн и получи QR для входа.

![Status](https://img.shields.io/badge/status-in%20development-C7F03B?style=flat-square&labelColor=1B4332)
![Real-time](https://img.shields.io/badge/slots-real--time-7DBE6F?style=flat-square&labelColor=1B4332)
![Payments](https://img.shields.io/badge/payments-online-7DBE6F?style=flat-square&labelColor=1B4332)
![Notifications](https://img.shields.io/badge/notifications-Telegram-7DBE6F?style=flat-square&labelColor=1B4332)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Go](https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

[Описание](#-краткое-описание) •
[Проблема](#-проблема) •
[Решение](#-решение) •
[Возможности](#-возможности) •
[Как это работает](#️-как-это-работает) •
[Запуск](#-запуск) •
[Монетизация](#-монетизация) •
[Roadmap](#️-roadmap)

</div>

---

## 📌 Краткое описание

Areniq — сервис аренды спортивных площадок. Игрок находит свободную площадку на карте, выбирает слот, оплачивает онлайн и получает QR для входа. Владелец управляет расписанием и ценами, а в дашборде видит загрузку, выручку и отмены.

Слоты обновляются в реальном времени, бронь защищена от двойной записи.

## 🔥 Проблема

**Для игроков**

- приходится обзванивать администраторов и писать в чаты и мессенджеры
- информация о свободных слотах часто устарела
- бронь через звонок или переписку не подтверждается автоматически
- из-за этого случаются двойные записи и отмены в последний момент

**Для владельцев площадок**

- расписание ведётся в тетрадях или таблицах
- нет реальной картины загрузки по часам
- деньги теряются на пустых слотах и несвоевременной оплате

> Нет единого места, где можно сразу увидеть свободное время, оплатить и получить подтверждение.

## 💡 Решение

Areniq собирает всё в одном месте.

**Игрок**

- находит площадку на карте
- видит свободные слоты в реальном времени
- оплачивает бронь онлайн
- получает QR-код для входа

На время оплаты слот закрепляется за игроком, поэтому двойных броней не бывает, а при неудачной оплате он сам освобождается. Если нужный слот занят, можно встать в очередь и получить уведомление в Telegram, когда он освободится.

**Владелец площадки**

- расписание и цены
- ручные брони
- выплаты
- дашборд с загрузкой по часам, выручкой и отменами

Это помогает заполнять пустые слоты и подбирать цены под спрос.

## ✨ Возможности

| Для игрока                                        | Для владельца                                  |
| ------------------------------------------------- | ---------------------------------------------- |
| 🗺️ Поиск площадок на карте                        | 📅 Управление расписанием                      |
| ⚡ Свободные слоты в реальном времени             | 💰 Гибкая настройка цен                        |
| 💳 Онлайн-оплата брони                            | ✍️ Ручные брони                                |
| 📲 QR-код для входа                               | 💸 Выплаты                                     |
| 🔒 Закрепление слота на время оплаты              | 📊 Дашборд: загрузка по часам, выручка, отмены |
| ⏳ Очередь на занятый слот                        | 🧠 Подбор цен под спрос                        |
| 🔔 Уведомление в Telegram об освободившемся слоте | 📈 Расширенная аналитика по подписке           |

## ⚙️ Как это работает

```mermaid
sequenceDiagram
    actor P as Игрок
    participant A as Areniq
    participant Pay as Оплата
    actor O as Владелец

    P->>A: Выбирает площадку и слот
    A->>A: Закрепляет слот на время оплаты
    A->>Pay: Создаёт платёж
    alt Оплата прошла
        Pay-->>A: Успех
        A-->>P: Подтверждение и QR для входа
        A-->>O: Новая бронь в расписании
    else Оплата не прошла
        Pay-->>A: Ошибка или таймаут
        A->>A: Слот освобождается автоматически
        A-->>P: Уведомление об отмене
    end
```

**Защита от двойных броней.** Пока игрок оплачивает, слот закреплён за ним и недоступен остальным. Если оплата не прошла, слот сам возвращается в свободные.

**Очередь на слот.** Если слот занят, игрок встаёт в очередь. Когда слот освобождается, приходит уведомление в Telegram.

## 🚀 Запуск

### Требования

- Node.js 20+
- Go 1.24+
- Docker с плагином Compose (необязательно)

### Локально

Для запуска Go API нужна база PostgreSQL. Из корня репозитория запусти только базу, затем API в PowerShell.

```powershell
docker compose up -d --wait db
cd backend
$env:DATABASE_URL = "postgres://areniq:areniq@127.0.0.1:5432/areniq?sslmode=disable"
go run ./cmd
```

Если PostgreSQL уже установлен, укажи свой `DATABASE_URL`. При старте API применяет миграции из `backend/internal/database/migrations`. Пользователю БД нужны права на создание таблиц и расширения `btree_gist`. Миграции сохраняют старые брони и их ID. Если у старой площадки уже были брони, для новых броней нужно заполнить график площадки и цену в базе.

Фронтенд во втором:

```sh
cd frontend
npm install
npm run dev
```

Открой <http://localhost:5173>. Dev-сервер Vite проксирует запросы `/api` на Go-сервис `http://localhost:8080`.

### Через Docker

Из корня репозитория:

```sh
docker compose up --build
```

Открой <http://localhost:8080>. Контейнер фронтенда отдаёт приложение и проксирует API на контейнер бэкенда. Данные PostgreSQL сохраняются в томе между перезапусками. Остановка: `Ctrl+C` или `docker compose down`.

### API

В примерах используется API через Docker на порту 8081. Те же маршруты доступны через Nginx на порту 8080.

| Метод | Путь | Результат |
| --- | --- | --- |
| GET | `/api/health` | `200 OK`, статус API |
| POST | `/api/users` | `201 Created`, профиль с ID. Повторный ник без учёта регистра возвращает `409 nick_taken` |
| POST | `/api/courts` | `201 Created`, площадка с адресом, графиком, фото и ценой |
| POST | `/api/court-owners` | `201 Created`, привязка существующего пользователя к площадке. Повторное назначение возвращает `409 court_already_has_owner` |
| POST | `/api/bookings` | `201 Created`, бронь с пользователем, временем и зафиксированной ценой. Занятый слот возвращает `409 slot_taken` |
| GET | `/api/bookings?courtId=…&from=…&to=…` | `200 OK`, список занятых интервалов без идентификаторов пользователей |

Пример полного сценария в PowerShell.

```powershell
$api = 'http://127.0.0.1:8081/api'

function New-Record($path, $body) {
  $json = $body | ConvertTo-Json -Depth 6
  Invoke-RestMethod -Method Post -Uri "$api/$path" `
    -ContentType 'application/json; charset=utf-8' -Body $json
}

$suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
$user = New-Record 'users' @{ name = 'Анна'; nick = "anna-$suffix"; primarySport = 'basketball' }

$moscow = [DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(3))
$start = $moscow.AddDays(1).ToString('yyyy-MM-dd') + 'T09:00:00+03:00'
$end = $moscow.AddDays(1).ToString('yyyy-MM-dd') + 'T10:00:00+03:00'
$day = $moscow.AddDays(1).DayOfWeek.ToString().ToLowerInvariant()
$hours = @{}
$hours[$day] = @(@{ open = '09:00'; close = '22:00' })

$court = New-Record 'courts' @{
  id = "basketball-$suffix"
  name = 'Баскетбольная площадка'
  address = 'Москва, Примерная улица, 1'
  timezone = 'Europe/Moscow'
  openingHours = $hours
  slotDurationMinutes = 60
  photos = @()
  pricePerSlotKopecks = 150000
}

New-Record 'court-owners' @{ courtId = $court.id; userId = $user.id }
New-Record 'bookings' @{ courtId = $court.id; userId = $user.id; startsAt = $start; endsAt = $end }
```

Дни в `openingHours` задаются по-английски в нижнем регистре. Пропущенный день закрыт. Интервалы одного дня передаются в порядке открытия. Можно задать перерывы и использовать `24:00` как время закрытия. Одна бронь занимает ровно один слот. Начало должно совпадать с сеткой слотов от начала рабочего интервала. Цена передаётся в копейках, фотографии — массивом URL.

Время в API передаётся в RFC 3339 со смещением или `Z`. В ответах оно приведено к UTC. В query-параметрах знак `+` в смещении нужно кодировать как `%2B`.

В текущем API `userId` передаётся явно. Аутентификация и проверка прав администратора пока отсутствуют. Docker Compose публикует порты только на localhost.

Тесты бэкенда:

```sh
cd backend && go test ./...
```

### Структура проекта

```text
backend/                    Go HTTP API и тесты
backend/cmd/                Точка входа и HTTP-сервер
backend/internal/           Пакеты пользователей, площадок, владельцев и броней
backend/internal/database/  Миграции PostgreSQL
frontend/     React + TypeScript приложение
docker/       Конфигурация Nginx для контейнера фронтенда
compose.yaml  Локальный запуск нескольких контейнеров
```

## 💼 Монетизация

- **Комиссия** с каждой брони
- **Подписка для владельцев** с расширенной аналитикой

---

<div align="center">

Сделано для тех, кто хочет играть, а не обзванивать администраторов 🏀⚽🎾

</div>
