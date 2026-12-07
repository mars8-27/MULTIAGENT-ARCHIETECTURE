.PHONY: setup migrate test run-backend run-frontend docker-up

setup:
	cp -n .env.example .env || true
	cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

migrate:
	cd backend && python3 -m migrations.migrate

test:
	cd backend && PYTHONPATH=. python3 -m unittest discover -s tests -v

run-backend:
	cd backend && uvicorn app.main:app --reload --port 8000

run-frontend:
	cd frontend && npm install && npm run dev

docker-up:
	docker compose up --build
