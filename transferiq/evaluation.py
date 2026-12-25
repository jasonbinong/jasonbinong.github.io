"""Prepare June cohorts and audit held-out forecasts. All values in EUR millions."""
import json
from pathlib import Path

import numpy as np
import pandas as pd

MODELS = {"cost": "Unchanged", "forecast": "Ridge", "forest": "Random forest", "boost": "XGBoost"}


def validate(frame):
    if frame.duplicated(["id", "year"]).any():
        raise ValueError("Duplicate player-season")
    if frame.drop(columns="out").isna().any().any():
        raise ValueError("Missing identifier or feature")
    for col in frame.select_dtypes(include="number"):
        if not np.isfinite(frame[col].dropna()).all():
            raise ValueError(f"Nonfinite {col}")
    if (frame.cost <= 0).any() or (frame.out.dropna() <= 0).any():
        raise ValueError("Invalid valuation")


def prepare(rows):
    df = rows.rename(columns={"player_id":"id", "y":"year", "mins":"minutes",
                              "years":"age", "outcome":"out"}).copy()
    for col in ("id","year","minutes","goals","assists","age","cost","out"):
        df[col] = pd.to_numeric(df[col], errors="raise")
    for col in ("name","role","league"):
        df[col] = df[col].str.strip().replace("", pd.NA)
    validate(df)
    if (df.minutes < 900).any() or (df[["goals","assists"]] < 0).any().any():
        raise ValueError("Invalid appearance totals")
    df["ga"] = (90 * (df.goals + df.assists) / df.minutes).round(3)
    df = df.sort_values(["year","id"])
    cols = ["id","year","minutes","ga","league","name","role","age","cost","out"]
    return df[cols].astype(object).where(df[cols].notna(), None).to_dict("records")


def audit(reports):
    df = pd.concat([pd.DataFrame(r["players"]).assign(window=int(y))
                    for y,r in reports.items()], ignore_index=True)
    validate(df)
    if not df.year.eq(df.window).all() or (df[list(MODELS)] <= 0).any().any():
        raise ValueError("Invalid window or prediction")
    observed = df.dropna(subset=["out"])
    errors = observed[list(MODELS)].sub(observed.out, axis=0).abs()
    # Resample players, keeping repeat seasons together and weighting rows equally.
    gains = (errors.cost - errors.forecast).groupby(observed.id).agg(["sum","size"])
    draws = np.random.default_rng(17).integers(len(gains), size=(5000,len(gains)))
    delta = gains["sum"].to_numpy()[draws].sum(1) / gains["size"].to_numpy()[draws].sum(1)
    return df, errors, np.quantile(delta,[.025,.975])


def report(reports):
    df, errors, interval = audit(reports)
    scored = df.loc[errors.index]
    gain = errors.cost.mean() - errors.forecast.mean()
    yearly = errors.groupby(scored.year).mean()
    wins = (yearly.forecast < yearly.cost).sum()
    remaining = errors.loc[scored.year.ne(scored.year.min())]
    later_gain = remaining.cost.mean() - remaining.forecast.mean()
    lines = [
        "# TransferIQ | Does Ridge beat last year’s value?",
        "",
        f"Ridge lowered mean absolute error by **€{gain:.2f}m** per observed player-season "
        f"and beat the unchanged baseline in **{wins} of {len(yearly)}** test periods.",
        "",
        f"The 95% player bootstrap interval for the reduction runs from **€{interval[0]:.2f}m to €{interval[1]:.2f}m**.",
    ]
    if interval[0] <= 0 <= interval[1]:
        lines.append("That range includes zero. The sample favors Ridge, but a repeatable improvement remains uncertain.")
    lines.extend([
        "",
        "## One-year forecast errors",
        "",
        "Mean absolute error in millions of euros. Lower is better. Each model uses the same observed outcomes.",
        "",
        "| June cohort | Scored / eligible | Unchanged | Ridge | Random forest | XGBoost |",
        "|---|---:|---:|---:|---:|---:|",
    ])
    for y, part in [*df.groupby("year"), ("Pooled", df)]:
        e = errors.loc[part.index.intersection(errors.index)]
        if e.empty:
            raise ValueError("No scored outcomes")
        cells = [f"{v:.2f}" for v in e.mean()]
        cells[e.mean().argmin()] = "**" + cells[e.mean().argmin()] + "**"
        lines.append(f"| {y} | {len(e)} / {len(part)} | " + " | ".join(cells) + " |")
    lines.extend([
        "",
        "## Where the comparison can go wrong",
        "",
        f"- **Missing outcomes.** {len(df)-len(errors)} forecasts have no follow-up valuation. "
        "They count toward eligibility but never receive zero as a substitute. Players who disappear from the data may follow different trajectories.",
        f"- **Sensitivity check.** The earliest cohort has follow-up values for only "
        f"{len(errors.loc[scored.year.eq(scored.year.min())])} of {df.year.eq(df.year.min()).sum()} players. "
        f"Excluding that cohort changes the pooled Ridge improvement to €{later_gain:.2f}m. "
        "This check cannot correct for missing valuations.",
        f"- **Repeated players.** {len(errors)} observations represent {scored.id.nunique()} players. "
        "Each of 5,000 paired bootstrap draws samples players with replacement and keeps all their seasons together. "
        "The interval uses the 2.5th and 97.5th percentiles of baseline MAE minus Ridge MAE (seed 17). "
        "It holds predictions fixed and cannot measure future market shocks or variation from retraining.",
        "- **Timing.** Each June model uses earlier cohorts and training-only scaling. "
        "The archive assigns positions retrospectively, so a historical position may differ. "
        "Pooled scores weight each observed player-season equally. Selecting a model on these years warrants a fresh test before deployment.",
        "",
        "## Reproduce",
        "",
        "Use Python 3.12 with pandas 3.0.1 and NumPy 2.3.5. Run `python evaluation.py` "
        "on the included forecasts, then `python -m unittest test_evaluation`. "
        "To retrain from the source archive, also install DuckDB 2.0.1, scikit-learn 1.6.1 and XGBoost 2.1.4. "
        "Run `python forecast.py path/to/transfermarkt-datasets.duckdb` first. "
        "DuckDB joins appearances and valuations. Pandas standardizes fields, rejects duplicate player-seasons, "
        "checks missing features and computes goals plus assists per 90 minutes.",
    ])
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    root = Path(__file__).parent
    data = json.loads((root / "forecasts.json").read_text(encoding="utf8"))
    (root / "EVALUATION.md").write_text(report(data), encoding="utf8")
