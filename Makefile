# 共通のターゲット(training-pfe-workshop の開発環境ガイド 3.4)。
# CI(GitHub Actions と Tekton)も、このターゲットを呼ぶだけにする。
SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

APP_NAME := loan-portal-service

# イメージの push 先(例: docker.io/<namespace>)。空のときは push せず、ローカルの Docker にだけ作る
REGISTRY ?=
IMAGE_TAG ?= sha-$(shell git rev-parse --short HEAD 2>/dev/null || echo dev)
IMAGE ?= $(if $(REGISTRY),$(REGISTRY)/)$(APP_NAME):$(IMAGE_TAG)
# versions.env の NODE_VERSION(イメージのベース)
NODE_VERSION := 26.14.0

COMPOSE := docker compose
export NEXT_TELEMETRY_DISABLED := 1

##@ ビルドとテスト

.PHONY: help
help: ## ターゲットの一覧を表示する
	@awk 'BEGIN {FS = ":.*##"} /^[a-zA-Z0-9_-]+:.*##/ { printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2 } /^##@/ { printf "\n%s\n", substr($$0, 5) }' $(MAKEFILE_LIST)

# package-lock.json のとおりに依存パッケージを入れる。lockfile が変わったときだけ入れ直す
node_modules/.package-lock.json: package.json package-lock.json
	npm ci

.PHONY: install
install: node_modules/.package-lock.json ## 依存パッケージを入れる(npm ci)

.PHONY: build
build: install ## ビルド(next build)
	npm run build

.PHONY: test
test: install ## 単体テスト(Vitest)
	npm test

.PHONY: lint
lint: install ## 静的解析と型のチェック(ESLint、tsc)
	npm run lint
	npm run typecheck

.PHONY: fmt
fmt: install ## 自動で直せる指摘を直す(eslint --fix)
	npm run lint:fix

.PHONY: run
run: install ## アプリを開発モードで起動する(http://localhost:3000、ホットリロードあり)
	npm run dev

.PHONY: image
image: ## コンテナイメージを作る(Dockerfile)。REGISTRY を指定すると push する
	docker buildx build --build-arg NODE_VERSION=$(NODE_VERSION) -t $(IMAGE) \
	  $(if $(strip $(REGISTRY)),--push,--load) .

.PHONY: clean
clean: ## ビルドの成果物と依存パッケージを消す
	rm -rf .next node_modules coverage

##@ 依存サービス(compose.yaml)

.PHONY: deps-up
deps-up: ## 依存サービス(バックエンドの模擬)を起動する
	$(COMPOSE) up -d --wait

.PHONY: deps-down
deps-down: ## 依存サービスを停止する
	$(COMPOSE) down -v

.PHONY: deps-ps
deps-ps: ## 依存サービスの状態を表示する
	$(COMPOSE) ps

.PHONY: deps-logs
deps-logs: ## 依存サービスのログを表示する(Ctrl+C で終了)
	$(COMPOSE) logs -f
