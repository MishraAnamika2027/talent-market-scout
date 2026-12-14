
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from app.agent.state import AgentState

# Load environment variables
load_dotenv()

# Initialize Gemini
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    temperature=0
)


def create_research_plan(state: AgentState) -> dict:
    """Generate a hiring market research plan."""

    prompt = f"""
    You are an expert recruitment market researcher.

    Create a research plan for the following hiring requirements:

    Job Title: {state['job_title']}
    Location: {state['location']}
    Experience: {state['experience']}
    Work Mode: {state['work_mode']}
    Employment Type: {state['employment_type']}

    Generate 5 specific research steps.
    Return each step on a separate line.
    """

    try:
        response = llm.invoke(prompt)

        # Handle Gemini response content
        content = response.content

        if isinstance(content, str):
            response_text = content

        elif isinstance(content, list):
            response_text = "\n".join(
                block["text"] if isinstance(block, dict) and "text" in block
                else str(block)
                for block in content
            )

        else:
            response_text = str(content)

        # Convert response into a list of research steps
        plan = [
            step.strip()
            for step in response_text.split("\n")
            if step.strip()
        ]

        return {"research_plan": plan}

    except Exception as e:
        return {"errors": [str(e)]}
