import csv
import hashlib
import os
import sys
import time
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split

# Ensure the backend folder is accessible for feature extraction
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from backend.app.services.feature_extractor import extract_features

print("Booting PhishX V4 Leakage-Free Training Pipeline...")

csv_path = os.path.join(os.path.dirname(__file__), "phishing_site_urls.csv")
print(f"1. Loading and deduplicating dataset from {csv_path}...")

seen_urls = set()
urls = []
targets = []
raw_count = 0

with open(csv_path, "r", encoding="utf-8", errors="replace", newline="") as f:
    reader = csv.DictReader(f)
    for row in reader:
        url = row.get("URL")
        label = row.get("Label")
        if not url or not label:
            continue
        raw_count += 1
        # Deduplicate raw dataset before any sampling or splitting (keep='first')
        if url in seen_urls:
            continue
        seen_urls.add(url)
        urls.append(url)
        targets.append(1 if str(label).strip().lower() == "bad" else 0)

urls = np.array(urls, dtype=object)
y = np.array(targets, dtype=np.int64)

n_safe_dedup = int(np.sum(y == 0))
n_phish_dedup = int(np.sum(y == 1))
print(f"   Raw non-null rows: {raw_count}")
print(f"   Deduplicated rows: {len(y)} (removed {raw_count - len(y)} duplicate URLs)")
print(f"   Deduplicated Safe (0):     {n_safe_dedup} ({n_safe_dedup / len(y) * 100:.2f}%)")
print(f"   Deduplicated Phishing (1): {n_phish_dedup} ({n_phish_dedup / len(y) * 100:.2f}%)")

print("2. Extracting 22 stateless per-URL features...")
t_fe = time.perf_counter()
X = np.array([extract_features(u) for u in urls], dtype=np.float64)
print(f"   Extracted {X.shape[1]} features for {X.shape[0]} rows in {time.perf_counter() - t_fe:.2f}s")

print("3. Performing realistic stratified 80/20 train-test split (before resampling)...")
X_train, X_test, y_train, y_test, urls_train, urls_test = train_test_split(
    X, y, urls, test_size=0.2, stratify=y, random_state=42
)

print(
    f"   Train (raw): {len(y_train)} | Safe={int(np.sum(y_train == 0))} "
    f"({np.mean(y_train == 0) * 100:.2f}%) | Phishing={int(np.sum(y_train == 1))} "
    f"({np.mean(y_train == 1) * 100:.2f}%)"
)
print(
    f"   Test (untouched): {len(y_test)} | Safe={int(np.sum(y_test == 0))} "
    f"({np.mean(y_test == 0) * 100:.2f}%) | Phishing={int(np.sum(y_test == 1))} "
    f"({np.mean(y_test == 1) * 100:.2f}%)"
)

print("4. Balancing training set only (undersampling majority Safe class)...")
rng = np.random.RandomState(42)
train_phish_idx = np.where(y_train == 1)[0]
train_safe_idx = np.where(y_train == 0)[0]
sampled_safe_idx = rng.choice(train_safe_idx, size=len(train_phish_idx), replace=False)
bal_idx = np.concatenate([train_phish_idx, sampled_safe_idx])
rng.shuffle(bal_idx)

X_train_bal = X_train[bal_idx]
y_train_bal = y_train[bal_idx]
print(
    f"   Balanced Train: {len(y_train_bal)} | Safe={int(np.sum(y_train_bal == 0))} (50.00%) | "
    f"Phishing={int(np.sum(y_train_bal == 1))} (50.00%)"
)

print("5. Training pruned RandomForestClassifier (n_estimators=50, max_depth=18, min_samples_leaf=5, oob_score=True)...")
model = RandomForestClassifier(
    n_estimators=50,
    max_depth=18,
    min_samples_leaf=5,
    oob_score=True,
    n_jobs=-1,
    random_state=42,
)
model.fit(X_train_bal, y_train_bal)
print(f"   OOB Score: {model.oob_score_:.6f}")

print("6. Evaluating on untouched imbalanced test set...")
y_pred = model.predict(X_test)
phish_idx = list(model.classes_).index(1)
y_prob = model.predict_proba(X_test)[:, phish_idx]

prec = precision_score(y_test, y_pred, pos_label=1)
rec = recall_score(y_test, y_pred, pos_label=1)
f1 = f1_score(y_test, y_pred, pos_label=1)
pr_auc = average_precision_score(y_test, y_prob)
tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()

fpr_arr, tpr_arr, thresh_arr = roc_curve(y_test, y_prob, pos_label=1)
i95 = np.where(tpr_arr >= 0.95)[0][0]
thr95 = thresh_arr[i95]
y_pred_95 = (y_prob >= thr95).astype(int)
tn95, fp95, fn95, tp95 = confusion_matrix(y_test, y_pred_95).ravel()
fpr95 = fp95 / (fp95 + tn95)

print(f"   Precision (Phishing): {prec:.6f}")
print(f"   Recall (Phishing):    {rec:.6f}")
print(f"   F1-Score (Phishing):  {f1:.6f}")
print(f"   PR-AUC:               {pr_auc:.6f}")
print(f"   Confusion Matrix:     TP={tp}, FP={fp}, TN={tn}, FN={fn}")
print(f"   FPR @ >=95% Recall:   {fpr95:.6f} ({fpr95 * 100:.2f}%) at threshold={thr95:.6f}")

out_path = os.path.join(os.path.dirname(__file__), "phishing_model.pkl")
joblib.dump(model, out_path, compress=3)
size_mb = os.path.getsize(out_path) / (1024 * 1024)
with open(out_path, "rb") as mf:
    sha256_hash = hashlib.sha256(mf.read()).hexdigest()

print(f"7. Saved compressed model to {out_path}")
print(f"   Model size: {size_mb:.4f} MB")
print(f"   SHA-256:    {sha256_hash}")
