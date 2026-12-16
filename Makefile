COMPOSE_DEV := docker compose -f compose.dev.yaml

local:
	docker compose -f compose.dev.yaml up -d
	npm run dev

all: local

install: node_modules apps/backend/.env apps/frontend/.env

node_modules: package-lock.json
	npm ci
	touch node_modules

# Created only when missing, so a local config is never overwritten
apps/backend/.env: | node_modules
	cp apps/backend/.env.example $@
	cd apps/backend && node ace generate:key

apps/frontend/.env:
	cp apps/frontend/.env.example $@
db:
	$(COMPOSE_DEV) up -d --wait

local: install db
	npm run dev

migration: install db
	cd apps/backend && node ace migration:run

# The whole app in Docker, one command: creates the missing .env files, then builds and starts.
# Only needs Docker and make (no Node on the host). An existing config is kept.
prod:
	@test -f .env || cp .env.example .env
	@test -f apps/backend/.env || cp apps/backend/.env.example apps/backend/.env
	docker compose build
	@grep -q '^APP_KEY=.' apps/backend/.env || docker compose run --rm --no-deps \
		-v "$(CURDIR)/apps/backend/.env:/app/apps/backend/build/.env" \
		backend node ace generate:key --force
	docker compose up -d

run-docker-full:
	docker compose up -d

test:
	npm run test

deploy:
	npm run test

clean:
	$(COMPOSE_DEV) down
	rm -rf .turbo apps/*/.turbo apps/*/build apps/*/dist

# Also wipes the dev database volume and the installed dependencies
fclean: clean
	$(COMPOSE_DEV) down -v
	rm -rf node_modules apps/*/node_modules

re: fclean all

.PHONY: all install db local migration prod run-docker-full test clean fclean re
