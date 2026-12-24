"""Leave one reported deal out. All amounts are millions of euros."""
import csv, json, statistics
from pathlib import Path

root = Path(__file__).parent

def predict(train, value):
    x, y = zip(*train)
    slope, intercept = statistics.linear_regression(x, y)
    return max(0, intercept + slope * value)

def evaluate(rows):
    deals = [(float(r["value_m"]), float(r["fee_m"])) for r in rows
             if float(r["fee_m"] or 0) > 0]
    errors = []
    for i, (value, fee) in enumerate(deals):
        estimate = predict(deals[:i] + deals[i+1:], value)
        errors.append((abs(value-fee), abs(estimate-fee)))
    baseline, model = map(statistics.mean, zip(*errors))
    return dict(n=len(deals), baseline=round(baseline,2), model=round(model,2))

if __name__ == "__main__":
    with (root/"players.csv").open(encoding="utf-8-sig") as f:
        report = evaluate(list(csv.DictReader(f)))
    print(report)
    (root/"evaluation.js").write_text("const evaluation = "+json.dumps(report)+";\n")
