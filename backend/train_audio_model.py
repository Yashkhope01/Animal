import argparse
import logging
import pickle
from pathlib import Path
from collections import Counter

import numpy as np

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

CLASS_LABELS = ["aggressive", "calm", "fear"]
AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac", ".webm"}


def collect_dataset(data_dir: str):
    from audio_classifier import PetAudioClassifier

    clf = object.__new__(PetAudioClassifier)
    clf._librosa = __import__("librosa")

    X, y = [], []
    data_path = Path(data_dir)

    for emotion in CLASS_LABELS:
        emotion_dir = data_path / emotion

        if not emotion_dir.exists():
            logger.warning("Skipping missing dir: %s", emotion_dir)
            continue

        files = [f for f in emotion_dir.iterdir() if f.suffix.lower() in AUDIO_EXTENSIONS]

        logger.info("Processing %d files for '%s'", len(files), emotion)

        for file in files:
            try:
                with open(file, "rb") as f:
                    features = clf.extract_features(f.read())

                X.append(features)
                y.append(emotion)
                logger.info("✅ %s", file.name)

            except Exception as e:
                logger.warning("❌ %s — %s", file.name, e)

    return np.array(X), np.array(y)


# 🔥 Balance dataset
def balance_dataset(X, y):
    from sklearn.utils import resample

    data = list(zip(X, y))
    counts = Counter(y)
    max_count = max(counts.values())

    balanced = []

    for label in counts:
        samples = [d for d in data if d[1] == label]
        resampled = resample(samples, replace=True, n_samples=max_count, random_state=42)
        balanced.extend(resampled)

    X_bal, y_bal = zip(*balanced)
    return np.array(X_bal), np.array(y_bal)


def train(data_dir="audio_data", output_path="pet_sound_model.pkl"):
    from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
    from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
    from sklearn.preprocessing import StandardScaler
    from sklearn.svm import SVC
    from sklearn.metrics import classification_report, confusion_matrix
    from sklearn.utils import shuffle

    logger.info("Loading dataset...")
    X, y = collect_dataset(data_dir)

    if len(X) == 0:
        logger.error("No data found!")
        return

    logger.info("Original distribution: %s", Counter(y))

    # 🔥 Balance dataset
    X, y = balance_dataset(X, y)
    logger.info("Balanced distribution: %s", Counter(y))

    # Shuffle
    X, y = shuffle(X, y, random_state=42)

    # Split
    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    # Scale
    scaler = StandardScaler()
    X_tr = scaler.fit_transform(X_tr)
    X_te = scaler.transform(X_te)

    # Models with balancing
    candidates = {
        "RandomForest": RandomForestClassifier(
            n_estimators=300,
            max_depth=20,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1
        ),
        "GradientBoosting": GradientBoostingClassifier(
            n_estimators=200,
            max_depth=6,
            learning_rate=0.05,
            random_state=42
        ),
        "SVM": SVC(
            kernel="rbf",
            C=10,
            gamma="scale",
            probability=True,
            class_weight="balanced",
            random_state=42
        ),
    }

    min_class_count = min(Counter(y_tr).values())
    n_splits = max(2, min(5, min_class_count))
    cv = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)

    best_model = None
    best_score = 0
    best_name = ""

    for name, model in candidates.items():
        scores = cross_val_score(model, X_tr, y_tr, cv=cv)
        logger.info("%s → %.3f", name, scores.mean())

        if scores.mean() > best_score:
            best_score = scores.mean()
            best_model = model
            best_name = name

    logger.info("Best model: %s", best_name)

    # Train best model
    best_model.fit(X_tr, y_tr)

    # Evaluate
    y_pred = best_model.predict(X_te)

    print("\n=== CLASSIFICATION REPORT ===")
    print(classification_report(y_te, y_pred))

    print("\n=== CONFUSION MATRIX ===")
    print(confusion_matrix(y_te, y_pred))

    # Save model
    with open(output_path, "wb") as f:
        pickle.dump({
            "model": best_model,
            "scaler": scaler,
            "classes": CLASS_LABELS
        }, f)

    logger.info("✅ Model saved at %s", output_path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", default="audio_data")
    parser.add_argument("--output", default="pet_sound_model.pkl")

    args = parser.parse_args()
    train(args.data_dir, args.output)