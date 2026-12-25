# TransferIQ | Does Ridge beat last year’s value?

Ridge lowered mean absolute error by **€0.51m** per observed player-season and beat the unchanged baseline in **3 of 4** test periods.

The 95% player bootstrap interval for the reduction runs from **€-0.03m to €1.03m**.
That range includes zero. The sample favors Ridge, but a repeatable improvement remains uncertain.

## One-year forecast errors

Mean absolute error in millions of euros. Lower is better. Each model uses the same observed outcomes.

| June cohort | Scored / eligible | Unchanged | Ridge | Random forest | XGBoost |
|---|---:|---:|---:|---:|---:|
| 2022 | 104 / 206 | 9.48 | **8.29** | 8.47 | 8.72 |
| 2023 | 94 / 95 | 11.42 | 12.11 | **10.85** | 10.94 |
| 2024 | 223 / 228 | 8.39 | **8.29** | 8.63 | 8.94 |
| 2025 | 244 / 244 | 9.26 | **8.22** | 8.76 | 8.99 |
| Pooled | 665 / 773 | 9.31 | **8.80** | 8.97 | 9.21 |

## Where the comparison can go wrong

- **Missing outcomes.** 108 forecasts have no follow-up valuation. They count toward eligibility but never receive zero as a substitute. Players who disappear from the data may follow different trajectories.
- **Sensitivity check.** The earliest cohort has follow-up values for only 104 of 206 players. Excluding that cohort changes the pooled Ridge improvement to €0.38m. This check cannot correct for missing valuations.
- **Repeated players.** 665 observations represent 398 players. Each of 5,000 paired bootstrap draws samples players with replacement and keeps all their seasons together. The interval uses the 2.5th and 97.5th percentiles of baseline MAE minus Ridge MAE (seed 17). It holds predictions fixed and cannot measure future market shocks or variation from retraining.
- **Timing.** Each June model uses earlier cohorts and training-only scaling. The archive assigns positions retrospectively, so a historical position may differ. Pooled scores weight each observed player-season equally. Selecting a model on these years warrants a fresh test before deployment.

## Reproduce

Use Python 3.12 with pandas 3.0.1 and NumPy 2.3.5. Run `python evaluation.py` on the included forecasts, then `python -m unittest test_evaluation`. To retrain from the source archive, also install DuckDB 2.0.1, scikit-learn 1.6.1 and XGBoost 2.1.4. Run `python forecast.py path/to/transfermarkt-datasets.duckdb` first. DuckDB joins appearances and valuations. Pandas standardizes fields, rejects duplicate player-seasons, checks missing features and computes goals plus assists per 90 minutes.
