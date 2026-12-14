
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import HiringRequirements
from app.agent.graph import app as research_graph


# Initialize FastAPI application
app = FastAPI(
    title="Talent Market Scout Agent",
    description="AI-powered talent market research platform",
    version="1.0.0"
)


# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Talent Market Scout Agent"
    }


# Backend health check
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Talent Market Scout Agent"
    }


# Validate recruiter requirements
@app.post("/api/research/validate")
async def validate_research(
    requirements: HiringRequirements
):
    return {
        "success": True,
        "message": "Hiring requirements validated successfully",
        "requirements": requirements.model_dump()
    }


# Execute complete AI research workflow
@app.post("/api/research/run")
def run_research(
    requirements: HiringRequirements
):
    try:
        # Convert recruiter requirements into agent state
        initial_state = requirements.model_dump()

        # Execute all four agents
        result = research_graph.invoke(initial_state)

        # Check for agent errors
        errors = result.get("errors", [])

        if errors:
            raise HTTPException(
                status_code=500,
                detail=errors
            )

        # Return complete research results
        return {
            "success": True,
            "message": "Market research completed successfully",
            "requirements": requirements.model_dump(),
            "research_plan": result.get("research_plan", []),
            "market_data": result.get("market_data", []),
            "analysis": result.get("analysis", {}),
            "final_report": result.get("final_report", "")
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Research workflow failed: {str(error)}"
        )
