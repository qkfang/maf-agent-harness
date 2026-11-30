"""Reset the workshop's demo state — run it after rehearsing and right before the live session.

    cd python
    uv run reset_demo.py                 # everything below
    uv run reset_demo.py --keep-memory   # leave Foundry memory alone

What it resets (both tracks):

- Foundry memory: deletes the facts stored for the samples' user scope ("claw-sample-user") in
  FOUNDRY_MEMORY_STORE, so "What do you know about me?" in Part 2 starts from a clean slate.
- File memory: deletes {cwd}/agent-file-memory for runs started from python/ or dotnet/.
- Working folders: restores the tracked portfolio.csv and confirmations/ (the Part 3 shell demo reorganizes
  them) and removes agent output such as reports/. For .NET it deletes the copies under bin/, which the
  next `dotnet run` copies again.
"""

import argparse
import asyncio
import os
import shutil
import subprocess
from pathlib import Path

from dotenv import load_dotenv

_PYTHON_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _PYTHON_DIR.parent
_DOTNET_CLAW_DIR = _REPO_ROOT / "dotnet" / "BuildYourOwnClaw"
# Must match claw_step02_working_with_data.py and Claw_Step02_WorkingWithData/Program.cs.
_MEMORY_SCOPE = "claw-sample-user"

load_dotenv(_REPO_ROOT / ".env")


async def reset_foundry_memory() -> None:
    endpoint = os.environ.get("FOUNDRY_PROJECT_ENDPOINT")
    store_name = os.environ.get("FOUNDRY_MEMORY_STORE")
    if not (endpoint and store_name):
        print("Foundry memory: not configured (FOUNDRY_MEMORY_STORE), skipped.")
        return

    from azure.ai.projects.aio import AIProjectClient
    from azure.core.exceptions import ResourceNotFoundError
    from azure.identity.aio import AzureCliCredential

    async with AzureCliCredential() as credential, AIProjectClient(endpoint=endpoint, credential=credential) as project:
        try:
            await project.beta.memory_stores.delete_scope(name=store_name, scope=_MEMORY_SCOPE)
            print(f"Foundry memory: cleared scope '{_MEMORY_SCOPE}' in store '{store_name}'.")
        except ResourceNotFoundError:
            print(f"Foundry memory: nothing stored for '{_MEMORY_SCOPE}' in '{store_name}'.")


def remove_dir(path: Path) -> None:
    if path.is_dir():
        shutil.rmtree(path)
        print(f"Removed {path.relative_to(_REPO_ROOT)}")


def reset_working_folders() -> None:
    tracked = [_PYTHON_DIR / "build_your_own_claw" / "working", *_DOTNET_CLAW_DIR.rglob("working")]
    tracked = [p for p in tracked if p.is_dir() and "bin" not in p.relative_to(_REPO_ROOT).parts]
    for folder in tracked:
        rel = folder.relative_to(_REPO_ROOT).as_posix()
        # Restore tracked files, then drop untracked and ignored output (moved confirmations, reports/).
        subprocess.run(["git", "checkout", "--", rel], cwd=_REPO_ROOT, check=True)
        subprocess.run(["git", "clean", "-fdxq", "--", rel], cwd=_REPO_ROOT, check=True)
        print(f"Restored {rel}")
    for bin_dir in _DOTNET_CLAW_DIR.rglob("bin"):
        for name in ("working", "agent-memory"):
            for copy in bin_dir.glob(f"*/*/{name}"):
                remove_dir(copy)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--keep-memory", action="store_true", help="Don't clear Foundry memory.")
    args = parser.parse_args()

    if not args.keep_memory:
        asyncio.run(reset_foundry_memory())
    for folder in (_PYTHON_DIR / "agent-file-memory", _REPO_ROOT / "dotnet" / "agent-file-memory"):
        remove_dir(folder)
    reset_working_folders()
    print("Demo state reset.")


if __name__ == "__main__":
    main()
