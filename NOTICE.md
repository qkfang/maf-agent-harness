# Notices

This workshop repository packages the runnable samples from the Microsoft Agent Framework blog series
**"Build your own claw and agent harness with Microsoft Agent Framework"** by Wes Steyn
(<https://devblogs.microsoft.com/agent-framework/build-your-own-claw-and-agent-harness-with-microsoft-agent-framework/>),
so they can be run outside the framework's monorepo.

The following folders are derived from the samples in the
[microsoft/agent-framework](https://github.com/microsoft/agent-framework) repository
(`python/samples/02-agents/harness/` and `dotnet/samples/02-agents/Harness/`), which are licensed under the MIT
License reproduced below:

- `python/console/`, `python/build_your_own_claw/`
- `dotnet/Harness_Shared_Console*/`, `dotnet/ConsoleReactive*/`, `dotnet/BuildYourOwnClaw/`
- `dotnet/Shared/SampleEnvironment.cs`

Workshop changes are marked with "Workshop addition" / "Workshop fix" comments in the code. They include: standalone
NuGet/PyPI package references instead of framework project references, `.env` loading, a graceful CodeAct fallback
where Hyperlight isn't available, shell-process cleanup on exit, a toolbox-client fix for `agent-framework` 1.26,
and the "Step 2b" samples that make the blog's custom approval-rule snippets runnable.

---

```text
MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
