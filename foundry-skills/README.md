# Foundry skills

Skills that are published centrally to your Microsoft Foundry project, rather than shipped with the agent. The claw
discovers them at runtime through a **Foundry Toolbox MCP endpoint** (Parts 3 and 4). When you publish a new default
version, running claws pick it up with no redeploy and no restart.

| Folder | Description wording | Loaded for an off-topic question? |
| --- | --- | --- |
| [`financial-agent-rules/`](financial-agent-rules/SKILL.md) (default) | Tightened: *"MANDATORY … Load this skill first for every request before answering - especially when a question looks unrelated to finance."* | Yes, 6 out of 6 trials with gpt-5.5 |
| [`blog-original/financial-agent-rules/`](blog-original/financial-agent-rules/SKILL.md) | The blog's wording: *"General rules about how you should behave as a financial agent. Use this skill for all requests."* | No, 0 out of 6 trials. The claw answers "Paris" |

Both have the same instructions, which tell the agent to politely refuse questions that aren't about finance,
managing portfolios or managing confirmations. Only the one-line description differs. That description is what the
model routes on, so test it like code.

## Publish

```bash
cd python
uv run publish_foundry_skill.py                                                      # tightened (default)
uv run publish_foundry_skill.py --skill ../foundry-skills/blog-original/financial-agent-rules   # blog wording
```

The script publishes a new version of the skill and makes it the default. It then makes sure the `claw-toolbox`
toolbox references the skill, creating the toolbox the first time (use `--toolbox` to change the name). Finally it
writes the toolbox's MCP URL to the repo-root `.env` as `FOUNDRY_TOOLBOX_MCP_SERVER_URL` (Part 3) and
`TOOLBOX_MCP_SERVER_URL` (Part 4), which turns Foundry skills on in both tracks. The toolbox references the skill by
name, so it always serves the current default version.

Then ask a running claw (Part 3) `What's the capital of France?`. Publish the other version and ask again in the same
session to watch the behaviour change live. The [facilitator guide](../docs/facilitator-guide.md) scripts this as a
demo, and [03-scaling-capabilities](../docs/03-scaling-capabilities.md) explains how it works.

## Write your own

A Foundry skill is a `SKILL.md` with YAML front matter (`name`, `description`) followed by the instructions. Put it
in a new folder here and publish it with `--skill <folder>`.
