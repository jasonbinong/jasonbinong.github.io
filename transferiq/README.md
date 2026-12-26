# TransferIQ

[Architecture and decisions](#architecture-and-decisions)

[Model evaluation and pandas pipeline](EVALUATION.md) · [Validation tests](test_evaluation.py)
[Scouting study](https://jasonbinong.github.io/transferiq/) · [Player directory](https://jasonbinong.github.io/transferiq/directory.html#directory) · [Tableau Public](https://public.tableau.com/app/profile/jason.binong/viz/TransferIQ-EuropeanFootballScoutingBoard/ScoutingBoard) · [Data source](https://github.com/dcaribou/transfermarkt-datasets)

## Fee benchmark

Run `python evaluate.py` after rebuilding players.csv (Python 3.10+). Each positive fee is held out once. Fit ordinary least squares on the other valuations and fees, clipping negative estimates to zero. Compare mean absolute errors with the raw valuations. This same-window comparison cannot establish future performance.

## Player directory and match results

Run `python directory.py path/to/transfermarkt-datasets.duckdb` with the July 2026 archive below. The 2025–26 directory combines appearances, matchday squads and players whose last season is 2025 at one of the 96 participating clubs. Coverage depends on upstream records. The club filter limits playing totals to that club. Values end June 12, 2026 or earlier. This archive no longer receives updates.

The GitHub Actions workflow checks [Football-Data](https://www.football-data.co.uk/data.php) every four hours at minute 31 UTC. It saves all completed league matches when scores change or once per UTC day. The source season advances each July. Until all five leagues have reported results the previous season remains visible with its original date. The page uses the newer of the main-branch and bundled snapshots. This feed does not change player records.

## June 2025 scouting study

Which attackers would merit a closer look for a Premier League team with a €20m ceiling in June 2025?

Of 244 eligible players, 138 met the valuation cap. Only 32 had a positive summer transfer fee recorded, of which 11 (34%) exceeded the cap. Nick Woltemade's €17m valuation preceded a €75m fee. Shuto Machino was valued at €3.5m and moved for €8m. Request fee and availability information before spending scouting resources. A fee may include a loan deal. Missing records are unknown.

Eight of the top ten by score cleared 900 minutes in the five tracked leagues in 2025/26, versus 70 of the other 128. This measures continued participation, not return on investment. A move to another league removes a player from follow-up. The ten-player sample is small and the weights were not optimized.

## Reproduce
Download [the DuckDB source](https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/transfermarkt-datasets.duckdb). The published snapshot reports version e44f186d6f06dd8452aaf54c7921ba66c961f637. The upstream file changes over time.

    pip install duckdb==2.0.1 sqlglot==30.40.0
    python build.py path/to/transfermarkt-datasets.duckdb
    python workbook.py

The web page uses a static DuckDB export of scouting.sql translated from GoogleSQL with SQLGlot. On December 14, 2026, the BigQuery Sandbox view reproduced the published totals across six tables. There were 244 rows and 244 distinct players, 138 within the €20m ceiling, 32 with positive fees and 11 over budget. These are aggregate checks.

To reproduce in BigQuery, run export.py with the same source path and load the six Parquet files as same-named tables in a dataset called transferiq. Prefix scouting.sql with `CREATE VIEW transferiq.scouting_board AS` and run it. Then run validation.sql.

The Tableau Public worksheet uses a static players.csv extract. Each circle represents a player. The axes show estimated valuation in millions of euros and goals plus assists per 90 minutes. Darker blue marks indicate higher scouting scores. Filter by position or adjust the valuation range. The initial €20m cap shows 138 players. The separate TransferIQ.twbx file is an earlier two-chart desktop prototype whose rendering has not been verified.

## Scope
2024/25 domestic league minutes across England, Spain, Italy, France and Germany. Last appearance determines club and league. Snapshot positions may have changed. Age on June 1, 2025 must be 18–25. Require 900 minutes and a positive last valuation from December 2024 through May 2025. Rank by 70% attacking production percentile and 30% affordability percentile. Fees and next-season appearances join after scoring. The data lack salary, scouting grades, defensive contributions and tactical context.

## Portfolio summary
Built a SQL recruitment screen for 244 footballers across five European leagues and compared estimated values with subsequent transfer fees and playing time.

## Player seasons
The default 2026-27 league figures come from ESPN team rosters, checked every four hours by players.yml using python3 transferiq/rosters.py. Missing data stays blank (a dash in the UI). Minutes and market estimates are historical only. The site checks raw main and falls back to the deployed snapshot. Season rollover requires updating the year and rebuilding links. The 2025-26 Transfermarkt archive remains independently searchable. Cross-season links use normalized names and birthdays. Wikimedia Commons portraits have individual attribution on profiles. Shirt icons cover unavailable images.

## Historical valuation forecasts

Run `python forecast.py path/to/transfermarkt-datasets.duckdb` with the [forecast dependencies](EVALUATION.md#reproduce). The published run uses the study archive. Run `node test-lab.cjs` and `node test-study.cjs` to verify metrics, selection and filters.

For each June from 2022 through 2025, fit ridge regression (fixed penalty 10) on earlier June cohorts with observed positive follow-up values. Standardize log starting value, age, log minutes, G+A/90 and league and role indicators using training rows only. Exponentiate predicted log growth and multiply by starting valuation. Compare mean absolute error to carrying forward the starting value on the same observed players. This estimates a typical valuation change, not a sale price. The greedy shortlist does not guarantee an optimal squad. Roles reflect archive metadata and incomplete follow-up can bias errors.

## Model comparison and downloads

[Two-page brief](TransferIQ-report.pdf) · [Tableau workbook](Accuracy.twbx) · [Matched forecasts](accuracy.csv)

Install scikit-learn 1.6.1, XGBoost 2.1.4 and ReportLab alongside DuckDB and NumPy. Run forecast.py as above, then run python accuracy.py to rebuild the packaged workbook. Run python report.py for the written brief. The brief contains interpretation and fixed figures for this snapshot and must be reviewed before reuse with another dataset.

The same training rows and standardized predictors feed Ridge, Random Forest (150 trees, minimum 12 rows per leaf) and XGBoost (90 rounds, depth 3, learning rate 0.04). The test windows are descriptive historical comparisons. Each point in the workbook is a player-season, with observed value on the horizontal axis and estimated value on the vertical axis in € millions. The full cohort errors use only available outcomes. The site shows the mean increase in error for ten independent shuffles per input, permuting category indicators as a group. This tests the growth model while keeping the original euro conversion fixed.

## Beat the Market

[Play a historical window](https://jasonbinong.github.io/transferiq/challenge.html). Choose three attackers within €50m. The opponent evaluates every affordable trio for maximum projected euro gain. The winner has the higher observed valuation plus unspent cash after one year. Only players with recorded follow-ups qualify, so selection bias applies. Outcomes are hidden in the interface but available in the public study data. Run node test-challenge.cjs with Node 24 to check eligibility, budget enforcement, outcome independence of model picks, scoring and replay.

## Architecture and decisions

```mermaid
flowchart LR
 A[DuckDB snapshots] --> B[June cohorts] --> C[Rolling tests] --> D[Forecasts and SHAP] --> E[Browser dashboard]
```

[Explore the model audit](https://jasonbinong.github.io/transferiq/explain.html). Each window fits the training data independently. Interventional linear SHAP explains log growth, while permutation measures sensitivity in euros. Missing valuations are excluded from scoring.

### Local scenario API

Use Python 3.12 and run `pip install fastapi uvicorn httpx`, then `python -m unittest test_shap test_api` and `uvicorn predict_api:app --host 127.0.0.1`. Open /docs for inputs. POST /predict scores hypothetical inputs with June 2025 parameters. It does not fetch current valuations. Keep it local until hosting, request limits and monitoring are configured.
