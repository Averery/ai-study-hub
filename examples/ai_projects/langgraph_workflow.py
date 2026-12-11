from __future__ import annotations

# Optional project environment: LangGraph 1.x. Lock a concrete release before deployment.
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import interrupt


class State(TypedDict, total=False):
    query: str
    evidence: list[str]
    draft: str
    approved: bool


def research(state: State):
    return {'evidence':['fixture: replace with tenant-scoped retrieval adapter']}


def write(state: State):
    return {'draft':'\n'.join(state['evidence'])}


def review(state: State):
    decision = interrupt({'draft':state['draft'],'question':'Approve delivery?'})
    return {'approved':decision is True}


def build_graph():
    graph = StateGraph(State)
    graph.add_node('research', research)
    graph.add_node('write', write)
    graph.add_node('review', review)
    graph.add_edge(START, 'research')
    graph.add_edge('research', 'write')
    graph.add_edge('write', 'review')
    graph.add_edge('review', END)
    # InMemorySaver only for local learning. Use a persistent checkpointer for restart recovery.
    return graph.compile(checkpointer=InMemorySaver())
