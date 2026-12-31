from __future__ import annotations

import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

CONFIG = Path(os.environ.get("TORA_VOICE_CONFIG", r"C:\ToraVoice\config\voice-agent.json"))
POLL_SECONDS = 3


def load_config():
    if not CONFIG.exists():
        raise SystemExit(f"Voice agent config not found: {CONFIG}")
    data = json.loads(CONFIG.read_text(encoding="utf-8"))
    required = ("endpoint", "token", "python", "script", "output_dir", "ffmpeg")
    missing = [key for key in required if not data.get(key)]
    if missing:
        raise SystemExit("Missing config keys: " + ", ".join(missing))
    return data


def request(config, path, method="GET", body=None, content_type="application/json"):
    url = config["endpoint"].rstrip("/") + path
    payload = body
    headers = {
        "Authorization": "Bearer " + config["token"],
        "User-Agent": "ToraVoiceAgent/1.0 (+https://github.com/iiman777/Tora-Universe)",
        "Accept": "application/json"
    }
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=payload, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as response:
        return response.read()


def process_job(config, job):
    output_dir = Path(config["output_dir"])
    output_dir.mkdir(parents=True, exist_ok=True)
    job_id = job["id"]
    with tempfile.TemporaryDirectory(prefix="tora-voice-") as temp:
        wav = Path(temp) / (job_id + ".wav")
        mp3 = Path(temp) / (job_id + ".mp3")
        command = [
            config["python"], config["script"],
            "--context", job.get("context", ""),
            "--output", str(wav), "--purr", "auto", job["text"]
        ]
        subprocess.run(command, check=True, timeout=240, cwd=str(Path(config["script"]).parent))
        subprocess.run([
            config["ffmpeg"], "-y", "-i", str(wav), "-ac", "1", "-ar", "24000",
            "-b:a", "48k", "-f", "mp3", str(mp3)
        ], check=True, timeout=90, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        audio = mp3.read_bytes()
        if not audio or len(audio) > 1024 * 1024:
            raise RuntimeError("audio_size")
        request(config, "/agent/complete?id=" + job_id, method="POST",
                body=audio, content_type="audio/mpeg")


def main():
    config = load_config()
    print("Tora voice agent started. Ctrl+C to stop.")
    delay = POLL_SECONDS
    while True:
        try:
            raw = request(config, "/agent/next")
            data = json.loads(raw.decode("utf-8"))
            job = data.get("job")
            if not job:
                time.sleep(POLL_SECONDS)
                delay = POLL_SECONDS
                continue
            print("Synthesizing job", job["id"], "attempt", job.get("attempts", "?"))
            try:
                process_job(config, job)
                print("Voice ready:", job["id"])
            except Exception as exc:
                print("Voice synthesis failed:", type(exc).__name__)
                try:
                    request(config, "/agent/fail", method="POST",
                            body=json.dumps({"id": job["id"]}).encode("utf-8"))
                except Exception:
                    pass
            delay = POLL_SECONDS
        except KeyboardInterrupt:
            break
        except urllib.error.HTTPError as exc:
            try:
                detail = exc.read().decode("utf-8", errors="replace")[:500]
            except Exception:
                detail = ""
            print("Bridge HTTP error:", exc.code, detail or exc.reason)
            if exc.code == 403 and "1010" in detail:
                print("Cloudflare rejected the client signature; the agent now sends an explicit ToraVoiceAgent User-Agent. Stop here rather than retrying a non-retryable block.")
                break
            time.sleep(delay)
            delay = min(delay * 2, 30)
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
            print("Bridge connection error:", type(exc).__name__, str(exc)[:300])
            time.sleep(delay)
            delay = min(delay * 2, 30)


if __name__ == "__main__":
    main()
