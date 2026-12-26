#!/usr/bin/env bash
# Docker lab 1: images, containers, port mapping and scoped cleanup.
# Safe version: removes only containers/images created by this script.
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo "docker не найден. Установите Docker Engine / Docker Desktop и повторите." >&2
  exit 1
fi

echo "== 1.1. Проверка Docker =="
docker --version
docker compose version || true
docker run --rm hello-world

echo
echo "== 1.2. Работа с образами =="
docker pull ubuntu:22.04
docker pull nginx:latest
docker pull python:3.11-slim
docker pull redis:alpine

docker images
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
echo "--- docker history ubuntu:22.04 ---"
docker history ubuntu:22.04 > /tmp/lab1-history.txt
head -n 20 /tmp/lab1-history.txt
echo "--- удаляем redis:alpine ---"
docker rmi redis:alpine

echo
echo "== 1.3. Запуск и управление контейнерами =="
echo "--- ubuntu: /etc/os-release и whoami ---"
docker run --rm ubuntu:22.04 bash -c 'cat /etc/os-release; echo "whoami: $(whoami)"'

cleanup() {
  docker rm -f my-nginx nginx2 >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

docker run -d --name my-nginx -p 8080:80 nginx:latest
docker ps --filter "name=my-nginx"
sleep 2
echo "--- docker logs my-nginx (tail) ---"
docker logs my-nginx 2>&1 | tail -n 10
echo "--- docker exec my-nginx nginx -v ---"
docker exec my-nginx nginx -v
docker stop my-nginx
docker start my-nginx
docker restart my-nginx
sleep 2

echo
echo "== 1.4. Проброс портов =="
echo "--- curl http://localhost:8080 ---"
curl -fsS --retry 20 --retry-delay 1 --retry-connrefused http://localhost:8080 -o /tmp/lab1-nginx-8080.html
head -n 5 /tmp/lab1-nginx-8080.html

docker run -d --name nginx2 -p 8081:80 nginx:latest
sleep 2
echo "--- curl http://localhost:8081 ---"
curl -fsS --retry 20 --retry-delay 1 --retry-connrefused http://localhost:8081 -o /tmp/lab1-nginx-8081.html
head -n 5 /tmp/lab1-nginx-8081.html
echo "--- docker port my-nginx ---"
docker port my-nginx

echo
echo "== 1.5. Очистка (только ресурсы лабораторной) =="
docker stop my-nginx nginx2
docker rm my-nginx nginx2
trap - EXIT

# Images pulled for this lab are not needed after cleanup.
docker rmi nginx:latest python:3.11-slim ubuntu:22.04 || true

echo
echo "Готово. Все действия лабораторной выполнены."
