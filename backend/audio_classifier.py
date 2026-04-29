# === backend/audio_classifier.py ===

import io
import os
import pickle
import logging
import subprocess
import tempfile
import numpy as np

logger = logging.getLogger(__name__)

CLASS_LABELS = ["aggressive", "calm", "fear"]


class PetAudioClassifier:

    def __init__(self, model_path: str = "pet_sound_model.pkl"):
        self.model = None
        self.scaler = None
        self.model_path = model_path
        self.model_loaded = False

        try:
            import librosa  # noqa
        except ImportError:
            raise ImportError("Install librosa: pip install librosa soundfile")

        if os.path.exists(model_path):
            try:
                with open(model_path, "rb") as fh:
                    data = pickle.load(fh)
                self.model = data["model"]
                self.scaler = data["scaler"]
                self.model_loaded = True
                logger.info("✅ Model loaded")
            except Exception as exc:
                logger.warning("Model load failed: %s", exc)
        else:
            logger.warning("No trained model found — using fallback scoring")

    # --------------------------------------------------
    # FEATURE EXTRACTION (STABILIZED)
    # --------------------------------------------------

    def extract_features(self, audio_bytes: bytes) -> np.ndarray:
        import librosa as lb

        audio_io = io.BytesIO(audio_bytes)

        try:
            y, sr = lb.load(audio_io, sr=22050, mono=True, duration=10.0)
        except Exception:
            y, sr = self._convert_with_ffmpeg(audio_bytes)
            if y is None:
                raise ValueError("Unsupported audio format")

        if len(y) < int(sr * 0.3):
            raise ValueError("Audio too short")

        feats = []

        # MFCC
        mfccs = lb.feature.mfcc(y=y, sr=sr, n_mfcc=13)
        feats.extend(np.mean(mfccs, axis=1))
        feats.extend(np.std(mfccs, axis=1))

        # Delta
        delta = lb.feature.delta(mfccs)
        feats.extend(np.mean(delta, axis=1))

        # Spectral
        centroid = lb.feature.spectral_centroid(y=y, sr=sr)
        feats += [np.mean(centroid), np.std(centroid)]

        bandwidth = lb.feature.spectral_bandwidth(y=y, sr=sr)
        feats += [np.mean(bandwidth), np.std(bandwidth)]

        rolloff = lb.feature.spectral_rolloff(y=y, sr=sr)
        feats.append(np.mean(rolloff))

        flatness = lb.feature.spectral_flatness(y=y)
        feats += [np.mean(flatness), np.std(flatness)]

        # RMS
        rms = lb.feature.rms(y=y)
        feats += [np.mean(rms), np.std(rms), np.max(rms)]

        # ZCR
        zcr = lb.feature.zero_crossing_rate(y)
        feats += [np.mean(zcr), np.std(zcr)]

        # Tempo
        tempo, _ = lb.beat.beat_track(y=y, sr=sr)
        tempo_val = float(tempo.item()) if hasattr(tempo, "item") else float(tempo)
        feats.append(tempo_val)

        # Chroma
        chroma = lb.feature.chroma_stft(y=y, sr=sr)
        feats.extend(np.mean(chroma, axis=1))

        # Pitch (FIXED)
        try:
            f0, voiced_flag, _ = lb.pyin(
                y,
                fmin=lb.note_to_hz("C2"),
                fmax=lb.note_to_hz("C7"),
                sr=sr,
            )
            f0_voiced = f0[voiced_flag] if voiced_flag is not None else []
        except Exception:
            f0_voiced = []

        if f0_voiced is not None and len(f0_voiced) > 5:
            feats += [
                np.mean(f0_voiced),
                np.std(f0_voiced),
                np.ptp(f0_voiced),
            ]
        else:
            feats += [0.0, 0.0, 0.0]

        feats = np.array(feats, dtype=np.float32)

        # 🔥 CRITICAL FIX
        feats = np.nan_to_num(feats, nan=0.0, posinf=0.0, neginf=0.0)

        return feats

    # --------------------------------------------------
    # FFMPEG FALLBACK
    # --------------------------------------------------

    def _convert_with_ffmpeg(self, audio_bytes):
        import librosa as lb

        try:
            subprocess.run(["ffmpeg", "-version"], stdout=subprocess.DEVNULL)
        except:
            return None, None

        try:
            with tempfile.NamedTemporaryFile(delete=False) as f:
                f.write(audio_bytes)
                in_path = f.name

            out_path = in_path + ".wav"

            subprocess.run(
                ["ffmpeg", "-y", "-i", in_path, "-ar", "22050", "-ac", "1", out_path],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )

            y, sr = lb.load(out_path, sr=22050)
            return y, sr

        except:
            return None, None

    # --------------------------------------------------
    # FIXED PREDICTION
    # --------------------------------------------------

    def predict(self, audio_bytes: bytes):

        features = self.extract_features(audio_bytes)

        if self.model is not None and self.scaler is not None:

            # 🔥 FEATURE SIZE CHECK
            expected = self.scaler.mean_.shape[0]
            if features.shape[0] != expected:
                raise ValueError(
                    f"Feature mismatch: got {features.shape[0]}, expected {expected}"
                )

            scaled = self.scaler.transform(features.reshape(1, -1))
            proba = self.model.predict_proba(scaled)[0]

            # 🔥 FIXED CLASS MAPPING
            all_scores = {label: 0.0 for label in CLASS_LABELS}

            for i, cls in enumerate(self.model.classes_):
                all_scores[cls] = float(proba[i])

        else:
            all_scores = self._feature_based_predict(features)

        print("DEBUG:", all_scores)  # 🔍 debug

        top = max(all_scores, key=all_scores.get)

        return {
            "emotion": top,
            "confidence": round(all_scores[top], 4),
            "all_scores": {k: round(v, 4) for k, v in all_scores.items()},
        }

    # --------------------------------------------------
    # FIXED FALLBACK (MULTI-FEATURE HEURISTIC)
    # --------------------------------------------------

    def _feature_based_predict(self, f):
        def sigmoid(x, c, s):
            # Safe sigmoid to avoid overflow
            val = -s * (x - c)
            if val > 100: return 0.0
            if val < -100: return 1.0
            return 1.0 / (1.0 + np.exp(val))

        rms_mean      = f[46] if len(f) > 46 else 0.0
        centroid_mean = f[39] if len(f) > 39 else 0.0
        centroid_std  = f[40] if len(f) > 40 else 0.0
        flatness_mean = f[44] if len(f) > 44 else 0.0
        zcr_mean      = f[49] if len(f) > 49 else 0.0
        zcr_std       = f[50] if len(f) > 50 else 0.0
        tempo         = f[51] if len(f) > 51 else 0.0
        pitch_std     = f[65] if len(f) > 65 else 0.0
        pitch_range   = f[66] if len(f) > 66 else 0.0

        # AGGRESSIVE — very high energy, harsh texture, high ZCR, high centroid
        aggressive = (
            0.30 * sigmoid(rms_mean, 0.15, 20) +
            0.25 * sigmoid(zcr_mean, 0.10, 20) +
            0.20 * sigmoid(centroid_mean, 3000, 0.0005) +
            0.15 * sigmoid(flatness_mean, 0.4, 10) +
            0.10 * (1 - sigmoid(pitch_std, 20, 0.1))
        )

        # FEAR — low energy, dull centroid, low ZCR, fast or erratic tempo, narrow pitch
        fear = (
            0.30 * (1 - sigmoid(rms_mean, 0.05, 40)) +
            0.20 * (1 - sigmoid(centroid_mean, 1500, 0.001)) +
            0.20 * (1 - sigmoid(zcr_mean, 0.04, 40)) +
            0.15 * sigmoid(tempo, 120, 0.02) +
            0.15 * (1 - sigmoid(pitch_range, 100, 0.02))
        )

        # CALM — low-moderate energy, steady spectrum, very slow tempo
        calm = (
            0.30 * (1 - sigmoid(rms_mean, 0.08, 25)) +
            0.25 * (1 - sigmoid(zcr_std, 0.02, 50)) +
            0.25 * (1 - sigmoid(tempo, 70, 0.02)) +
            0.20 * (1 - sigmoid(centroid_std, 300, 0.005))
        )

        raw = np.array([aggressive, calm, fear])
        raw = np.clip(raw, 1e-9, None)
        
        # Softmax with temperature
        exp = np.exp((raw - np.max(raw)) * 4.0)
        probs = exp / exp.sum()

        return {
            CLASS_LABELS[i]: float(probs[i]) for i in range(len(CLASS_LABELS))
        }