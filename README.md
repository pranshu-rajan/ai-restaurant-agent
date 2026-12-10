# Restaurant LangGraph Agent

[![Python 3.12+](https://img.shields.io/badge/Python-3.12+-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org)
[![Package Manager: uv](https://img.shields.io/badge/uv-managed-DE5FE9?style=flat-square)](https://github.com/astral-sh/uv)
[![LangGraph](https://img.shields.io/badge/LangGraph-StateGraph-1C3C3C?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)

A production-style stateful agent managing a multi-stage restaurant order lifecycle using **LangGraph**. Demonstrates cyclic state machines, conditional routing, inventory validation, retry budgets, and conversational error recovery.

## Architecture

```text
[User Input] --> [LLM Brain] --> [Order Confirm]
                      ^                 |
                      |                 v
                [Serve to Table] <-- [Cook in Kitchen]
                      |
                      v
                    [END]
```

- **State Schema (`TypedDict`)**: Tracks conversation messages, order details, stock availability, retry counters (`order_retries`, `cook_retries`, `serve_retries`), and stage status.
- **Resilient Fallbacks**: Handles out-of-stock dishes (e.g. `pasta = 0`), partial availability, and stochastic kitchen/serving failures with bounded retries.

## Project Structure

```text
restaurant-langgraph-agent/
├── .github/workflows/ci.yml
├── src/restaurant_agent/
│   ├── __init__.py
│   └── agent.py          # LangGraph StateGraph, nodes, and CLI runner
├── tests/
│   └── test_agent.py     # Offline unit tests for menu matching and state
├── prompt.md             # System prompt and boundary conditions
├── test_scenarios.py     # End-to-end scripted scenario suite
├── pyproject.toml
├── .env.example
└── LICENSE
```

## Quickstart

```bash
cp .env.example .env
# Add your GROQ_API_KEY to .env

uv sync
uv run restaurant-agent
```

Run the scripted scenario suite (requires `GROQ_API_KEY`):

```bash
uv run python test_scenarios.py
```

## Testing

```bash
uv sync --dev
uv run ruff check .
uv run pytest
```
