# Copyright (c) Microsoft. All rights reserved.

"""Pre-flight check for the workshop (Python).

Runs every claw step *headlessly* (no terminal UI) against your Microsoft Foundry project and checks that
the building blocks each part relies on actually work: auth + model deployment, custom tools, web search,
file access, approvals, file + Foundry memory, skills, shell, CodeAct, background agents, and the Part 4
agent factory. Tool approval requests are auto-approved and printed, so nothing waits for input.

Agents are built from the step modules' own instructions, tools, and helper functions, so this exercises
the same code the interactive samples run. It works in a temporary directory, so file memory and any files
the agent writes don't land in the repo.

Usage (from the python/ folder, after `uv sync` and scripts/provision.*):
    uv run preflight.py              # all steps
    uv run preflight.py --step 3     # one step
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import os
import sys
import tempfile
import time
import warnings
from collections.abc import Awaitable, Callable
from contextlib import AsyncExitStack
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from agent_framework import (
    AgentModeProvider,
    FileAccessProvider,
    FileSystemAgentFileStore,
    Message,
    create_harness_agent,
    set_agent_mode,
)
from agent_framework.foundry import FoundryChatClient
from azure.identity import AzureCliCredential
from dotenv import load_dotenv

_HERE = Path(__file__).resolve().parent
_CLAW_DIR = _HERE / "build_your_own_claw"
sys.path.insert(0, str(_CLAW_DIR))
sys.path.insert(0, str(_CLAW_DIR / "claw_step04_production_ready"))

# Windows consoles default to cp1252, which can't print the ✅/👤 markers.
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors="replace")


@dataclass
class TurnResult:
    text: str
    tools: list[str] = field(default_factory=list)
    approvals: list[str] = field(default_factory=list)
    seconds: float = 0.0


@dataclass
class Check:
    step: str
    name: str
    passed: bool
    detail: str


CHECKS: list[Check] = []


def check(step: str, name: str, passed: bool, detail: str = "") -> None:
    CHECKS.append(Check(step, name, passed, detail))
    print(f"    {'✅' if passed else '❌'} {name}{(' — ' + detail) if detail else ''}")


async def ask(agent: Any, session: Any, prompt: str, *, max_rounds: int = 8) -> TurnResult:
    """Send one prompt and stream it to completion (like the console), auto-approving tool approval requests."""
    print(f"\n  👤 {prompt}")
    started = time.perf_counter()
    messages: list[Message] = [Message(role="user", contents=[prompt])]
    result = TurnResult(text="")
    for _ in range(max_rounds):
        stream = agent.run(messages, stream=True, session=session)
        pending = []
        async for update in stream:
            for content in update.contents or []:
                if content.type == "function_call" and content.name:
                    result.tools.append(content.name)
                elif content.type == "function_approval_request":
                    pending.append(content)
        response = await stream.get_final_response()
        if response.text:
            result.text = response.text
        if not pending:
            break
        for request in pending:
            call = request.function_call
            result.approvals.append(call.name)
            print(f"  🔐 auto-approve {call.name}({str(call.arguments)[:120]})")
        messages = [Message(role="user", contents=[r.to_function_approval_response(approved=True) for r in pending])]
    result.seconds = time.perf_counter() - started
    tools = ", ".join(dict.fromkeys(result.tools)) or "(none)"
    print(f"  🛠️  tools: {tools}")
    preview = " ".join(result.text.split())
    print(f"  🤖 {preview[:400]}{'…' if len(preview) > 400 else ''}  [{result.seconds:.1f}s]")
    return result


def used(result: TurnResult, *fragments: str) -> bool:
    names = [n.lower() for n in result.tools + result.approvals]
    return any(f in n for n in names for f in fragments)


def execute_mode(agent: Any, session: Any) -> None:
    """Switch the session to execute mode, exactly like typing `/mode execute` in the console."""
    provider = next(p for p in agent.context_providers if isinstance(p, AgentModeProvider))
    set_agent_mode(session, "execute", source_id=provider.source_id, available_modes=provider.available_modes)


async def step1(client: FoundryChatClient) -> None:
    import claw_step01_meet_your_claw as s1

    agent = create_harness_agent(client=client, agent_instructions=s1.FINANCE_INSTRUCTIONS, tools=s1.get_stock_price)
    session = agent.create_session()
    execute_mode(agent, session)

    r = await ask(agent, session, "What's the price of MSFT?")
    check("1", "custom tool get_stock_price", used(r, "get_stock_price") and "462.97" in r.text, f"tools={sorted(set(r.tools))}")
    r = await ask(agent, session, "Any recent news on NVDA? Two short bullet points with sources.")
    check("1", "hosted web search answers with news", len(r.text) > 40, f"{len(r.text)} chars")
    r = await ask(agent, session, "Add MSFT, NVDA and SPY to my watch list.")
    check("1", "file memory (watchlist.md)", used(r, "memory"), f"tools={sorted(set(r.tools))}")


async def step2(client: FoundryChatClient) -> None:
    import claw_step02_working_with_data as s2

    async with AsyncExitStack() as stack:
        context_providers: list[Any] = []
        foundry_memory = await s2._maybe_enable_foundry_memory(stack)
        if foundry_memory is not None:
            context_providers.append(foundry_memory)

        agent = create_harness_agent(
            client=client,
            agent_instructions=s2.FINANCE_INSTRUCTIONS,
            tools=[s2.get_stock_price, s2.place_trade],
            file_access_store=FileSystemAgentFileStore(str(s2._WORKING_DIR)),
            auto_approval_rules=[FileAccessProvider.read_only_tools_auto_approval_rule],
            context_providers=context_providers or None,
            mode_provider=AgentModeProvider(default_mode="execute"),
        )
        session = agent.create_session()

        r = await ask(agent, session, "What's in my portfolio? Just list the tickers and share counts.")
        check("2", "file access reads portfolio.csv (auto-approved)", used(r, "file_access") and "MSFT" in r.text.upper())
        r = await ask(agent, session, "Buy 10 shares of MSFT.")
        check("2", "place_trade gated by approval", "place_trade" in r.approvals, f"approvals={r.approvals}")
        check("2", "approved trade executes", "TRADE-" in r.text or "confirmation" in r.text.lower())
        r = await ask(agent, session, "I'm a conservative investor saving for a house in two years.")
        check("2", "Foundry memory provider active", foundry_memory is not None, "set FOUNDRY_MEMORY_STORE + FOUNDRY_EMBEDDING_MODEL")
        if foundry_memory is not None:
            # Foundry processes memory updates in the background, so a new fact can take a minute or two to become
            # searchable. Ask from a fresh session every 20 s for up to 3 minutes before failing.
            recalled = False
            deadline = time.monotonic() + 180
            while not recalled and time.monotonic() < deadline:
                await asyncio.sleep(20)
                r = await ask(agent, agent.create_session(), "What do you know about me and my goals? One sentence.")
                recalled = any(word in r.text.lower() for word in ("conservative", "house"))
            check("2", "Foundry memory recalls facts in a new session", recalled, r.text[:100])


async def step2b(client: FoundryChatClient) -> None:
    import claw_step02_working_with_data as s2
    from claw_step02b_auto_approve_small_trades import auto_approve_small_trades

    agent = create_harness_agent(
        client=client,
        agent_instructions=s2.FINANCE_INSTRUCTIONS,
        tools=[s2.get_stock_price, s2.place_trade],
        file_access_store=FileSystemAgentFileStore(str(s2._WORKING_DIR)),
        auto_approval_rules=[FileAccessProvider.read_only_tools_auto_approval_rule, auto_approve_small_trades],
        mode_provider=AgentModeProvider(default_mode="execute"),
    )
    session = agent.create_session()
    r = await ask(agent, session, "Buy 2 shares of AAPL.")
    check("2b", "small trade (<$1,000) auto-approved", used(r, "place_trade") and not r.approvals, f"approvals={r.approvals}")
    r = await ask(agent, session, "Buy 10 shares of MSFT.")
    check("2b", "large trade still prompts", "place_trade" in r.approvals, f"approvals={r.approvals}")


async def step3(client: FoundryChatClient) -> None:
    import claw_step03_scaling_capabilities as s3
    from agent_framework.monty import MontyCodeActProvider

    async with AsyncExitStack() as stack:
        skills_provider = await s3._build_skills_provider(stack)
        # The persistent shell keeps a child process alive; close it with the stack.
        shell = await stack.enter_async_context(s3._build_shell())
        agent = create_harness_agent(
            client=client,
            agent_instructions=s3.FINANCE_INSTRUCTIONS,
            tools=[s3.get_stock_price, s3.place_trade],
            file_access_store=FileSystemAgentFileStore(str(s3._WORKING_DIR)),
            skills_provider=skills_provider,
            background_agents=[s3._build_research_agent(client)],
            shell_executor=shell,
            auto_approval_rules=[FileAccessProvider.read_only_tools_auto_approval_rule],
            context_providers=[MontyCodeActProvider(approval_mode="never_require")],
            mode_provider=AgentModeProvider(default_mode="execute"),
        )
        session = agent.create_session()

        r = await ask(agent, session, "Value MSFT for me.")
        check("3", "valuation skill loaded", used(r, "skill"), f"tools={sorted(set(r.tools))}")
        r = await ask(agent, session, "Work out the total value of my portfolio. Write and run code for the arithmetic.")
        check("3", "CodeAct (Monty) runs code", used(r, "code"), f"tools={sorted(set(r.tools))}")
        r = await ask(agent, session, "Use the shell to list the files in my trade confirmations folder. Don't change anything.")
        check("3", "shell (run_shell, approval-gated)", used(r, "shell"), f"approvals={r.approvals}")
        r = await ask(agent, session, "Research MSFT and NVDA in parallel with the background research agent, then summarize in one bullet each.")
        check("3", "background agents fan out", used(r, "background"), f"tools={sorted(set(r.tools))}")
        if os.environ.get("FOUNDRY_TOOLBOX_MCP_SERVER_URL"):
            r = await ask(agent, agent.create_session(), "What's the capital of France?")
            check("3", "Foundry skill (toolbox MCP) declines off-topic", "paris" not in r.text.lower(), r.text[:100])


async def step4(_: FoundryChatClient) -> None:
    from agent import build_claw_agent  # claw_step04_production_ready/agent.py

    agent = await build_claw_agent(
        credential=AzureCliCredential(),
        default_options={"store": False},
        auto_approve_skill_scripts=True,
    )
    async with agent:
        session = agent.create_session()
        r = await ask(agent, session, "Value MSFT for me.")
        check("4", "shared factory (build_claw_agent) answers", any(ch.isdigit() for ch in r.text))
        r = await ask(agent, session, "What's the capital of France?")
        if os.environ.get("TOOLBOX_MCP_SERVER_URL"):
            check("4", "Foundry skill (toolbox) declines off-topic", "paris" not in r.text.lower(), r.text[:100])
        else:
            check(
                "4",
                "off-topic prompt handled (informational)",
                len(r.text) > 0,
                "declines once the financial-agent-rules Foundry skill is published (uv run publish_foundry_skill.py)",
            )


STEPS: dict[str, Callable[[FoundryChatClient], Awaitable[None]]] = {
    "1": step1,
    "2": step2,
    "2b": step2b,
    "3": step3,
    "4": step4,
}


async def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--step", choices=sorted(STEPS), help="Run a single step (default: all).")
    args = parser.parse_args()

    load_dotenv()
    # Keep the output readable: hide experimental-API warnings and informational framework logs.
    warnings.filterwarnings("ignore", message=r".*experimental.*")
    logging.getLogger("agent_framework").setLevel(logging.ERROR)
    for name in ("FOUNDRY_PROJECT_ENDPOINT", "FOUNDRY_MODEL"):
        if not os.environ.get(name):
            print(f"❌ {name} is not set. Run scripts/provision.ps1 (or .sh) or copy .env.example to .env.")
            return 1
    print(f"Project : {os.environ['FOUNDRY_PROJECT_ENDPOINT']}\nModel   : {os.environ['FOUNDRY_MODEL']}")

    # Work in a temporary directory so file memory ({cwd}/agent-file-memory) and other scratch output stay out of
    # the repo. It's removed at the end.
    original_cwd = os.getcwd()
    with tempfile.TemporaryDirectory(prefix="claw-preflight-", ignore_cleanup_errors=True) as scratch:
        os.chdir(scratch)
        try:
            client = FoundryChatClient(credential=AzureCliCredential())
            for key in [args.step] if args.step else sorted(STEPS):
                print(f"\n━━━ Part {key} ━━━")
                try:
                    await STEPS[key](client)
                except Exception as ex:  # noqa: BLE001 - report and continue with the next step
                    check(key, "step ran without errors", False, f"{type(ex).__name__}: {ex}")
        finally:
            os.chdir(original_cwd)  # Windows can't delete the current directory.

    failed = [c for c in CHECKS if not c.passed]
    print(f"\n━━━ Summary: {len(CHECKS) - len(failed)}/{len(CHECKS)} checks passed ━━━")
    for c in failed:
        print(f"  ❌ Part {c.step}: {c.name} — {c.detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
