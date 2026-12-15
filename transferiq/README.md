# TransferIQ
[Interactive scouting board](https://jasonbinong.github.io/transferiq/) · [Data source](https://github.com/dcaribou/transfermarkt-datasets) · [Tableau package](TransferIQ.twbx)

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

Open TransferIQ.twbx in Tableau Desktop. The hand-authored workbook includes two scatterplots with the player CSV. XML and archive structure checked, Tableau rendering unverified. The published web dashboard uses JavaScript. To rebuild in Tableau use player on Detail, value_m on Columns and ga90 or fee_m on Rows. Filter null fees in the second view.

## Scope
2024/25 domestic league minutes across England, Spain, Italy, France and Germany. Last appearance determines club and league. Snapshot positions may have changed. Age on June 1, 2025 must be 18–25. Require 900 minutes and a positive last valuation from December 2024 through May 2025. Rank by 70% attacking production percentile and 30% affordability percentile. Fees and next-season appearances join after scoring. The data lack salary, scouting grades, defensive contributions and tactical context.

## Portfolio summary
Built a SQL recruitment screen for 244 footballers across five European leagues and compared estimated values with subsequent transfer fees and playing time.
