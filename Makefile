# 共通のターゲット(training-pfe-workshop の開発環境ガイド 3.4)。
# CI(GitHub Actions と Tekton)も、このターゲットを呼ぶだけにする。
SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

APP_NAME := loan-portal-service

# イメージの push 先(例: docker.io/<namespace>)。空のときは push せず、ローカルの Docker にだけ作る
REGISTRY ?=
IMAGE_TAG ?= sha-$(shell git rev-parse --short HEAD 2>/dev/null || echo dev)
# このコミットの時刻。イメージのラベルに入れる(DORA メトリクスの「変更のリードタイム」で、デプロイまでの時間を測るため。Ch9)
COMMITTED_AT := $(shell git log -1 --format=%cI 2>/dev/null)
# タグ v1.2.3 を付けたコミットでは 1.2.3。make release-image で、このコミットのイメージ(IMAGE_TAG)に追加するタグ
RELEASE_TAG := $(patsubst v%,%,$(shell git describe --tags --exact-match --match 'v[0-9]*.[0-9]*.[0-9]*' 2>/dev/null))
# crane(イメージにタグを追加する)。バージョンは training-pfe-workshop の versions.env に合わせる
CRANE_VERSION := v0.22.1
CRANE := $(CURDIR)/bin/crane-$(CRANE_VERSION)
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
	FLAGD_HOST=localhost npm run dev

.PHONY: image
image: ## コンテナイメージを作る(Dockerfile)。REGISTRY を指定すると push する
	docker buildx build --build-arg NODE_VERSION=$(NODE_VERSION) --label platform.example.com/committed-at=$(COMMITTED_AT) -t $(IMAGE) \
	  $(if $(strip $(REGISTRY)),--push,--load) .

##@ リリース

.PHONY: release-image
release-image: $(CRANE) ## このコミットのイメージ(sha-<短い SHA>)にバージョンのタグを追加する。作り直さない(タグ v1.2.3 のコミットで、REGISTRY を指定する)
	@test -n "$(REGISTRY)" || { echo "REGISTRY=<push 先>(例: docker.io/<namespace>)を指定してください" >&2; exit 1; }
	@test -n "$(RELEASE_TAG)" || { echo "タグ v<x.y.z> を付けたコミットで実行してください" >&2; exit 1; }
	$(CRANE) tag $(REGISTRY)/$(APP_NAME):$(IMAGE_TAG) $(RELEASE_TAG)

.PHONY: print-version
print-version: ## このコミットのイメージのタグを表示する(タグ v1.2.3 のコミットでは 1.2.3)。CI が環境の更新に使う
	@echo $(or $(RELEASE_TAG),$(IMAGE_TAG))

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

$(CRANE):
	mkdir -p $(dir $@)
	arch=$$(uname -m | sed -e 's/aarch64/arm64/'); \
	  curl -fsSL "https://github.com/google/go-containerregistry/releases/download/$(CRANE_VERSION)/go-containerregistry_$$(uname -s)_$$arch.tar.gz" \
	  | tar -xz -C $(dir $@) crane
	mv $(dir $@)crane $@
