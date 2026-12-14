
import json
from pathlib import Path

from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

from app.agent.state import AgentState


# Load backend/.env
ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)


# Initialize Gemini
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    temperature=0
)


def analyst_node(state: AgentState) -> dict:
    """
    Analyze collected hiring-market research using Gemini.
    Return structured market insights and chart data.
    """

    market_data = state.get("market_data", [])

    if not market_data:
        return {
            "errors": ["No market research data available for analysis."]
        }

    # Prepare research information for Gemini
    research_text = ""

    for index, item in enumerate(market_data, start=1):
        research_text += (
            f"\nResearch Result {index}:\n"
            f"Task: {item.get('research_task', '')}\n"
            f"Title: {item.get('title', '')}\n"
            f"URL: {item.get('url', '')}\n"
            f"Content: {item.get('content', '')}\n"
        )

    # Limit input size to control token usage
    research_text = research_text[:25000]

    prompt = f"""
You are an expert hiring market analyst.

Analyze the following web research for a recruiter.

Recruiter Requirements:
- Job Title: {state.get('job_title', 'Not specified')}
- Location: {state.get('location', 'Not specified')}
- Experience: {state.get('experience', 'Not specified')}
- Work Mode: {state.get('work_mode', 'Not specified')}
- Employment Type: {state.get('employment_type', 'Not specified')}

Collected Research:
{research_text}

Your tasks:
1. Identify important hiring-market trends.
2. Summarize salary and compensation information.
3. Identify important technical skills and their demand.
4. Assess talent availability.
5. Identify relevant hiring locations and sourcing channels.
6. Highlight competitor hiring patterns where evidence exists.
7. Identify research gaps and limitations.
8. Extract numerical data for dashboard charts wherever reliable evidence exists.

Important rules:
- Use only information supported by the provided research.
- Never invent salary figures, statistics, percentages or hiring numbers.
- Every numerical chart value must be supported by a source URL.
- If a numerical value is unavailable, use null or an empty array.
- Do not convert qualitative statements into numerical values.
- Do not mix different measurement units in the same chart.
- For salary values, normalize INR amounts to annual numbers
  only when the source clearly provides enough information.
- Preserve the salary currency and period.
- Skill demand must contain an explicitly reported count or percentage.
- Hiring trends must contain an explicitly reported numerical metric.
- Clearly distinguish evidence from interpretation.
- Include source URLs with relevant insights wherever possible.

Return ONLY valid JSON in this structure:

{{
    "executive_summary": "Short overall summary",

    "market_trends": [
        "Trend 1",
        "Trend 2"
    ],

    "salary_insights": [
        "Salary finding 1"
    ],

    "in_demand_skills": [
        "Skill 1",
        "Skill 2"
    ],

    "talent_availability": "Assessment of talent availability",

    "hiring_locations": [
        "Location 1",
        "Location 2"
    ],

    "sourcing_channels": [
        "Channel 1",
        "Channel 2"
    ],

    "competitor_insights": [
        "Competitor finding 1"
    ],

    "research_gaps": [
        "Gap 1",
        "Gap 2"
    ],

    "sources": [
        {{
            "title": "Source title",
            "url": "Source URL"
        }}
    ],

    "chart_data": {{

        "salary_comparison": [
            {{
                "label": "Entry-level Software Engineer",
                "min_salary": 300000,
                "max_salary": 600000,
                "currency": "INR",
                "period": "annual",
                "source_url": "Source URL"
            }}
        ],

        "skill_demand": [
            {{
                "skill": "Python",
                "value": 65,
                "unit": "percent",
                "source_url": "Source URL"
            }}
        ],

        "hiring_trends": [
            {{
                "label": "2025",
                "value": 120,
                "unit": "job_postings",
                "source_url": "Source URL"
            }}
        ]
    }}
}}

For chart_data:
- The examples above only demonstrate the JSON structure.
- Do not copy example values into your response.
- Return only values actually supported by the research.
- Use an empty array when no reliable numerical data exists.
"""

    try:
        response = llm.invoke(prompt)

        # Normalize Gemini response content
        content = response.content

        if isinstance(content, str):
            response_text = content

        elif isinstance(content, list):
            response_text = "\n".join(
                block["text"]
                if isinstance(block, dict) and "text" in block
                else str(block)
                for block in content
            )

        else:
            response_text = str(content)

        # Remove Markdown code fences
        response_text = response_text.strip()

        if response_text.startswith("```"):
            response_text = response_text.replace("```json", "", 1)
            response_text = response_text.replace("```", "")
            response_text = response_text.strip()

        # Convert JSON into Python dictionary
        analysis = json.loads(response_text)

        # Ensure chart_data always exists
        if not isinstance(analysis.get("chart_data"), dict):
            analysis["chart_data"] = {}

        chart_data = analysis["chart_data"]

        # Ensure all chart collections are lists
        chart_data.setdefault("salary_comparison", [])
        chart_data.setdefault("skill_demand", [])
        chart_data.setdefault("hiring_trends", [])

        for key in [
            "salary_comparison",
            "skill_demand",
            "hiring_trends"
        ]:
            if not isinstance(chart_data[key], list):
                chart_data[key] = []

        return {
            "analysis": analysis
        }

    except json.JSONDecodeError as error:
        return {
            "errors": [
                f"Gemini returned invalid JSON for market analysis: {str(error)}"
            ]
        }

    except Exception as error:
        return {
            "errors": [
                f"Market analysis failed: {str(error)}"
            ]
        }
