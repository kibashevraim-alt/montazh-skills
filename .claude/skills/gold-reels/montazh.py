#!/usr/bin/env python3
"""Монтаж вертикального рилса: нарезка пауз и дублей, золотой заголовок, субтитры.

  montazh.py listen clip.mp4 [ещё.mp4 ...] --work work/имя [--lang ru|kk] [--model small]
  montazh.py check  --work work/имя
  montazh.py render --work work/имя --out out/имя.mp4
  montazh.py frames out/имя.mp4 --out кадры.jpg
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
RATE = 16000
# libass меряет кегль по полной высоте строки шрифта (1109 + 453 на 1000), Pillow — по em.
ASS_SCALE = 1.562
FONT = Path(__file__).resolve().parent / "fonts" / "GoldReels.ttf"
MAX_MB = 90
FILLERS = re.compile(r"^(э+м*|м{2,}|а{2,}|ы+|ээ+|хм+|эм+)$")

PLAN = {
    "remove": [],
    "replace": {},
    "headline": ["", "", ""],
    "headline_seconds": 3.0,
    "accents": [],
    "max_pause": 0.35,
    "zoom": 1.10,
    "punch": 1.07,
    "focus_x": 0.5,
    "subtitles": True,
    "subtitle_y": 1400,
}


def run(cmd, cwd=None):
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True)
    if r.returncode:
        sys.exit("Ошибка ffmpeg:\n" + r.stderr.decode("utf-8", "replace")[-2500:])
    return r.stdout


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def norm(text):
    return re.sub(r"[^\w]", "", text.lower())


def audio(path):
    raw = run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", 1, "-ar", RATE, "-f", "s16le", "-"])
    if not raw:
        sys.exit(f"В файле нет звука: {path}")
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


# ---------- 1. Распознавание ----------

def listen(a):
    from faster_whisper import WhisperModel

    work = Path(a.work)
    work.mkdir(parents=True, exist_ok=True)
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    clips, words = [], []
    for n, clip in enumerate(a.clips):
        clip = Path(clip).resolve()
        clips.append(str(clip))
        segments, _ = model.transcribe(
            audio(clip), language=a.lang, word_timestamps=True,
            condition_on_previous_text=False, vad_filter=True,
            initial_prompt=a.hint)
        for seg in segments:
            for w in seg.words:
                words.append({"clip": n, "start": round(w.start, 3), "end": round(w.end, 3),
                              "text": w.word.strip()})
    if not words:
        sys.exit("Речь не найдена. Проверь звук в видео.")
    save(work / "words.json", {"clips": clips, "words": words})
    if (work / "plan.json").exists():
        print("plan.json уже был — номера слов могли измениться, проверь его.")
    else:
        save(work / "plan.json", PLAN)
    transcript(words)


def transcript(words):
    """Текст с номерами слов; длинные паузы и подозрительные места отмечены."""
    line, prev = [], None
    for i, w in enumerate(words):
        if prev and (w["clip"] != prev["clip"] or w["start"] - prev["end"] > 0.6 or len(line) >= 12):
            print(" ".join(line))
            line = []
            if w["clip"] == prev["clip"] and w["start"] - prev["end"] > 0.6:
                print(f"   … пауза {w['start'] - prev['end']:.1f} c")
        line.append(f"[{i}]{w['text']}")
        prev = w
    print(" ".join(line))

    keys = [norm(w["text"]) for w in words]
    fillers = [i for i, k in enumerate(keys) if FILLERS.match(k)]
    if fillers:
        print("\nПаразиты:", fillers)
    # Одна и та же пара слов рядом почти всегда означает новый дубль фразы.
    seen, repeats = {}, []
    for i in range(len(keys) - 1):
        pair = (keys[i], keys[i + 1])
        if pair in seen and i - seen[pair] < 40:
            repeats.append(f"[{seen[pair]}] и [{i}] «{words[i]['text']} {words[i + 1]['text']}»")
        seen[pair] = i
    if repeats:
        print("Возможные дубли (решай по смыслу):")
        print("\n".join("  " + r for r in repeats))


# ---------- 2. План ----------

def read_plan(work):
    data = load(work / "words.json")
    plan = load(work / "plan.json")
    unknown = set(plan) - set(PLAN)
    if unknown:
        sys.exit(f"Неизвестные поля в plan.json: {sorted(unknown)}")
    plan = {**PLAN, **plan}
    total = len(data["words"])
    removed = set()
    for item in plan["remove"]:
        first, last = item if isinstance(item, list) else (item, item)
        if not 0 <= first <= last < total:
            sys.exit(f"Неверный диапазон в remove: {item} (всего слов: {total})")
        removed.update(range(first, last + 1))
    for i in list(plan["replace"]) + plan["accents"]:
        if not 0 <= int(i) < total:
            sys.exit(f"Нет слова с номером {i}")
    if len(plan["headline"]) != 3:
        sys.exit("headline — это ровно три строки (пустые можно оставить \"\")")
    return data, plan, removed


def quietest(samples, lo, hi, default):
    """Самая тихая точка в окне: там склейка не щёлкает и не режет слово."""
    step = RATE // 100
    lo, hi = max(0.0, lo), min(len(samples) / RATE, hi)
    if hi - lo < 0.02:
        return min(max(default, lo), max(lo, hi))
    points = np.arange(int(lo * RATE), int(hi * RATE), step)
    level = [float(np.mean(samples[p:p + step] ** 2)) for p in points]
    return points[int(np.argmin(level))] / RATE


def cut(data, plan, removed):
    """Возвращает куски видео и слова с новым временем (в секундах готового ролика)."""
    words = data["words"]
    groups = []
    for i, w in enumerate(words):
        if i in removed:
            continue
        last = groups[-1][-1] if groups else None
        if (last is not None and last == i - 1 and words[last]["clip"] == w["clip"]
                and w["start"] - words[last]["end"] <= plan["max_pause"]):
            groups[-1].append(i)
        else:
            groups.append([i])
    if not groups:
        sys.exit("План удаляет все слова.")

    sound = [audio(c) for c in data["clips"]]
    pieces, timed, clock = [], [], 0
    for g in groups:
        a, b = words[g[0]], words[g[-1]]
        s = sound[a["clip"]]
        before = words[g[0] - 1] if g[0] and words[g[0] - 1]["clip"] == a["clip"] else None
        after = words[g[-1] + 1] if g[-1] + 1 < len(words) and words[g[-1] + 1]["clip"] == a["clip"] else None
        start = quietest(s, max(a["start"] - 0.14, before["end"] if before else 0), a["start"], a["start"])
        end = quietest(s, b["end"] + 0.04, min(b["end"] + 0.24, after["start"] if after else 1e9), b["end"])
        # Остаток клипа может быть короче куска, поэтому кадры считаем вниз.
        end = min(end, len(s) / RATE)
        frames = max(2, round((end - start) * FPS))
        pieces.append({"clip": a["clip"], "start": start, "frames": frames})
        for i in g:
            text = plan["replace"].get(str(i), words[i]["text"]).strip()
            t0 = max(0, words[i]["start"] - start) + clock / FPS
            t1 = min(words[i]["end"] - start, frames / FPS) + clock / FPS
            timed.append({"i": i, "piece": len(pieces) - 1, "start": t0, "end": max(t1, t0 + 0.05), "text": text})
        clock += frames
    return pieces, timed, clock / FPS


def check(a):
    data, plan, removed = read_plan(Path(a.work))
    pieces, timed, total = cut(data, plan, removed)
    print("Останется:", " ".join(w["text"] for w in timed if w["text"]))
    print("\nВырежется:", " ".join(f"[{i}]{data['words'][i]['text']}" for i in sorted(removed)) or "только паузы")
    print(f"\nСклеек: {len(pieces) - 1}, длина: {total:.1f} c")
    print("Заголовок:", " / ".join(filter(None, plan["headline"])) or "ПУСТОЙ — заполни headline")


# ---------- 3. Графика ----------

def fit(text, size, width):
    font = ImageFont.truetype(str(FONT), size)
    real = font.getlength(text)
    if real > width:
        size = int(size * width / real)
        font = ImageFont.truetype(str(FONT), size)
    return font, size


def headline_frames(plan, folder):
    """Заголовок: две белые строки и золотая. Рисуется кадрами, чтобы рос без дрожания."""
    height = 900
    lines = [t.strip().upper() for t in plan["headline"]]
    mask_white = Image.new("L", (W, height), 0)
    mask_gold = Image.new("L", (W, height), 0)
    for text, size, base, mask in zip(lines, (138, 138, 184), (285, 430, 618),
                                      (mask_white, mask_white, mask_gold)):
        if text:
            font, _ = fit(text, size, 960)
            ImageDraw.Draw(mask).text((W / 2, base), text, font=font, fill=255, anchor="ms")

    shadow = Image.new("L", (W, height), 0)
    both = Image.fromarray(np.maximum(np.array(mask_white), np.array(mask_gold)))
    shadow.paste(both, (0, 4))
    shadow = shadow.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.75))
    text = Image.new("RGBA", (W, height), (0, 0, 0, 0))
    text.putalpha(shadow)
    text.alpha_composite(Image.composite(Image.new("RGBA", (W, height), "white"),
                                         Image.new("RGBA", (W, height), (255, 255, 255, 0)), mask_white))
    top, bottom = 618 - 135, 618
    k = np.clip((np.arange(height) - top) / (bottom - top), 0, 1)[:, None]
    ramp = np.array([255, 240, 196]) * (1 - k) + np.array([233, 174, 78]) * k
    gold = np.dstack([np.repeat(ramp[:, None, :], W, 1), np.array(mask_gold)]).astype(np.uint8)
    text.alpha_composite(Image.fromarray(gold))

    shade = np.zeros((height, W, 4), np.uint8)
    shade[..., :3] = (12, 7, 3)
    shade[..., 3] = (np.clip(1 - np.arange(height) / 820, 0, 1) * 0.82 * 255)[:, None]
    shade = Image.fromarray(shade)

    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.png"):
        old.unlink()
    hold = plan["headline_seconds"]
    count = round((hold + 0.3) * FPS)
    cx, cy = W / 2, 450
    for n in range(count):
        t = n / FPS
        z = 1 + 0.012 * t
        moved = text.transform(text.size, Image.Transform.AFFINE,
                               (1 / z, 0, cx - cx / z, 0, 1 / z, cy - cy / z), Image.Resampling.BICUBIC)
        frame = Image.alpha_composite(shade, moved)
        if t > hold:
            alpha = max(0.0, 1 - (t - hold) / 0.3)
            frame.putalpha(frame.getchannel("A").point(lambda v: int(v * alpha)))
        frame.save(folder / f"{n:04d}.png", compress_level=1)
    return count


def stamp(t):
    cs = max(0, round(t * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def subtitles(timed, plan, path, headline_end):
    groups = []
    for w in timed:
        if not w["text"]:
            continue
        g = groups[-1] if groups else None
        size = sum(len(x["text"]) for x in g) + len(w["text"]) if g else 0
        if (g and len(g) < 3 and size <= 16 and g[-1]["piece"] == w["piece"]
                and w["start"] - g[-1]["end"] < 0.3 and not re.search(r"[.!?,:;…]$", g[-1]["text"])):
            g.append(w)
        else:
            groups.append([w])

    title = {norm(x) for line in plan["headline"] for x in line.split()}
    out = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}",
           "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
           "Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,"
           "Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding",
           "Style: S,GoldReels,92,&H00FFFFFF,&H00060A10,&H80000000,0,1,5,3,5,40,40,0,1",
           "", "[Events]", "Format: Layer,Start,End,Style,Text"]
    for n, g in enumerate(groups):
        start, end = g[0]["start"], g[-1]["end"] + 0.12
        if n + 1 < len(groups):
            after = groups[n + 1][0]["start"]
            end = after if after - end < 0.3 else end
        # Пока на экране заголовок, не дублируем его же слова внизу.
        if start < headline_end and all(norm(w["text"]) in title for w in g):
            continue
        clean = [re.sub(r"[.,:;…]+$", "", w["text"]).upper().replace("{", "(").replace("}", ")") for w in g]
        _, size = fit(" ".join(clean), 92, 940)
        parts = [f"{{\\c&H4EAEE9&}}{t}{{\\c&HFFFFFF&}}" if w["i"] in plan["accents"] else t
                 for w, t in zip(g, clean)]
        fx = f"{{\\pos({W // 2},{plan['subtitle_y']})\\fs{round(size * ASS_SCALE)}\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}"
        out.append(f"Dialogue: 0,{stamp(start)},{stamp(end)},S,{fx}{' '.join(parts)}")
    Path(path).write_text("\n".join(out) + "\n", encoding="utf-8")


# ---------- 4. Сборка ----------

def color_fix(clip):
    """HDR с айфона без перевода в обычный цвет выглядит блёклым."""
    info = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                "stream=color_transfer", "-of", "csv=p=0", clip]).decode()
    if "arib-std-b67" not in info and "smpte2084" not in info:
        return ""
    if b" zscale " not in run(["ffmpeg", "-hide_banner", "-filters"]):
        print("Внимание: видео HDR, а этот ffmpeg не умеет его переводить — цвета могут быть блёклыми.")
        return ""
    return ("zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,"
            "zscale=t=bt709:m=bt709:r=tv,")


def render(a):
    work = Path(a.work).resolve()
    data, plan, removed = read_plan(work)
    pieces, timed, total = cut(data, plan, removed)
    parts = work / "parts"
    shutil.rmtree(parts, ignore_errors=True)
    parts.mkdir()
    fixes = [color_fix(c) for c in data["clips"]]
    for n, p in enumerate(pieces):
        # Крупность чередуется, поэтому склейка выглядит задуманной, а не скачком.
        z = plan["zoom"] * (plan["punch"] if n % 2 else 1)
        w, h = round(W * z / 2) * 2, round(H * z / 2) * 2
        length = p["frames"] / FPS
        vf = (f"{fixes[p['clip']]}fps={FPS},scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,"
              f"crop={W}:{H}:(iw-{W})*{plan['focus_x']}:0,setsar=1,tpad=stop=-1:stop_mode=clone,format=yuv420p")
        af = f"aresample=48000,apad,atrim=0:{length:.5f},afade=t=in:d=0.01,afade=t=out:st={length - 0.015:.5f}:d=0.015"
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{p['start']:.3f}", "-i", data["clips"][p["clip"]],
             "-map", "0:v:0", "-map", "0:a:0", "-vf", vf, "-af", af, "-frames:v", p["frames"],
             "-c:v", "libx264", "-preset", "veryfast", "-crf", 14, "-c:a", "pcm_s16le", "-ac", 2,
             parts / f"{n:04d}.mkv"])
        print(f"\rНарезка {n + 1}/{len(pieces)}", end="", flush=True)
    print()
    (work / "list.txt").write_text("".join(f"file 'parts/{n:04d}.mkv'\n" for n in range(len(pieces))))

    # ffmpeg работает из папки проекта: так пути Windows не ломают фильтр субтитров.
    (work / "fonts").mkdir(exist_ok=True)
    shutil.copy(FONT, work / "fonts")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", 0, "-i", "list.txt"]
    graph, last = [], "0:v"
    title_end = 0
    if any(t.strip() for t in plan["headline"]):
        title_end = headline_frames(plan, work / "headline") / FPS
        cmd += ["-framerate", FPS, "-i", "headline/%04d.png"]
        graph.append("[0:v][1:v]overlay=0:0:eof_action=pass:format=auto[t]")
        last = "t"
    if plan["subtitles"]:
        subtitles(timed, plan, work / "subs.ass", title_end)
        graph.append(f"[{last}]ass=subs.ass:fontsdir=fonts[s]")
        last = "s"
    graph.append(f"[{last}]format=yuv420p[v]")
    graph.append("[0:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")

    out = Path(a.out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    for crf in (18, 22, 26, 30):
        run(cmd + ["-filter_complex", ";".join(graph), "-map", "[v]", "-map", "[a]", "-t", f"{total:.4f}",
                   "-c:v", "libx264", "-preset", "medium", "-crf", crf, "-c:a", "aac", "-b:a", "192k",
                   "-movflags", "+faststart", out], cwd=work)
        mb = out.stat().st_size / 1e6
        if mb < MAX_MB:
            break
    print(f"Готово: {out} — {total:.1f} c, {mb:.1f} МБ")


def frames(a):
    """Лист из 8 кадров; первый — самое начало, чтобы проверить заголовок."""
    total = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", a.video]))
    sheet = Image.new("RGB", (4 * 360, 2 * 640))
    for n in range(8):
        raw = run(["ffmpeg", "-v", "error", "-ss", f"{max(0, total - 0.2) * n / 7:.2f}", "-i", a.video,
                   "-frames:v", 1, "-vf", "scale=360:640", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
        sheet.paste(Image.frombytes("RGB", (360, 640), raw), (n % 4 * 360, n // 4 * 640))
    sheet.save(a.out)
    print("Кадры:", a.out)


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8", errors="replace")
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"Не установлен {tool}")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(required=True)
    c = sub.add_parser("listen")
    c.add_argument("clips", nargs="+")
    c.add_argument("--work", required=True)
    c.add_argument("--lang")
    c.add_argument("--model", default="small")
    c.add_argument("--hint", help="имена и термины из видео, чтобы распознались верно")
    c.set_defaults(fn=listen)
    c = sub.add_parser("check")
    c.add_argument("--work", required=True)
    c.set_defaults(fn=check)
    c = sub.add_parser("render")
    c.add_argument("--work", required=True)
    c.add_argument("--out", required=True)
    c.set_defaults(fn=render)
    c = sub.add_parser("frames")
    c.add_argument("video")
    c.add_argument("--out", required=True)
    c.set_defaults(fn=frames)
    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
