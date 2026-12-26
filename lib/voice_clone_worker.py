import sys
import os
import io
import json
import base64
import traceback

# Force UTF-8 stdio on Windows
sys.stdin.reconfigure(encoding="utf-8")
sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import soundfile as sf
from vieneu import Vieneu


def main():
    ref_wav = os.environ.get(
        "LUNA_REF_WAV",
        os.path.join(os.path.dirname(__file__), "..", "data", "luna_reference_voice.wav"),
    )
    ref_wav = os.path.abspath(ref_wav)

    sys.stderr.write("[LunaCloneWorker] Loading VieNeu-TTS v3 Turbo (48kHz)...\n")
    sys.stderr.flush()

    tts = Vieneu(mode="v3turbo")

    # Ensure 'Luna' voice is enrolled
    if tts.resolve_voice_name("Luna") is None and os.path.exists(ref_wav):
        sys.stderr.write(f"[LunaCloneWorker] Enrolling 'Luna' from {ref_wav}...\n")
        sys.stderr.flush()
        tts.add_voice(
            "Luna",
            ref_audio=ref_wav,
            denoise=True,
            use_ref_codes=True,
            description="Giọng gốc của Luna trích từ video MP4",
            gender="female",
            save=True,
        )

    sys.stderr.write("[LunaCloneWorker] READY (48kHz Luna Cloned Voice)\n")
    sys.stderr.flush()

    # Signal ready to Node parent
    sys.stdout.write(json.dumps({"type": "ready", "sampleRate": tts.sample_rate}) + "\n")
    sys.stdout.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req_id = None
        try:
            req = json.loads(line)
            req_id = req.get("id")
            action = req.get("action", "speak")

            if action == "enroll":
                wav_path = req.get("refWav") or ref_wav
                voice_name = req.get("voiceName") or "Luna"
                tts.add_voice(
                    voice_name,
                    ref_audio=wav_path,
                    denoise=True,
                    use_ref_codes=True,
                    description="Giọng nhân bản tùy chỉnh cho Luna",
                    gender="female",
                    save=True,
                )
                resp = {"id": req_id, "ok": True, "voice": voice_name}
            else:
                text = str(req.get("text") or "").strip()
                voice_name = req.get("voice") or "Luna"
                if not text:
                    resp = {"id": req_id, "ok": True, "audioBase64": "", "sampleRate": tts.sample_rate}
                else:
                    if tts.resolve_voice_name(voice_name) is not None:
                        wav = tts.infer(text, voice=voice_name)
                    elif os.path.exists(ref_wav):
                        wav = tts.infer(text, ref_audio=ref_wav)
                    else:
                        wav = tts.infer(text)

                    buf = io.BytesIO()
                    sf.write(buf, wav, tts.sample_rate, format="WAV", subtype="PCM_16")
                    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
                    resp = {
                        "id": req_id,
                        "ok": True,
                        "audioBase64": b64,
                        "sampleRate": tts.sample_rate,
                        "samples": int(len(wav)),
                    }
        except Exception as e:
            sys.stderr.write(f"[LunaCloneWorker Error] {traceback.format_exc()}\n")
            sys.stderr.flush()
            resp = {"id": req_id, "ok": False, "error": str(e)}

        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
