"""
Tạo 60 file âm thanh giọng Hoài My thật (vi-VN-HoaiMyNeural) cho Lô Tô Đầu Xuân.
Chạy 1 lần trên máy local để dùng chung cho MỌI trình duyệt (Chrome, Safari, iPhone, Android, Edge) trên GitHub Pages!

Cài đặt & chạy:
    pip install edge-tts
    python scripts/generate_loto_voices.py
"""
import asyncio
import os
import edge_tts

VOICE = "vi-VN-HoaiMyNeural"
OUT_DIR = os.path.join("public", "loto-voice")

FUN_CALLS = {
    1: "Số 1 — Nhất tâm đoàn viên, cả nhà vui vẻ!",
    2: "Số 2 — Song hỷ lâm môn!",
    3: "Số 3 — Ba tài lộc vượng!",
    4: "Số 4 — Tứ quý bình an!",
    5: "Số 5 — Ngũ phúc đầy nhà!",
    6: "Số 6 — Lục lộc phát tài!",
    7: "Số 7 — Thất tinh chiếu mệnh!",
    8: "Số 8 — Phát tài phát lộc!",
    9: "Số 9 — Cửu đỉnh trường tồn!",
    10: "Số 10 — Mười phân vẹn mười!",
    11: "Số 11 — Hai cây trúc xuân!",
    12: "Số 12 — Mười hai con giáp đón xuân!",
    15: "Số 15 — Trăng rằm sáng tỏ!",
    16: "Số 16 — Trăng rằm tròn trịa!",
    18: "Số 18 — Tuổi xuân phơi phới!",
    20: "Số 20 — Đôi mươi rạng rỡ!",
    22: "Số 22 — Đôi thiên nga đẹp đôi!",
    24: "Số 24 — Hai bốn giờ may mắn!",
    27: "Số 27 — Xuân Đinh Mùi 2027!",
    30: "Số 30 — Ba mươi Tết sum vầy!",
    33: "Số 33 — Mùa xuân rực rỡ!",
    36: "Số 36 — Vạn sự hanh thông!",
    38: "Số 38 — Ông Địa phát tài!",
    39: "Số 39 — Thần Tài nhỏ ghé thăm!",
    40: "Số 40 — Bốn mươi sung túc!",
    45: "Số 45 — Cờ bay phấp phới!",
    50: "Số 50 — Năm mươi đại cát!",
    55: "Số 55 — Đôi năm may mắn!",
    60: "Số 60 — Sáu mươi trọn vẹn cả bộ!",
}


async def save_with_retry(text: str, out_path: str, retries: int = 6):
    clean_text = text.replace(" — ", ", ").replace("!", ".")
    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(clean_text, VOICE)
            await communicate.save(out_path)
            if os.path.exists(out_path) and os.path.getsize(out_path) > 1000:
                return True
        except Exception as exc:
            print(f"   retry {attempt}/{retries} for {out_path}: {exc}", flush=True)
            await asyncio.sleep(1.5 * attempt)
    return False


async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    failed = []
    for n in range(1, 61):
        text = FUN_CALLS.get(n, f"Con số {n}, số {n}!")
        out_path = os.path.join(OUT_DIR, f"{n}.mp3")
        if os.path.exists(out_path) and os.path.getsize(out_path) > 1000:
            print(f"[{n:02d}/60] (skip existing)", flush=True)
            continue
        print(f"[{n:02d}/60] {text}", flush=True)
        ok = await save_with_retry(text, out_path)
        if not ok:
            failed.append(n)
        await asyncio.sleep(0.6)
    print(f"\nDone! Generated {60 - len(failed)}/60 HoaiMy MP3 files in {OUT_DIR}/")
    if failed:
        print(f"Failed numbers: {failed}")


if __name__ == "__main__":
    asyncio.run(main())

