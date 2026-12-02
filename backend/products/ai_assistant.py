"""Local LLM helpers (Ollama through LangChain).

The model is created lazily so the API keeps working - minus the AI
features - when Ollama is not installed or not running.
"""

from functools import lru_cache

from django.conf import settings
from django.core.cache import cache
from langchain_core.prompts import PromptTemplate

RECOMMEND_PROMPT = PromptTemplate.from_template(
    """You are an expert consumer-electronics advisor.
A shopper describes what they need:

"{request}"

Suggest exactly 5 concrete products (brand and exact model) that fit this need.
For each product write one line in the form:
- <Product name>: <one sentence explaining why it fits>

Plain text only, no markdown, no asterisks, no introduction or conclusion.
Answer in the same language as the shopper."""
)

DESCRIBE_PROMPT = PromptTemplate.from_template(
    """Write a short technical overview (3 to 4 sentences) of the product "{product}".
Mention its key specifications and who it is for.
Plain text only, no markdown, no asterisks, no bullet points. Answer in English."""
)

DESCRIPTION_CACHE_SECONDS = 60 * 60 * 24


class AIUnavailableError(RuntimeError):
    """Raised when the language model cannot be reached."""


@lru_cache(maxsize=1)
def _llm():
    from langchain_ollama import OllamaLLM

    return OllamaLLM(model=settings.OLLAMA_MODEL, base_url=settings.OLLAMA_BASE_URL, temperature=0.4)


def _run(prompt, **variables):
    try:
        return (prompt | _llm()).invoke(variables).strip()
    except Exception as exc:  # Connection refused, model not pulled, ...
        raise AIUnavailableError(str(exc)) from exc


def recommend_products(request_text):
    """Five product suggestions matching a free-text need."""
    return _run(RECOMMEND_PROMPT, request=request_text)


def describe_product(product_name):
    """Short technical description of a product, cached for a day."""
    key = "ai:describe:" + "".join(product_name.lower().split())[:200]
    description = cache.get(key)
    if description is None:
        description = _run(DESCRIBE_PROMPT, product=product_name)
        cache.set(key, description, DESCRIPTION_CACHE_SECONDS)
    return description
