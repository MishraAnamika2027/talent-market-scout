
from langgraph.graph import StateGraph, END

from app.agent.state import AgentState
from app.agent.planner import create_research_plan
from app.agent.researcher import research_node
from app.agent.analyst import analyst_node
from app.agent.reporter import reporter_node


def planner_node(state: AgentState):
    return create_research_plan(state)


# Create workflow
workflow = StateGraph(AgentState)

# Register all four agents
workflow.add_node("planner", planner_node)
workflow.add_node("researcher", research_node)
workflow.add_node("analyst", analyst_node)
workflow.add_node("reporter", reporter_node)

# Define execution sequence
workflow.set_entry_point("planner")

workflow.add_edge("planner", "researcher")
workflow.add_edge("researcher", "analyst")
workflow.add_edge("analyst", "reporter")
workflow.add_edge("reporter", END)

# Compile workflow
app = workflow.compile()
