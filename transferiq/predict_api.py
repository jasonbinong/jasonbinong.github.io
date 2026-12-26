"""Scenario service for the frozen 2025 Ridge model. Values in EUR millions."""
import json
from math import log, exp
from pathlib import Path
from typing import Literal
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="TransferIQ | June 2025 scenario lab")
model = json.loads(Path(__file__).with_name("shap.json").read_bytes())["2025"]
leagues = ["L1","FR1","IT1","GB1","ES1"]
roles = ["Centre-Forward","Left Winger","Right Winger","Second Striker","Attacking Midfield"]

class Scenario(BaseModel):
    age: int = Field(ge=18, le=25)
    cost: float = Field(ge=.001, le=300)
    minutes: int = Field(ge=900, le=5000)
    ga: float = Field(ge=0, le=5, description="Goals plus assists per 90 minutes")
    league: Literal["L1","FR1","IT1","GB1","ES1"]
    role: Literal["Centre-Forward","Left Winger","Right Winger","Second Striker","Attacking Midfield"]

@app.post("/predict")
def predict(row: Scenario):
    x = [log(row.cost), row.age, log(row.minutes), row.ga]
    x.extend(row.league == l for l in leagues)
    x.extend(row.role == r for r in roles)
    terms = [(v-m)*w/s for v,m,w,s in zip(x,model["mean"],model["weights"],model["scale"],strict=True)]
    values = terms[:4] + [sum(terms[4:9]), sum(terms[9:])]
    return {"model_year":2025, "forecast_eur_m":round(row.cost*exp(model["base"]+sum(values)),3),
            "base_log_growth":model["base"], "shap_log_growth":dict(zip(model["effects"],values,strict=True))}
