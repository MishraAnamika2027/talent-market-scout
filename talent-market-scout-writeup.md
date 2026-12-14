# Talent Market Scout Agent — Technical Write-up

**Repository:** https://github.com/MishraAnamika2027/talent-market-scout

## 1. Architecture

Talent Market Scout is a React/Vite frontend backed by a FastAPI service. A request from the dashboard is sent to the backend, which runs a sequential LangGraph `StateGraph` with four stages:

1. **Planner:** Uses Google Gemini to convert the hiring request into focused research tasks.
2. **Researcher:** Uses Tavily Search to retrieve relevant web results and collect source titles, URLs, content, and relevance scores.
3. **Analyst:** Uses Gemini to interpret the collected evidence and identify market signals such as skills, compensation information, hiring trends, and sourcing insights.
4. **Reporter:** Uses Gemini to produce a readable Markdown market report with references and limitations.

The graph passes information between stages through shared workflow state. I chose separate nodes to keep planning, evidence collection, analysis, and report generation independently understandable and easier to debug. The frontend presents the result through a dashboard, charts, report history, and PDF export.

## 2. Human-in-the-loop

**Current status: a true LangGraph pause-and-resume interaction is not implemented yet.** The current UI collects role and hiring details before starting the workflow, so the user can provide context at intake. However, the graph does not yet pause mid-run with `interrupt()` and resume on the same thread using `Command(resume=...)` and a checkpointer. I am treating this as a known gap rather than describing the intake form as a full human-in-the-loop implementation.

The next implementation step is to detect ambiguous requests, pause with one to three targeted clarification questions, persist the graph state with a checkpointer, and resume the same run after the user answers.

## 3. Failure modes and limitations

- **Search relevance and coverage:** Tavily searches the public web rather than a dedicated job-postings API. Results can include duplicates, outdated pages, general articles, or postings that do not precisely match the requested role and location.
- **Compensation gaps:** Many public postings omit salary or mix hourly and annual figures. Any compensation insight therefore depends on the available evidence and should be treated cautiously when disclosure is limited.
- **LLM variability:** Gemini can summarize evidence inconsistently or infer a trend from a small sample. Source references and research limitations are included, but important claims—especially numerical claims—still need verification against the underlying sources.
- **External-service failures:** Tavily or Gemini requests can fail because of network issues, rate limits, quota limits, or invalid credentials. These failures can interrupt a research run.
- **Local persistence:** Research history, profile details, and preferences are stored in browser `localStorage`; they are not synchronized across devices and can be lost when browser data is cleared.

## 4. What's next

My priorities are to implement the missing interrupt/checkpointer/resume flow; add a dedicated jobs API such as Adzuna with deduplication and bounded retries; validate the final brief with Pydantic models and explicit confidence/evidence fields; and add automated tests for ambiguous requests, sparse results, missing salary data, large result sets, and API failures. I would also add two reproducible sample runs (one clear request and one ambiguous request), each containing the questions asked and final JSON and Markdown briefs.

The current version establishes the end-to-end research workflow and user interface. The next iteration will focus on stronger evidence quality, reliable structured output, and a complete human-in-the-loop interaction.
