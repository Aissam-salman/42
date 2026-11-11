local:
  docker compose -f compose.dev.yaml up -d
  npm run dev

run-docker:
  docker compose up -d

test:
  npm run test

deploy:
