FROM python:3.12-slim

# Copy the uv binary from its official image rather than installing it.
COPY --from=ghcr.io/astral-sh/uv:0.13.14 /uv /usr/local/bin/uv

WORKDIR /app

# Dependencies first: this layer is reused until pyproject.toml or uv.lock changes.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev

COPY app ./app

EXPOSE 8000
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
