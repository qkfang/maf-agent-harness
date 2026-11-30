# Run from the python/ folder of the workshop repo:
#   uv run build_your_own_claw/claw_step02b_auto_approve_small_trades.py

# Copyright (c) Microsoft. All rights reserved.

"""Working with your data, safely (Post 2) — workshop extra: your own approval rule.

The Post 2 blog shows two snippets that the Step 02 sample doesn't run. This file makes them runnable:

1. "A rule of your own: auto-approve small trades" — an auto-approval rule that approves ``place_trade``
   calls worth less than $1,000 (estimated with ``get_stock_price``) and lets bigger orders fall through to
   the normal approval prompt. Rules are evaluated in order; the first to return True wins.
2. "File memory in a specific folder" — ``file_memory_store=FileSystemAgentFileStore(...)`` instead of the
   default ``{cwd}/agent-file-memory``.

Everything else (instructions, tools, file access, optional Foundry memory) is reused from
``claw_step02_working_with_data.py``.

Try:
    Buy 2 shares of AAPL.    -> about $459: auto-approved, no prompt
    Buy 10 shares of MSFT.   -> about $4,630: you're asked to approve
"""

import asyncio
from contextlib import AsyncExitStack
from typing import Any

from agent_framework import (
    AgentModeProvider,
    Content,
    FileAccessProvider,
    FileSystemAgentFileStore,
    create_harness_agent,
)
from agent_framework.foundry import FoundryChatClient
from azure.identity import AzureCliCredential
from claw_step02_working_with_data import (
    _SAMPLE_DIR,
    _WORKING_DIR,
    FINANCE_INSTRUCTIONS,
    _maybe_enable_foundry_memory,
    get_stock_price,
    place_trade,
)
from dotenv import load_dotenv

# Importing the Step 02 module put the shared harness ``console`` package on sys.path.
from console import build_observers_with_planning, run_agent_async  # noqa: E402

SMALL_TRADE_LIMIT_USD = 1_000


# <small_trade_rule>
def auto_approve_small_trades(call: Content) -> bool:
    """Return True to auto-approve; False falls through to the next rule (or the approval prompt)."""
    if call.name != "place_trade":
        return False  # Not our tool - let it prompt as usual.

    args = call.parse_arguments() or {}
    quote = get_stock_price(str(args.get("symbol", "")))
    estimate = int(args.get("quantity", 0)) * float(quote["price"])  # your own pricing logic
    return estimate < SMALL_TRADE_LIMIT_USD  # under $1,000 -> auto-approve


# </small_trade_rule>


async def main() -> None:
    load_dotenv()
    _WORKING_DIR.mkdir(exist_ok=True)
    client = FoundryChatClient(credential=AzureCliCredential())

    async with AsyncExitStack() as stack:
        context_providers: list[Any] = []
        foundry_memory = await _maybe_enable_foundry_memory(stack)
        if foundry_memory is not None:
            context_providers.append(foundry_memory)

        # <create_agent>
        agent = create_harness_agent(
            client=client,
            agent_instructions=FINANCE_INSTRUCTIONS,
            tools=[get_stock_price, place_trade],
            file_access_store=FileSystemAgentFileStore(str(_WORKING_DIR)),
            # File memory (watchlist.md, ...) in a folder you choose instead of {cwd}/agent-file-memory.
            file_memory_store=FileSystemAgentFileStore(str(_SAMPLE_DIR / "agent-memory")),
            # Rules run in order: read-only file tools first, then our small-trade rule.
            auto_approval_rules=[
                FileAccessProvider.read_only_tools_auto_approval_rule,
                auto_approve_small_trades,
            ],
            context_providers=context_providers or None,
            mode_provider=AgentModeProvider(default_mode="execute"),
        )
        # </create_agent>

        await run_agent_async(
            agent,
            session=agent.create_session(),
            observers=build_observers_with_planning(agent),
            initial_mode="execute",
            title="💹 Finance Assistant (small trades auto-approved)",
            placeholder="Try 'Buy 2 shares of AAPL' (auto-approved) vs 'Buy 10 shares of MSFT' (prompts)...",
        )


if __name__ == "__main__":
    asyncio.run(main())
