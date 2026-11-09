# Transcendance     Alice, Tim, Leo et Aissam

## required 
- Node.js ≥ 24.x
- npm ≥ 11.x
- docker & docker compose

## getting started 

To run backend and the frontend at the same time : 
```
git clone https://github.com/AliceTh0rel/Transcendence
cd Transcendence
npm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
cd apps/backend
node ace generate:key
node ace migration:run
cd ../..
npm run dev
```

## Stack

frontend: reactjs, react router, tuyau/core, zustand
backend: adonisjs mode api
database: postgresql
Devops: docker, github action and vps server
