# Copyright (c) Microsoft. All rights reserved.

"""Publish a centrally managed Foundry skill to a Foundry toolbox (Part 3 stretch goal / demo).

Foundry skills live in your Foundry project and reach agents at runtime through a Foundry Toolbox MCP endpoint:
change the rule once and every running claw follows it - no redeploy, not even a restart. This helper publishes
the blog's ``financial-agent-rules`` skill and wires it up:

1. creates a new *default* version of the skill from ``<skill folder>/SKILL.md`` (front matter + instructions),
2. makes sure the toolbox references the skill (creating the toolbox the first time), and
3. writes ``FOUNDRY_TOOLBOX_MCP_SERVER_URL`` (Part 3) and ``TOOLBOX_MCP_SERVER_URL`` (Part 4) to ``../.env``.

Two versions ship in ../foundry-skills:
    blog-original/financial-agent-rules   the blog's exact wording. Current GPT-5.x models often don't load it for
                                          an off-topic question, because the description isn't directive enough.
    financial-agent-rules (default)       a tightened description that gets the skill loaded on every request.

Demo: publish blog-original, ask the running claw "What's the capital of France?" (it answers), publish the
default version, ask again in the same session (it politely declines).

Usage (from the python/ folder):
    uv run publish_foundry_skill.py
    uv run publish_foundry_skill.py --skill ../foundry-skills/blog-original/financial-agent-rules
"""

from __future__ import annotations

import argparse
import os
import re
from pathlib import Path

from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import SkillInlineContent, ToolboxSkillReference
from azure.core.exceptions import ResourceNotFoundError
from azure.identity import AzureCliCredential
from dotenv import load_dotenv

_REPO_ROOT = Path(__file__).resolve().parent.parent
_ENV_FILE = _REPO_ROOT / ".env"


def parse_skill(skill_dir: Path) -> tuple[str, str, str]:
    """Return (name, description, instructions) from a SKILL.md with YAML front matter."""
    text = (skill_dir / "SKILL.md").read_text(encoding="utf-8")
    match = re.match(r"\A---\s*\n(.*?)\n---\s*\n(.*)\Z", text, re.DOTALL)
    if not match:
        raise ValueError(f"{skill_dir / 'SKILL.md'} has no YAML front matter.")
    front_matter = dict(
        (key.strip(), value.strip()) for key, _, value in (line.partition(":") for line in match.group(1).splitlines()) if key.strip()
    )
    return front_matter["name"], front_matter["description"], match.group(2).strip()


def set_env_values(path: Path, values: dict[str, str]) -> None:
    """Add or replace KEY=value lines in a .env file (commented-out examples are left alone)."""
    lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
    for key, value in values.items():
        entry = f"{key}={value}"
        for i, line in enumerate(lines):
            if line.startswith(f"{key}="):
                lines[i] = entry
                break
        else:
            lines.append(entry)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--skill", default=str(_REPO_ROOT / "foundry-skills" / "financial-agent-rules"), help="Skill folder containing SKILL.md.")
    parser.add_argument("--toolbox", default="claw-toolbox", help="Toolbox name (created if it doesn't exist).")
    args = parser.parse_args()

    load_dotenv(_ENV_FILE)
    endpoint = os.environ.get("FOUNDRY_PROJECT_ENDPOINT")
    if not endpoint:
        raise SystemExit("FOUNDRY_PROJECT_ENDPOINT is not set. Run scripts/provision.ps1 (or .sh) first.")

    name, description, instructions = parse_skill(Path(args.skill))
    with AIProjectClient(endpoint=endpoint, credential=AzureCliCredential(), allow_preview=True) as project:
        skill = project.beta.skills.create(
            name=name,
            inline_content=SkillInlineContent(description=description, instructions=instructions),
            default=True,
        )
        print(f"Published skill '{name}' (version {skill.version}) as its default version.")

        # The toolbox references the skill by name (no pinned version), so it always serves the skill's
        # default version: agents pick up new skill versions without any change on their side.
        try:
            toolbox = project.toolboxes.get(args.toolbox)
            current = project.toolboxes.get_version(args.toolbox, toolbox.default_version)
            referenced = any(s.get("name") == name for s in (current.skills or []))
        except ResourceNotFoundError:
            referenced = False

        if referenced:
            print(f"Toolbox '{args.toolbox}' already references '{name}' - running agents pick up the new version automatically.")
        else:
            toolbox_version = project.toolboxes.create_version(
                name=args.toolbox,
                tools=[],
                skills=[ToolboxSkillReference(name=name)],
                description="Centrally managed skills for the Build-your-own-claw workshop.",
            )
            project.toolboxes.update(name=args.toolbox, default_version=toolbox_version.version)
            print(f"Toolbox '{args.toolbox}' version {toolbox_version.version} now references '{name}'.")

    mcp_url = f"{endpoint.rstrip('/')}/toolboxes/{args.toolbox}/mcp?api-version=v1"
    set_env_values(_ENV_FILE, {"FOUNDRY_TOOLBOX_MCP_SERVER_URL": mcp_url, "TOOLBOX_MCP_SERVER_URL": mcp_url})
    print(f"Toolbox MCP endpoint: {mcp_url}")
    print(f"Wrote FOUNDRY_TOOLBOX_MCP_SERVER_URL and TOOLBOX_MCP_SERVER_URL to {_ENV_FILE}")


if __name__ == "__main__":
    main()
