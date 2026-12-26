# Docker. Лабораторная работа №1 — введение и базовые команды

Цель: установить Docker, разобраться с образами и контейнерами, освоить базовые команды,
проброс портов и очистку.

## Установка (если Docker ещё не установлен)

Ubuntu/Debian:

```bash
sudo apt update
sudo apt install docker.io docker-compose-plugin
sudo usermod -aG docker $USER
# выйти из системы и войти снова
```

Windows/macOS: установить Docker Desktop и перезапустить терминал.

Проверка:

```bash
docker --version
docker compose version
docker run --rm hello-world
```

## Команды по заданиям

### 1.2. Работа с образами

```bash
docker pull ubuntu:22.04
docker pull nginx:latest
docker pull python:3.11-slim
docker pull redis:alpine

docker images
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
docker history ubuntu:22.04
docker rmi redis:alpine
```

### 1.3. Запуск и управление контейнерами

```bash
# интерактивный контейнер
docker run -it --rm ubuntu:22.04 bash
# внутри: cat /etc/os-release ; whoami ; exit

docker run -d --name my-nginx -p 8080:80 nginx:latest
docker ps
docker logs my-nginx
docker exec -it my-nginx bash        # для nginx подойдёт и sh
docker stop my-nginx
docker start my-nginx
docker restart my-nginx
```

### 1.4. Проброс портов

```bash
curl http://localhost:8080
docker run -d --name nginx2 -p 8081:80 nginx:latest
curl http://localhost:8081
docker port my-nginx
```

### 1.5. Очистка

```bash
docker stop my-nginx nginx2
docker rm my-nginx nginx2
docker rm -f $(docker ps -aq)        # ОСТОРОЖНО: удаляет все контейнеры
docker image prune -a                # ОСТОРОЖНО: удаляет все неиспользуемые образы
```

## Автоматический прогон

В каталоге есть скрипт [`run-lab1.sh`](run-lab1.sh), который выполняет задания 1.1–1.4 и
безопасную очистку **только ресурсов этой лабораторной** (`my-nginx`, `nginx2` и скачанные образы).
В отличие от последних команд методички он не удаляет чужие контейнеры и образы.

```bash
chmod +x docker-labs/lab1/run-lab1.sh
bash docker-labs/lab1/run-lab1.sh
```

Скрипт рассчитан на bash (Linux, macOS, WSL или Git Bash). Порты `8080` и `8081` должны быть свободны.

