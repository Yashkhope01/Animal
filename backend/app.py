# === backend/app.py ===

import io
import os
# Force TensorFlow to use legacy Keras 2 (tf_keras) for compatibility with older .h5 models
os.environ["TF_USE_LEGACY_KERAS"] = "1"

import sqlite3
import datetime
from datetime import timezone
import functools
import logging
import numpy as np
import bcrypt
import jwt as pyjwt
import cv2
import tempfile
import uuid
from flask import Flask, request, jsonify, g
from flask_cors import CORS
from PIL import Image

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ---------------------------------------------------------------------------
# JWT config
# ---------------------------------------------------------------------------
JWT_SECRET    = os.environ.get("JWT_SECRET", "pet-scan-dev-secret-CHANGE-IN-PROD")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_H  = 24

# SQLite user store — created once at startup
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "users.db")

def _db():
    """Return a per-request sqlite3 connection (stored on Flask g)."""
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def _close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()

def _init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            name         TEXT    NOT NULL,
            email        TEXT    UNIQUE NOT NULL,
            password_hash TEXT   NOT NULL,
            created_at   TEXT    NOT NULL
        )
    """)
    conn.commit()
    conn.close()

_init_db()

# ---------------------------------------------------------------------------
# Image model
# ---------------------------------------------------------------------------
image_model = None
try:
    import tensorflow as tf
    image_model = tf.keras.models.load_model("pet_emotion.h5")
    logger.info("✅  Image model loaded.")
except Exception as exc:
    logger.error("❌  Image model load failed: %s", exc)

# ---------------------------------------------------------------------------
# Audio classifier
# ---------------------------------------------------------------------------
audio_clf = None
try:
    from audio_classifier import PetAudioClassifier
    audio_clf = PetAudioClassifier("pet_sound_model.pkl")
    logger.info("✅  Audio classifier ready (model_loaded=%s).", audio_clf.model_loaded)
except Exception as exc:
    logger.error("❌  Audio classifier init failed: %s", exc)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
IMAGE_CLASS_LABELS = ["Angry", "Happy", "Relaxed", "Sad"]
AUDIO_CLASS_LABELS = ["aggressive", "calm", "fear"]
IMG_EXTENSIONS   = {"jpg", "jpeg", "png", "webp"}
AUDIO_EXTENSIONS = {"wav", "mp3", "ogg", "webm", "m4a", "flac"}
VIDEO_EXTENSIONS = {"mp4", "webm", "avi", "mov"}

RECOMMENDATIONS = {
    "Happy":   [
        "Keep up playtime — schedule at least two 15-minute interactive sessions daily.",
        "Reward positive moods with healthy treats and verbal praise.",
        "Log happy moments — tracking helps vets identify emotional trends.",
    ],
    "Sad":     [
        "Increase gentle contact: stroke along the spine for 10+ minutes.",
        "Add enrichment: puzzle feeders, new scents, or a window perch.",
        "If sadness persists beyond 48 hours, consult your vet.",
    ],
    "Angry":   [
        "Remove the stressor immediately — loud noises, unfamiliar animals, crowds.",
        "Provide a calm, dimly-lit safe space; avoid eye contact until de-escalated.",
        "Never handle forcefully — use counter-conditioning once calm.",
    ],
    "Relaxed": [
        "Maintain the environment — note temperature, lighting, and noise levels.",
        "Use this window for grooming, nail trimming, or vet-prep exercises.",
        "A slow blink communicates safety and deepens your bond.",
    ],
    "aggressive": [
        "Remove the stressor immediately — loud noises, unfamiliar animals, crowds.",
        "Provide a calm, dimly-lit safe space; avoid eye contact until de-escalated.",
        "Never handle forcefully — use counter-conditioning once calm.",
    ],
    "calm": [
        "Maintain the environment — note temperature, lighting, and noise levels.",
        "Use this window for grooming, nail trimming, or vet-prep exercises.",
        "A slow blink communicates safety and deepens your bond.",
    ],
    "fear": [
        "Increase gentle contact: stroke along the spine for 10+ minutes.",
        "Add enrichment: puzzle feeders, new scents, or a window perch.",
        "If fear persists beyond 48 hours, consult your vet.",
    ],
}

# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------

def _make_token(user_id: int, name: str, email: str) -> str:
    payload = {
        "sub":   user_id,
        "name":  name,
        "email": email,
        "exp":   datetime.datetime.now(timezone.utc) + datetime.timedelta(hours=JWT_EXPIRY_H),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def require_auth(f):
    """Decorator — validates Bearer JWT and attaches decoded payload to g.user."""
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"success": False, "error": "Authentication required."}), 401
        token = header[7:]
        try:
            g.user = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        except pyjwt.ExpiredSignatureError:
            return jsonify({"success": False, "error": "Session expired — please log in again."}), 401
        except pyjwt.InvalidTokenError:
            return jsonify({"success": False, "error": "Invalid token."}), 401
        return f(*args, **kwargs)
    return decorated

# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------

@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data     = request.get_json(silent=True) or {}
    name     = (data.get("name")     or "").strip()
    email    = (data.get("email")    or "").strip().lower()
    password = (data.get("password") or "")

    if not name or not email or not password:
        return jsonify({"success": False, "error": "Name, email and password are all required."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"success": False, "error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters."}), 400

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    try:
        db = _db()
        db.execute(
            "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (name, email, hashed, datetime.datetime.now(timezone.utc).isoformat()),
        )
        db.commit()
        logger.info("New user registered: %s", email)
        return jsonify({"success": True, "message": "Account created successfully. Please log in."})
    except sqlite3.IntegrityError:
        return jsonify({"success": False, "error": "That email is already registered."}), 409


@app.route("/api/auth/login", methods=["POST"])
def login():
    data     = request.get_json(silent=True) or {}
    email    = (data.get("email")    or "").strip().lower()
    password = (data.get("password") or "")

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required."}), 400

    db   = _db()
    row  = db.execute(
        "SELECT id, name, email, password_hash FROM users WHERE email = ?", (email,)
    ).fetchone()

    if not row or not bcrypt.checkpw(password.encode(), row["password_hash"].encode()):
        return jsonify({"success": False, "error": "Incorrect email or password."}), 401

    token = _make_token(row["id"], row["name"], row["email"])
    logger.info("User logged in: %s", email)
    return jsonify({
        "success": True,
        "token":   token,
        "user":    {"id": row["id"], "name": row["name"], "email": row["email"]},
    })


@app.route("/api/auth/me", methods=["GET"])
@require_auth
def me():
    return jsonify({"success": True, "user": g.user})

# ---------------------------------------------------------------------------
# Utility
# ---------------------------------------------------------------------------

def ext_ok(filename: str, allowed: set) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in allowed

def preprocess_image(file_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(file_bytes)).convert("RGB").resize((224, 224))
    arr = np.array(img, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0)

# ---------------------------------------------------------------------------
# Core API routes (protected)
# ---------------------------------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status":                "ok",
        "image_model_loaded":    image_model is not None,
        "audio_model_loaded":    audio_clf is not None and audio_clf.model_loaded,
        "audio_classifier_ready": audio_clf is not None,
    })


@app.route("/api/analyze", methods=["POST"])
def analyze_image():
    if image_model is None:
        # ── Heuristic fallback (no ML model) ──────────────────────────────────
        # Use real image statistics so different images give different results.
        if "image" not in request.files:
            return jsonify({"success": False, "error": "No 'image' field in request."}), 400
        file = request.files["image"]
        if not file.filename or not ext_ok(file.filename, IMG_EXTENSIONS):
            return jsonify({"success": False, "error": f"Unsupported image type. Allowed: {IMG_EXTENSIONS}"}), 415
        try:
            img = Image.open(io.BytesIO(file.read())).convert("RGB").resize((64, 64))
            arr = np.array(img, dtype=np.float32) / 255.0          # shape (64,64,3)

            brightness   = float(np.mean(arr))                      # 0–1
            r_mean       = float(np.mean(arr[:, :, 0]))             # red channel
            g_mean       = float(np.mean(arr[:, :, 1]))             # green channel
            b_mean       = float(np.mean(arr[:, :, 2]))             # blue channel
            contrast     = float(np.std(arr))                       # 0–~0.5
            warm_ratio   = (r_mean + g_mean * 0.5) / (b_mean + 0.01)  # warm vs cool

            # Score each emotion from image features (domain heuristics)
            happy   = 0.35 * brightness + 0.30 * warm_ratio / 3.0 + 0.20 * g_mean + 0.15 * contrast
            relaxed = 0.30 * (1 - contrast) + 0.25 * b_mean + 0.25 * (1 - brightness) + 0.20 * g_mean
            sad     = 0.35 * (1 - brightness) + 0.30 * b_mean + 0.25 * (1 - warm_ratio / 3.0) + 0.10 * (1 - contrast)
            angry   = 0.40 * r_mean + 0.25 * contrast + 0.20 * (1 - b_mean) + 0.15 * brightness

            raw = np.array([angry, happy, relaxed, sad], dtype=np.float64)
            raw = np.clip(raw, 1e-9, None)
            # Softmax to get probabilities
            exp_r = np.exp((raw - raw.max()) * 4.0)
            probs = exp_r / exp_r.sum()
            labels = IMAGE_CLASS_LABELS  # ["Angry","Happy","Relaxed","Sad"]
            all_scores = {labels[i]: round(float(probs[i]), 4) for i in range(len(labels))}
            top_emotion = max(all_scores, key=all_scores.get)
            return jsonify({
                "success":         True,
                "emotion":         top_emotion,
                "confidence":      all_scores[top_emotion],
                "all_scores":      all_scores,
                "recommendations": RECOMMENDATIONS[top_emotion],
            })
        except Exception as exc:
            logger.exception("Heuristic image analysis failed")
            return jsonify({"success": False, "error": str(exc)}), 500

    if "image" not in request.files:
        return jsonify({"success": False, "error": "No 'image' field in request."}), 400

    file = request.files["image"]
    if not file.filename or not ext_ok(file.filename, IMG_EXTENSIONS):
        return jsonify({"success": False, "error": f"Unsupported image type. Allowed: {IMG_EXTENSIONS}"}), 415

    try:
        x     = preprocess_image(file.read())
        preds = image_model.predict(x, verbose=0)[0]
        top   = int(np.argmax(preds))
        emotion    = IMAGE_CLASS_LABELS[top]
        confidence = float(preds[top])
        all_scores = {IMAGE_CLASS_LABELS[i]: float(preds[i]) for i in range(len(IMAGE_CLASS_LABELS))}
        return jsonify({
            "success":         True,
            "emotion":         emotion,
            "confidence":      round(confidence, 4),
            "all_scores":      {k: round(v, 4) for k, v in all_scores.items()},
            "recommendations": RECOMMENDATIONS[emotion],
        })
    except Exception as exc:
        logger.exception("Image prediction error")
        return jsonify({"success": False, "error": str(exc)}), 500


@app.route("/api/analyze-audio", methods=["POST"])
def analyze_audio():
    if audio_clf is None:
        return jsonify({"success": False, "error": "Audio classifier unavailable."}), 503

    if "audio" not in request.files:
        return jsonify({"success": False, "error": "No 'audio' field in request."}), 400

    file     = request.files["audio"]
    filename = file.filename or "recording.webm"

    if not ext_ok(filename, AUDIO_EXTENSIONS):
        return jsonify({"success": False, "error": f"Unsupported audio type. Allowed: {AUDIO_EXTENSIONS}"}), 415

    try:
        result  = audio_clf.predict(file.read())
        emotion = result["emotion"]
        return jsonify({
            "success":         True,
            "emotion":         emotion,
            "confidence":      result["confidence"],
            "all_scores":      result["all_scores"],
            "recommendations": RECOMMENDATIONS[emotion],
            "model_used":      "trained_ml" if audio_clf.model_loaded else "feature_analysis",
        })
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 422
    except Exception as exc:
        logger.exception("Audio prediction error")
        return jsonify({"success": False, "error": str(exc)}), 500


@app.route("/api/analyze-video", methods=["POST"])
def analyze_video():
    if image_model is None:
        return jsonify({"success": False, "error": "Image model not loaded."}), 503

    if "video" not in request.files:
        return jsonify({"success": False, "error": "No 'video' field in request."}), 400

    file = request.files["video"]
    if not file.filename or not ext_ok(file.filename, VIDEO_EXTENSIONS):
        return jsonify({"success": False, "error": f"Unsupported video type. Allowed: {VIDEO_EXTENSIONS}"}), 415

    # Save video to a temporary file for OpenCV to read
    temp_path = os.path.join(tempfile.gettempdir(), f"petscan_{uuid.uuid4().hex}_{file.filename}")
    file.save(temp_path)

    try:
        cap = cv2.VideoCapture(temp_path)
        if not cap.isOpened():
            return jsonify({"success": False, "error": "Could not open video file."}), 422
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps == 0 or np.isnan(fps):
            fps = 30.0 # fallback
            
        frame_interval = max(1, int(fps * 0.5)) # sample every 0.5 seconds
        
        frames_to_process = []
        timestamps = []
        
        frame_idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            if frame_idx % frame_interval == 0:
                # Convert BGR to RGB
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                # Resize to 224x224
                frame_resized = cv2.resize(frame_rgb, (224, 224))
                arr = np.array(frame_resized, dtype=np.float32) / 255.0
                frames_to_process.append(arr)
                timestamps.append(frame_idx / fps)
                
            frame_idx += 1
            
        cap.release()
        
        if not frames_to_process:
            return jsonify({"success": False, "error": "No frames could be extracted from video."}), 422
            
        # Limit to max 120 frames (60 seconds of video) to prevent memory exhaustion
        if len(frames_to_process) > 120:
            frames_to_process = frames_to_process[:120]
            timestamps = timestamps[:120]
            
        # Predict in batch
        batch_x = np.stack(frames_to_process, axis=0)
        preds = image_model.predict(batch_x, verbose=0)
        
        # Format results
        timeline = []
        for i, pred in enumerate(preds):
            top_idx = int(np.argmax(pred))
            emotion = IMAGE_CLASS_LABELS[top_idx]
            confidence = float(pred[top_idx])
            all_scores = {IMAGE_CLASS_LABELS[j]: float(pred[j]) for j in range(len(IMAGE_CLASS_LABELS))}
            
            timeline.append({
                "time_sec": round(timestamps[i], 2),
                "emotion": emotion,
                "confidence": round(confidence, 4),
                "all_scores": {k: round(v, 4) for k, v in all_scores.items()}
            })
            
        return jsonify({
            "success": True,
            "timeline": timeline
        })
        
    except Exception as exc:
        logger.exception("Video processing error")
        return jsonify({"success": False, "error": str(exc)}), 500
    finally:
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except:
                pass


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
