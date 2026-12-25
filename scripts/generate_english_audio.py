#!/usr/bin/env python3
"""
V2.4.1 English Adventure Island · 12 关统一声线音频生成

只读取 src/data/englishIsland/audioManifest.json，只写入
public/audio/en-island/；不会触碰数学岛 public/audio/en/ 的 972 条 MP3。

用法：
    python scripts/generate_english_audio.py            # 只补齐缺失文件
    python scripts/generate_english_audio.py --force    # 全部重新生成

当前策略：全岛统一使用一个小甜豆 Ana 声线（en-US-AnaNeural），
先保证声音一致、自然、可理解；后续如家长确认需要多角色声线，
再按角色拆分 voiceId，而不是默认生成四套声音。
"""
import argparse
import asyncio
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "src" / "data" / "englishIsland" / "audioManifest.json"


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="重新生成已存在的音频")
    args = parser.parse_args()

    try:
        import edge_tts
    except ImportError:
        sys.exit("缺少依赖，请先运行: pip install edge-tts")

    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    voice_cfg = data["voice"]
    voice = voice_cfg["shortName"]
    rate = voice_cfg.get("rate", "+0%")
    pitch = voice_cfg.get("pitch", "+0Hz")
    volume = voice_cfg.get("volume", "+0%")
    entries = data.get("entries", [])

    print(f"英语岛统一声线: {voice_cfg.get('name')} ({voice}) rate={rate} pitch={pitch}")
    print(f"英语岛音频条目: {len(entries)}")

    generated = skipped = failed = 0
    for idx, entry in enumerate(entries, 1):
        rel = entry["src"].lstrip("./")
        out_path = ROOT / "public" / rel
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if out_path.exists() and out_path.stat().st_size > 1000 and not args.force:
            skipped += 1
            continue

        last_err = None
        for attempt in range(5):
            try:
                communicate = edge_tts.Communicate(
                    entry["text"], voice, rate=rate, pitch=pitch, volume=volume
                )
                await communicate.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 1000:
                    break
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(1.0 + attempt * 1.2)

        if not out_path.exists() or out_path.stat().st_size <= 1000:
            failed += 1
            print(f"  [FAIL {idx}/{len(entries)}] {entry['id']}: {last_err}")
            continue

        generated += 1
        print(f"  [{idx}/{len(entries)}] {entry['id']} -> {rel}")
        await asyncio.sleep(0.12)

    print(f"完成: generated={generated}, skipped={skipped}, failed={failed}")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())