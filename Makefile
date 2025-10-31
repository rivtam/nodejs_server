export APP := $(shell basename $(abspath $(dir $(lastword $(MAKEFILE_LIST)))))
ENV ?= staging
REGISTRY = registry.$(ENV).wizzitdigital.com
VERSION=$(shell cat package.json | grep version | sed -e 's/.*"version": "\(.*\)",/\1/')
include ./.env
default: build

deps:
	./scripts/clone-deps.sh

build:
	docker compose build prod

test:
	docker compose build dev
	docker compose run --rm dev npm run test

dev:
	docker compose build dev
	docker compose up dev

prod: deps
	docker compose build prod
	$(MAKE) push ENV=wizzitpay

staging: deps
	docker compose build prod
	$(MAKE) push 

stop:
	docker compose down

logs:
	docker compose logs --tail 500 -f

cleanup:
	docker compose down --volumes

.PHONY: build test dev

setup-kakfa:
	make -C kafka_dev setup deploy

.PHONY: setup-kakfa

migrate:
	docker compose run --rm $(ENV)  npm run migrate

push: push-$(ENV)

push-$(ENV):
	# PUSH $(APP) TO $(REGISTRY)
	docker tag $(APP):latest $(REGISTRY)/$(APP):$(VERSION)
	docker push $(REGISTRY)/$(APP):$(VERSION)


.PHONY: push push-$(ENV)
