#!/usr/bin/env python3
"""
V2.3.2 English Voice Mode · 全量英文语音生成脚本（972 条：72 课 + 12 实验室 + 27 公共短句）
============================================
读取 src/data/voice/enVoice.json（唯一台词源），用选定的神经语音生成 MP3 到
public/audio/en/ 下；JSON 里每条台词都已写好 audio 路径，本脚本按路径生成。

用法（在 math-adventure-island/ 目录下）：
    pip install edge-tts
    python scripts/generate_voice_en.py            # 只补齐缺失的音频
    python scripts/generate_voice_en.py --force    # 全部重新生成

当前主讲人：D · 小甜豆 Ana（en-US-AnaNeural，语速 +0%，音高 +0Hz）。
如需换声音/调语速，改 src/data/voice/enVoice.json 的 voice 字段后加 --force 重跑。
"""
import argparse
import asyncio
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "src" / "data" / "voice" / "enVoice.json"
PUBLIC = ROOT / "public"


def collect_lines(data):
    """返回 [(audio_rel_path, text)]，audio_rel_path 形如 ./audio/en/D01-T1_prompt.mp3"""
    out = []
    for key, line in data.get("shared", {}).items():
        out.append((line["audio"], line["text"]))
    for lid, lv in data.get("lessons", {}).items():
        out.append((lv["story"]["audio"], lv["story"]["text"]))
        out.append((lv["reflect"]["audio"], lv["reflect"]["text"]))
        for tid, tv in lv["tasks"].items():
            for kind in ("prompt", "hint", "success"):
                out.append((tv[kind]["audio"], tv[kind]["text"]))
    for lab, lv in data.get("labs", {}).items():
        out.append((lv["prompt"]["audio"], lv["prompt"]["text"]))
        out.append((lv["guide"]["audio"], lv["guide"]["text"]))
    return out


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="重新生成已存在的音频")
    args = parser.parse_args()

    try:
        import edge_tts
    except ImportError:
        sys.exit("缺少依赖，请先运行: pip install edge-tts")

    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    voice_cfg = data["voice"]
    voice = voice_cfg["shortName"]
    rate = voice_cfg.get("params", {}).get("rate", "+0%")
    pitch = voice_cfg.get("params", {}).get("pitch", "+0Hz")
    volume = voice_cfg.get("params", {}).get("volume", "+0%")

    lines = collect_lines(data)
    print(f"主讲人: {voice_cfg.get('name')} ({voice})  rate={rate} pitch={pitch} volume={volume}")
    print(f"台词总数: {len(lines)}（当前 enVoice.json 覆盖 {len(data.get('lessons', {}))} 课 + {len(data.get('labs', {}))} 实验室 + {len(data.get('shared', {}))} 公共短句）")

    done = skipped = failed = 0
    for idx, (audio_rel, text) in enumerate(lines, 1):
        rel = audio_rel.lstrip("./")
        out_path = PUBLIC / rel
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if out_path.exists() and out_path.stat().st_size > 1000 and not args.force:
            skipped += 1
            continue
        last_err = None
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, volume=volume)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 1000:
                    break
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(1.0 + attempt * 1.2)
        if not out_path.exists() or out_path.stat().st_size <= 1000:
            failed += 1
            print(f"  [FAIL {idx}/{len(lines)}] {out_path.name}: {last_err}")
            continue
        done += 1
        if idx % 20 == 0 or idx == len(lines):
            print(f"  progress {idx}/{len(lines)} (generated {done}, skipped {skipped}, failed {failed})")
        await asyncio.sleep(0.12)

    print(f"完成: generated={done} skipped={skipped} failed={failed}")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
