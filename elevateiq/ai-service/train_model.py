"""
ElevateIQ — Random Forest Model Trainer
Trains a failure prediction model on synthetic elevator sensor data.
Saves the trained model and scaler to disk for use by the prediction API.
"""

import pandas as pd
import numpy as np
import joblib
import os
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score

# ── Features used for prediction ──────────────────────────────────────────────
FEATURES = [
    'motor_temperature',
    'vibration_level',
    'brake_pad_wear',
    'trips_today',
    'door_cycles_today',
    'load_avg_kg',
    'num_fault_codes',
    'health_score',
    'age_years'
]

def train():
    print("[...] Loading training data...")

    if not os.path.exists('data/training_data.csv'):
        print("[ERR] training_data.csv not found. Run generate_data.py first.")
        return

    df = pd.read_csv('data/training_data.csv')
    print(f"   {len(df)} records loaded | {df['failed'].sum()} failures")

    X = df[FEATURES]
    y = df['failed']

    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # ── Train Random Forest ────────────────────────────────────────────────────
    print("\n[ML] Training Random Forest Classifier...")
    rf = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
        class_weight='balanced'
    )
    rf.fit(X_train_scaled, y_train)

    # ── Evaluate ──────────────────────────────────────────────────────────────
    y_pred = rf.predict(X_test_scaled)
    y_prob = rf.predict_proba(X_test_scaled)[:, 1]

    print("\n[RESULTS] Model Performance:")
    print(f"   Accuracy : {(y_pred == y_test).mean()*100:.1f}%")
    print(f"   ROC-AUC  : {roc_auc_score(y_test, y_prob):.4f}")
    print("\n" + classification_report(y_test, y_pred, target_names=['Normal', 'Failure']))

    # ── Feature Importance ────────────────────────────────────────────────────
    importances = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=False)
    print("\n[IMPORTANCE] Feature Importance:")
    for feat, imp in importances.items():
        bar = '#' * int(imp * 40)
        print(f"   {feat:<25} {bar} {imp:.3f}")

    # ── Save model + scaler ───────────────────────────────────────────────────
    os.makedirs('model', exist_ok=True)
    joblib.dump(rf, 'model/failure_model.pkl')
    joblib.dump(scaler, 'model/scaler.pkl')
    joblib.dump(FEATURES, 'model/features.pkl')

    print("\n[OK] Model saved to model/failure_model.pkl")
    print("[OK] Scaler saved to model/scaler.pkl")
    print("\n[RUN] uvicorn main:app --reload --port 8000")

if __name__ == '__main__':
    train()
