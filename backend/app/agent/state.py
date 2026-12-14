
from typing import TypedDict


class AgentState(TypedDict, total=False):

    # Recruiter requirements
    job_title: str
    location: str
    experience: str
    work_mode: str
    employment_type: str

    # Research planning
    research_plan: list[str]

    # Collected market information
    market_data: list[dict]

    # Research analysis
    analysis: dict

    # Final generated report
    final_report: str

    # Error tracking
    errors: list[str]
