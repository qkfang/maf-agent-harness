// Copyright (c) Microsoft. All rights reserved.

using System.Globalization;
using Microsoft.Agents.AI;
using Microsoft.Extensions.AI;

namespace ClawSample;

/// <summary>
/// The Post 2 blog's "A rule of your own: auto-approve small trades".
/// </summary>
/// <remarks>
/// In the current Agent Framework release an auto-approval rule is a
/// <c>Func&lt;ToolAutoApprovalRuleContext, ValueTask&lt;bool&gt;&gt;</c>; the call being approved is
/// <see cref="ToolAutoApprovalRuleContext.FunctionCallContent"/> (the blog shows the earlier
/// <c>FunctionCallContent</c>-only shape).
/// </remarks>
internal static class SmallTradeRule
{
    public const decimal LimitUsd = 1_000m;

    // <small_trade_rule>
    /// <summary>Returns true to auto-approve; false falls through to the next rule (or the approval prompt).</summary>
    public static ValueTask<bool> AutoApproveSmallTrades(ToolAutoApprovalRuleContext context)
    {
        FunctionCallContent call = context.FunctionCallContent;
        if (call.Name != "place_trade"
            || call.Arguments is null
            || !call.Arguments.TryGetValue("symbol", out var symbol) || symbol is null
            || !call.Arguments.TryGetValue("quantity", out var quantityArg)
            || !int.TryParse(quantityArg?.ToString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out int quantity))
        {
            return ValueTask.FromResult(false); // Not our tool (or unexpected arguments) - let it prompt as usual.
        }

        decimal estimate = quantity * StockTools.GetStockPrice(symbol.ToString()!).Price; // your own pricing logic
        return ValueTask.FromResult(estimate < LimitUsd); // under $1,000 -> auto-approve
    }

    // </small_trade_rule>
}
