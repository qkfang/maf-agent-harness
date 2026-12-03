// Copyright (c) Microsoft. All rights reserved.

using System.Runtime.InteropServices;
using HyperlightSandbox.Guest.Python;
using Microsoft.Agents.AI;
using Microsoft.Agents.AI.Hyperlight;
using Microsoft.Agents.AI.LocalCodeAct;

namespace ClawAgent;

/// <summary>
/// Workshop addition: picks the CodeAct provider for the current machine.
/// </summary>
/// <remarks>
/// The local hosts use Hyperlight, which runs model-written Python in a hardware-isolated micro-VM. Its Python
/// guest ships for win-x64, linux-x64 and osx-arm64, and it needs a hypervisor (Windows Hypervisor Platform,
/// KVM/MSHV, or Hypervisor.framework). Where Hyperlight isn't available (for example Windows on Arm) CodeAct
/// falls back to LocalCodeAct (child-process Python, approval per run) so it keeps working. Set
/// <c>CODEACT_PROVIDER</c> to choose explicitly: <c>hyperlight</c> (default, with that fallback), <c>local</c>,
/// or <c>none</c>.
/// </remarks>
internal static class CodeActSetup
{
    public static AIContextProvider? Create(Action<string> log)
    {
        string provider = (Environment.GetEnvironmentVariable("CODEACT_PROVIDER") ?? "hyperlight").Trim().ToLowerInvariant();
        switch (provider)
        {
            case "none":
                log("CodeAct disabled (CODEACT_PROVIDER=none).");
                return null;

            case "local":
                return CreateLocal(log);

            default:
                try
                {
                    var hyperlight = new HyperlightCodeActProvider(
                        HyperlightCodeActProviderOptions.CreateForWasm(PythonGuestModule.GetModulePath()));
                    log("CodeAct enabled (Hyperlight micro-VM sandbox).");
                    return hyperlight;
                }
                catch (Exception ex) when (ex is FileNotFoundException or DllNotFoundException or PlatformNotSupportedException
                                               or InvalidOperationException or TypeInitializationException)
                {
                    log($"Hyperlight isn't available on {RuntimeInformation.RuntimeIdentifier} ({ex.GetType().Name}); falling back to LocalCodeAct. "
                        + "Set CODEACT_PROVIDER=none to turn CodeAct off.");
                    return CreateLocal(log);
                }
        }
    }

    // LocalCodeAct runs the generated Python in a child process on THIS machine: it is not a sandbox,
    // so every execute_code call requires your approval.
    private static AIContextProvider? CreateLocal(Action<string> log)
    {
        string python = Environment.GetEnvironmentVariable("LOCAL_CODEACT_PYTHON")
            ?? (OperatingSystem.IsWindows() ? "python" : "python3");
        log($"CodeAct enabled (LocalCodeAct via '{python}' - NOT sandboxed, each execute_code call needs approval).");
        return new LocalCodeActProvider(python, new LocalCodeActProviderOptions { ApprovalMode = LocalCodeActApprovalMode.AlwaysRequire });
    }
}
