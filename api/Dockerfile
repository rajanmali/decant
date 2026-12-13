FROM python:3.12-slim

# Copy the uv binary from its official image rather than installing it.
COPY --from=ghcr.io/astral-sh/uv:0.13.14 /uv /usr/local/bin/uv

WORKDIR /app

# Dependencies first: this layer is reused until pyproject.toml or uv.lock changes.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev

COPY app ./app
COPY alembic.ini ./
COPY migrations ./migrations
COPY data ./data

EXPOSE 8000
# Bring the database up to date, load the dataset and the demo account, then serve.
CMD ["sh", "-c", "uv run --no-sync alembic upgrade head && uv run --no-sync python -m app.importer && uv run --no-sync python -m app.demo && exec uv run --no-sync uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"]
