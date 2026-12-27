import { runBudgetGuard } from '../src/runner.js';

for (const quoteUsdc of [0, 0.05, 5]) {
  const result = runBudgetGuard({
    task: 'Fetch a paid market-data snapshot',
    service: 'example-market-api',
    quoteUsdc,
    capUsdc: 0.1,
    monthlyCapUsdc: 1,
  });
  console.log(`quote=${quoteUsdc} USDC -> ${result.outcome} (${result.decision.reason})`);
  if (result.sessionRequest) console.log(JSON.stringify(result.sessionRequest, null, 2));
}
