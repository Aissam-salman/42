<<<<<<< Updated upstream
local:
  docker compose -f compose.dev.yaml up -d
  npm run dev
=======
COMPOSE_DEV := docker compose -f compose.dev.yaml
>>>>>>> Stashed changes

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

.PHONY: all install db local migration run-docker test clean fclean re
