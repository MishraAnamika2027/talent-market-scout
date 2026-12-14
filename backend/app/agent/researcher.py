
import os
from pathlib import Path

from dotenv import load_dotenv
from tavily import TavilyClient

from app.agent.state import AgentState


# Load backend/.env regardless of the terminal's working directory.
ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")


def research_node(state: AgentState) -> dict:
    """
    Search the web for each task in the research plan.
    Store the results in the market_data field of AgentState.
    """

    if not TAVILY_API_KEY:
        return {
            "errors": ["TAVILY_API_KEY is missing from backend/.env"]
        }

    research_plan = state.get("research_plan", [])

    if not research_plan:
        return {
            "errors": ["No research plan found. Run the planner first."]
        }

    client = TavilyClient(api_key=TAVILY_API_KEY)

    job_title = state.get("job_title", "the specified role")
    location = state.get("location", "India")
    experience = state.get("experience", "")

    market_data = []
    errors = []

    # Limit searches to five planned research tasks.
    for task in research_plan[:5]:

        query = (
            f"{task} for {job_title} hiring in {location}. "
            f"Experience level: {experience}. "
            "Focus on recent and reliable information."
        )

        try:
            response = client.search(
                query=query,
                search_depth="basic",
                max_results=3,
                include_answer=False
            )

            for result in response.get("results", []):
                market_data.append({
                    "research_task": task,
                    "query": query,
                    "title": result.get("title", ""),
                    "url": result.get("url", ""),
                    "content": result.get("content", ""),
                    "score": result.get("score", 0)
                })

        except Exception as error:
            errors.append(
                f"Research failed for task '{task}': {str(error)}"
            )

    return {
        "market_data": market_data,
        "errors": errors
    }
