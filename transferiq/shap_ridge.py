"""Exact interventional SHAP for standardized linear Ridge on log growth."""
import numpy as np

def explain(X, Z, beta, groups):
    # Under independent masking, each linear term contributes its deviation
    # from its training expectation. Sum one-hot terms within a category.
    phi = (Z - X.mean(axis=0)) * beta
    return {k: phi[:, cols].sum(axis=1) for k, cols in groups.items()}

def export(X, Z, beta, target, groups, mu, sd):
    parts = explain(X, Z, beta, groups)
    base = float(target.mean() + X.mean(axis=0) @ beta)
    np.testing.assert_allclose(base + sum(parts.values()), Z @ beta + target.mean(), atol=1e-10)
    return dict(base=base, mean=mu.tolist(), scale=sd.tolist(), weights=beta.tolist(), effects={k:v.round(8).tolist() for k,v in parts.items()})
