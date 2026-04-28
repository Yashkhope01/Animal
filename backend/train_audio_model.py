# === backend/train_audio_model.py ===
"""
Train a pet emotion audio classifier.

Dataset folder structure (place inside backend/):
  audio_data/
    Happy/   *.wav  *.mp3  *.ogg  *.flac  *.m4a
    Sad/     ...
    Angry/   ...
    Relaxed/ ...

Usage:
    python train_audio_model.py --data-dir audio_data --output pet_sound_model.pkl

After training, pet_sound_model.pkl is auto-detected by app.py on the next
Flask reload and used for all /api/analyze-audio requests.
"""

import argparse
import logging
import pickle
from pathlib import Path

import numpy as np

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

CLASS_LABELS = ["Angry", "Happy", "Relaxed", "Sad"]
AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac", ".webm"}


def collect_dataset(data_dir: str):
    from audio_classifier import PetAudioClassifier

    # Build a bare classifier instance (no model loading needed here)
    clf = object.__new__(PetAudioClassifier)
    clf.model = None
    clf.scaler = None
    clf.model_loaded = False
    clf.model_path = ""
    import librosa  # noqa: F401  — just verify import
    clf._librosa = librosa

    X, y = [], []
    data_path = Path(data_dir)

    for emotion in CLASS_LABELS:
        emotion_dir = data_path / emotion
        if not emotion_dir.exists():
            logger.warning("Directory not found — skipping: %s", emotion_dir)
            continue

        files = [f for f in emotion_dir.iterdir() if f.suffix.lower() in AUDIO_EXTENSIONS]
        logger.info("Processing %d files for '%s' ...", len(files), emotion)

        for audio_file in files:
            try:
                with open(audio_file, "rb") as fh:
                    features = clf.extract_features(fh.read())
                X.append(features)
                y.append(emotion)
                logger.info("  ✅  %s", audio_file.name)
            except Exception as exc:
                logger.warning("  ❌  %s — %s", audio_file.name, exc)

    return np.array(X), np.array(y)


def train(data_dir: str = "audio_data", output_path: str = "pet_sound_model.pkl"):
    from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
    from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
    from sklearn.preprocessing import StandardScaler
    from sklearn.svm import SVC

    logger.info("Loading dataset from: %s", data_dir)
    X, y = collect_dataset(data_dir)

    if len(X) == 0:
        logger.error(
            "No audio files found.\n"
            "Create audio_data/{Happy,Sad,Angry,Relaxed}/ and add audio files."
        )
        return

    unique, counts = np.unique(y, return_counts=True)
    logger.info("Dataset: %d samples — %s", len(X), dict(zip(unique, counts)))

    if len(unique) < 2:
        logger.error("Need at least 2 emotion classes to train.")
        return

    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_tr)
    X_te_s = scaler.transform(X_te)

    candidates = {
        "RandomForest": RandomForestClassifier(
            n_estimators=200, max_depth=15, random_state=42, n_jobs=-1
        ),
        "GradientBoosting": GradientBoostingClassifier(
            n_estimators=150, max_depth=5, learning_rate=0.05, random_state=42
        ),
        "SVM-RBF": SVC(
            kernel="rbf", C=10, gamma="scale", probability=True, random_state=42
        ),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    best_name, best_model, best_cv = None, None, 0.0

    for name, model in candidates.items():
        scores = cross_val_score(model, X_tr_s, y_tr, cv=cv, scoring="accuracy")
        logger.info("  %s  →  CV %.3f ± %.3f", name, scores.mean(), scores.std())
        if scores.mean() > best_cv:
            best_cv, best_name, best_model = scores.mean(), name, model

    logger.info("Best model: %s (CV %.3f)", best_name, best_cv)
    best_model.fit(X_tr_s, y_tr)
    test_acc = best_model.score(X_te_s, y_te)
    logger.info("Test accuracy: %.3f", test_acc)

    with open(output_path, "wb") as fh:
        pickle.dump(
            {"model": best_model, "scaler": scaler, "classes": CLASS_LABELS},
            fh,
        )
    logger.info("✅  Model saved → %s", output_path)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Train pet audio emotion classifier")
    ap.add_argument("--data-dir", default="audio_data", help="Root of labelled audio dataset")
    ap.add_argument("--output", default="pet_sound_model.pkl", help="Output model path")
    args = ap.parse_args()
    train(args.data_dir, args.output)
