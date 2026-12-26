# Docker. Лабораторная работа №2 — Dockerfile и сборка образов

Цель: научиться писать Dockerfile, понять слои образа, оптимизировать образы,
использовать `.dockerignore` и multi-stage сборку.

Состав каталога:

| Файл | Назначение |
|---|---|
| `app/app.py`, `app/requirements.txt` | Flask-приложение из задания 2.1 (`/` и `/health`, порт 5000) |
| `Dockerfile` | первый (простой) образ `myflask:v1` — задание 2.2 |
| `Dockerfile.optimized` | оптимизированный образ: `python:3.11-slim`, `--no-cache-dir`, непривилегированный пользователь — задание 2.3 |
| `.dockerignore` | исключения из контекста сборки — задание 2.4 |
| `go-app/` | Go-приложение и `Dockerfile` с multi-stage сборкой — задание 2.5 |

## Задание 2.1–2.4. Flask

Все команды выполняются из каталога `docker-labs/lab2` (там лежат Dockerfile и `app/`).

```bash
# простое приложение и первый образ
docker build -t myflask:v1 .
docker run -d --name flask-app -p 5000:5000 myflask:v1
curl http://localhost:5000
curl http://localhost:5000/health
docker logs flask-app
docker stop flask-app && docker rm flask-app

# оптимизированный образ
docker build -f Dockerfile.optimized -t myflask:optimized .
docker run -d --name flask-optimized -p 5001:5000 myflask:optimized
curl http://localhost:5001
docker images | grep myflask          # в PowerShell: docker images | Select-String myflask
```

Ожидаемые ответы:

```json
{"hostname":"...","message":"Hello from Docker!","python_version":"Python 3.11.x"}
{"status":"healthy"}
```

Что даёт оптимизация:

- `python:3.11-slim` вместо `python:3.11` — меньше базовый слой;
- `pip install --no-cache-dir` — не остаётся кэш pip;
- `requirements.txt` копируется до исходников — слой с зависимостями переиспользуется при изменении кода;
- контейнер работает от непривилегированного пользователя `appuser`;
- `.dockerignore` не отправляет в контекст `.git`, `venv`, `__pycache__`, `go-app` и другие лишние файлы.

## Задание 2.5. Multi-stage сборка (Go)

```bash
cd go-app
docker build -t mygo:multistage .
docker run -d --name go-app -p 8080:8080 mygo:multistage
curl http://localhost:8080/health     # {"status":"healthy"}
curl http://localhost:8080/            # JSON с приветствием и hostname
docker images mygo
docker stop go-app && docker rm go-app
```

Первый этап (`golang:1.21-alpine`) компилирует статический бинарник, второй (`alpine:3.18`)
содержит только бинарник, сертификаты и непривилегированного пользователя `appuser`.
В финальный образ не попадают компилятор Go, исходники и модули — образ существенно меньше.

`go.sum` пустой, потому что приложение использует только стандартную библиотеку; файл оставлен,
чтобы Dockerfile соответствовал методичке (`COPY go.mod go.sum ./`).
