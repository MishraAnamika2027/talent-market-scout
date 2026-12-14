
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


def reporter_node(state: AgentState) -> dict:
    """
    Generate a professional hiring-market report using
    the research findings and market analysis.
    """

    analysis = state.get("analysis", {})
    market_data = state.get("market_data", [])

    if not analysis:
        return {
            "errors": ["No market analysis available for report generation."]
        }

    prompt = f"""
You are a professional hiring-market research report writer.

Create a detailed, well-structured hiring-market research report
using ONLY the information provided below.

RECRUITER REQUIREMENTS:
- Job Title: {state.get('job_title', 'Not specified')}
- Location: {state.get('location', 'Not specified')}
- Experience: {state.get('experience', 'Not specified')}
- Work Mode: {state.get('work_mode', 'Not specified')}
- Employment Type: {state.get('employment_type', 'Not specified')}

MARKET ANALYSIS:
{analysis}

RESEARCH SOURCES:
{market_data}

REPORT STRUCTURE:

# Hiring Market Research Report

## 1. Executive Summary
## 2. Recruiter Requirements
## 3. Hiring Market Trends
## 4. Salary and Compensation Insights
## 5. In-Demand Technical Skills
## 6. Talent Availability
## 7. Key Hiring Locations
## 8. Competitor Hiring Insights
## 9. Recommended Sourcing Channels
## 10. Recruitment Strategy and Recommendations
## 11. Research Gaps and Limitations
## 12. References

IMPORTANT RULES:
- Do not invent statistics, salary figures, or company information.
- Use "Insufficient data" where evidence is unavailable.
- Distinguish research evidence from recommendations.
- Include source URLs in the references section.
- Make the report professional, readable, and useful to recruiters.
- Do not claim that illustrative or unsupported information is verified.

Return the complete report in Markdown format.
"""

    try:
        response = llm.invoke(prompt)

        content = response.content

        if isinstance(content, str):
            report = content
        elif isinstance(content, list):
            report = "\n".join(
                block["text"]
                if isinstance(block, dict) and "text" in block
                else str(block)
                for block in content
            )
        else:
            report = str(content)

        report = report.strip()

        if not report:
            return {
                "errors": ["Gemini returned an empty report."]
            }

        return {
            "final_report": report
        }

    except Exception as error:
        return {
            "errors": [
                f"Report generation failed: {str(error)}"
            ]
        }
