
from typing import Literal
from pydantic import BaseModel, Field


class HiringRequirements(BaseModel):
    """
    Validates hiring requirements submitted
    by the recruiter.
    """

    job_title: str = Field(
        min_length=2,
        max_length=100,
        description="Target job title"
    )

    location: str = Field(
        min_length=2,
        max_length=100,
        description="Target hiring location"
    )

    experience: Literal[
        "0-2 years",
        "2-4 years",
        "4-7 years",
        "7-10 years",
        "10+ years"
    ]

    work_mode: Literal[
        "Remote",
        "Hybrid",
        "On-site"
    ]

    employment_type: Literal[
        "Full-time",
        "Part-time",
        "Contract",
        "Internship"
    ]

