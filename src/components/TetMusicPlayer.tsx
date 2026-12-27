import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Disc,
  Music,
  ExternalLink,
  X,
  Link2,
  Square,
  Volume2,
  VolumeX,
  Shuffle,
  EyeOff,
} from 'lucide-react';
import {
  VOCAL_TET_SONGS,
  SYNTH_TET_TRACKS,
  CUSTOM_MP3_TRACKS,
} from '../config/music';

function parseYouTubeEmbedUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.replace(/^www\./, '');
    let videoId: string | null = null;
    const listId = url.searchParams.get('list');

    if (host === 'youtu.be') {
      videoId = url.pathname.slice(1).split('/')[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/embed/')[1]?.split('/')[0] || null;
      } else if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      } else if (url.pathname === '/playlist' && listId) {
        return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
      }
    }

    if (videoId) {
      const base = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
      return listId ? `${base}&list=${encodeURIComponent(listId)}` : base;
    }
    return null;
  } catch {
    return null;
  }
}

export const TetMusicPlayer: React.FC = () => {
  const [defaultSongIdx] = useState(() =>
    Math.floor(Math.random() * VOCAL_TET_SONGS.length)
  );
  const defaultSong = VOCAL_TET_SONGS[defaultSongIdx];

  const [isExpanded, setIsExpanded] = useState(false);
  const [tab, setTab] = useState<'vocal' | 'custom'>('vocal');
  const [vocalIndex, setVocalIndex] = useState<number>(defaultSongIdx);
  const [youtubeEmbedUrl, setYoutubeEmbedUrl] = useState<string | null>(
    `https://www.youtube.com/embed/${defaultSong.youtubeId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`
  );
  const [activeTitle, setActiveTitle] = useState<string | null>(
    `${defaultSong.title} • ${defaultSong.artist}`
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [volume, setVolume] = useState(65); // 0..100
  const [isMuted, setIsMuted] = useState(false);
  const [shuffleOn, setShuffleOn] = useState(true);
  const [isDiscHidden, setIsDiscHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tet_music_disc_hidden') === '1';
    } catch {
      return false;
    }
  });
  const [discPos, setDiscPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('tet_music_pos_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return null;
  });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const discBtnRef = useRef<HTMLButtonElement | null>(null);
  const userStoppedRef = useRef(false);
  const unlockedRef = useRef(false);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);

  const sendYouTubeVolume = (vol: number, muted: boolean) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [vol] }), '*');
      win.postMessage(JSON.stringify({ event: 'command', func: muted || vol === 0 ? 'mute' : 'unMute', args: [] }), '*');
    } catch {
      // ignore postMessage errors
    }
  };

  useEffect(() => {
    const onVisibilityEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ hidden?: boolean; openPanel?: boolean }>).detail;
      if (typeof detail?.hidden === 'boolean') {
        setIsDiscHidden(detail.hidden);
        try {
          localStorage.setItem('tet_music_disc_hidden', detail.hidden ? '1' : '0');
        } catch {
          // ignore
        }
        if (detail.hidden) setIsExpanded(false);
        if (!detail.hidden && detail.openPanel) setIsExpanded(true);
      }
    };
    window.addEventListener('tet-music-disc-visibility', onVisibilityEvent);
    return () => window.removeEventListener('tet-music-disc-visibility', onVisibilityEvent);
  }, []);

  const hideDisc = () => {
    setIsExpanded(false);
    setIsDiscHidden(true);
    try {
      localStorage.setItem('tet_music_disc_hidden', '1');
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent('tet-music-disc-visibility', { detail: { hidden: true } })
    );
  };

  const clampPos = (x: number, y: number, size = 56) => {
    const maxX = Math.max(8, window.innerWidth - size - 8);
    const maxY = Math.max(8, window.innerHeight - size - 8);
    return {
      x: Math.max(8, Math.min(maxX, x)),
      y: Math.max(8, Math.min(maxY, y)),
    };
  };

  const handleDiscPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDiscPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragRef.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.hypot(dx, dy) > 6) {
      st.moved = true;
    }
    if (st.moved) {
      const next = clampPos(st.origX + dx, st.origY + dy, e.currentTarget.offsetWidth || 52);
      setDiscPos(next);
    }
  };

  const handleDiscPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragRef.current;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!st) return;
    if (st.moved && discPos) {
      try {
        localStorage.setItem('tet_music_pos_v1', JSON.stringify(discPos));
      } catch {
        // ignore
      }
    } else if (!st.moved) {
      setIsExpanded((prev) => !prev);
    }
  };

  useEffect(() => {
    sendYouTubeVolume(volume, isMuted);
    if (audioElRef.current) {
      audioElRef.current.volume = isMuted ? 0 : volume / 100;
    }
  }, [volume, isMuted]);

  // Browsers may block unmuted autoplay until first user interaction; retry once on first tap
  useEffect(() => {
    const unlockAutoplay = () => {
      if (unlockedRef.current || userStoppedRef.current) return;
      unlockedRef.current = true;
      setYoutubeEmbedUrl(
        `https://www.youtube.com/embed/${defaultSong.youtubeId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&t=0`
      );
      setIsPlaying(true);
    };
    window.addEventListener('pointerdown', unlockAutoplay, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAutoplay);
  }, [defaultSong.youtubeId]);

  // Custom link / offline fallback
  const [customUrl, setCustomUrl] = useState('');
  const [activeMp3Url, setActiveMp3Url] = useState<string | null>(
    CUSTOM_MP3_TRACKS[0]?.url || null
  );
  const [mp3Error, setMp3Error] = useState<string | null>(null);

  // Offline synth fallback
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const stopSynthLoop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopSynthLoop();
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const playVocalSong = (idx: number) => {
    userStoppedRef.current = false;
    unlockedRef.current = true;
    stopSynthLoop();
    if (audioElRef.current) audioElRef.current.pause();
    setMp3Error(null);
    setActiveMp3Url(null);

    const song = VOCAL_TET_SONGS[idx];
    setVocalIndex(idx);
    setYoutubeEmbedUrl(`https://www.youtube.com/embed/${song.youtubeId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`);
    setActiveTitle(`${song.title} • ${song.artist}`);
    setIsPlaying(true);
  };

  const handleStopAll = () => {
    userStoppedRef.current = true;
    stopSynthLoop();
    if (audioElRef.current) audioElRef.current.pause();
    setYoutubeEmbedUrl(null);
    setActiveTitle(null);
    setIsPlaying(false);
  };

  const pickRandomIndex = (current: number) => {
    if (VOCAL_TET_SONGS.length <= 1) return current;
    let next = current;
    while (next === current) {
      next = Math.floor(Math.random() * VOCAL_TET_SONGS.length);
    }
    return next;
  };

  const handleNextVocal = () => {
    playVocalSong(shuffleOn ? pickRandomIndex(vocalIndex) : (vocalIndex + 1) % VOCAL_TET_SONGS.length);
  };

  const handlePrevVocal = () => {
    playVocalSong(
      shuffleOn ? pickRandomIndex(vocalIndex) : (vocalIndex - 1 + VOCAL_TET_SONGS.length) % VOCAL_TET_SONGS.length
    );
  };

  const playSynthOffline = async (idx: number) => {
    stopSynthLoop();
    setYoutubeEmbedUrl(null);
    if (audioElRef.current) audioElRef.current.pause();

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }

    const track = SYNTH_TET_TRACKS[idx];
    const stepMs = (60 / track.bpm / 2) * 1000;
    stepRef.current = 0;

    const tick = () => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const i = stepRef.current % track.melody.length;
      const freq = track.melody[i];
      if (freq) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (stepMs / 1000) * 1.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + (stepMs / 1000) * 1.6);
      }
      stepRef.current += 1;
    };

    tick();
    timerRef.current = window.setInterval(tick, stepMs);
    setActiveTitle(`${track.title} (Offline)`);
    setIsPlaying(true);
  };

  const handleLoadCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customUrl.trim();
    if (!cleaned) return;
    stopSynthLoop();
    if (audioElRef.current) audioElRef.current.pause();
    setMp3Error(null);

    const ytEmbed = parseYouTubeEmbedUrl(cleaned);
    if (ytEmbed) {
      setActiveMp3Url(null);
      setYoutubeEmbedUrl(ytEmbed);
      setActiveTitle('Link YouTube tùy chỉnh');
      setIsPlaying(true);
      return;
    }

    setYoutubeEmbedUrl(null);
    setActiveMp3Url(cleaned);
    setTimeout(() => {
      if (audioElRef.current) {
        audioElRef.current.src = cleaned;
        audioElRef.current
          .play()
          .then(() => {
            setActiveTitle('Link MP3 tùy chỉnh');
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
            setMp3Error('Không phát được link này. Hãy dán link YouTube hoặc .mp3 trực tiếp.');
          });
      }
    }, 50);
  };

  const currentSong = VOCAL_TET_SONGS[vocalIndex];

  return (
    <>
      <audio ref={audioElRef} src={activeMp3Url || undefined} loop />

      {/* Floating Panel (always anchored neatly in viewport even if disc is dragged!) */}
      <div
        className={
          isExpanded
            ? 'fixed bottom-4 right-3 sm:right-4 z-50 w-[calc(100vw-1.5rem)] max-w-[340px] max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-3xl border border-amber-400/35 bg-[#22040a]/95 md:backdrop-blur-xl shadow-2xl p-3.5 text-white animate-fadeIn space-y-2.5'
            : 'sr-only pointer-events-none'
        }
      >
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-sm font-black text-amber-200 truncate">Kho Nhạc Tết Có Lời</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={hideDisc}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 hover:bg-rose-500/30 text-[10px] font-bold text-white/80"
                title="Ẩn đĩa nhạc nổi (bật lại trong Cài đặt)"
              >
                <EyeOff className="w-3 h-3" />
                <span>Ẩn đĩa</span>
              </button>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white/75"
                aria-label="Thu gọn"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Embedded YouTube Player (always stays mounted inside flow — zero overlap!) */}
          {youtubeEmbedUrl && (
            <div className="rounded-2xl overflow-hidden border border-amber-400/35 bg-black">
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-black/70 border-b border-white/10">
                <span className="text-[10px] font-bold text-amber-200 truncate">
                  🎤 {activeTitle || 'Đang phát nhạc Tết'}
                </span>
                <button
                  onClick={handleStopAll}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white shrink-0"
                >
                  Dừng
                </button>
              </div>
              <iframe
                ref={ytIframeRef}
                key={youtubeEmbedUrl}
                src={youtubeEmbedUrl}
                title="Kho Nhạc Tết Có Lời"
                className="w-full h-[140px]"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                onLoad={() => {
                  setTimeout(() => sendYouTubeVolume(volume, isMuted), 600);
                }}
              />
            </div>
          )}

          {/* Volume Control Bar with - / Slider / + */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/40 border border-amber-400/20">
            <button
              onClick={() => setIsMuted((m) => !m)}
              className="text-amber-300 hover:text-yellow-200 shrink-0 p-0.5"
              title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0, volume - 10);
                setIsMuted(next === 0);
                setVolume(next);
              }}
              className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-black shrink-0"
              aria-label="Giảm âm lượng"
            >
              -
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setIsMuted(v === 0);
                setVolume(v);
              }}
              className="flex-1 min-w-0 accent-amber-400 h-1.5 cursor-pointer"
              aria-label="Âm lượng nhạc"
            />
            <button
              type="button"
              onClick={() => {
                const next = Math.min(100, volume + 10);
                setIsMuted(false);
                setVolume(next);
              }}
              className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-black shrink-0"
              aria-label="Tăng âm lượng"
            >
              +
            </button>
            <span className="text-[10px] font-bold text-amber-200 w-7 text-right shrink-0">
              {isMuted ? '0%' : `${volume}%`}
            </span>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-black/40 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTab('vocal')}
              className={`py-1.5 rounded-lg transition-all ${
                tab === 'vocal' ? 'bg-amber-400 text-red-950 shadow' : 'text-white/65 hover:text-white'
              }`}
            >
              🎤 Nhạc Tết Hit (8)
            </button>
            <button
              onClick={() => setTab('custom')}
              className={`py-1.5 rounded-lg transition-all ${
                tab === 'custom' ? 'bg-amber-400 text-red-950 shadow' : 'text-white/65 hover:text-white'
              }`}
            >
              🔗 Dán Link / Khác
            </button>
          </div>

          {isExpanded && (tab === 'vocal' ? (
              <>
                {/* Mini transport bar */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-gradient-to-r from-red-900/70 to-amber-900/45 border border-amber-400/25 mb-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-amber-200 truncate">
                      {currentSong.emoji} {currentSong.title}
                    </p>
                    <p className="text-[10px] text-white/60 truncate">{currentSong.artist}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setShuffleOn((s) => !s)}
                      className={`p-1.5 rounded-full transition-all ${
                        shuffleOn
                          ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/50'
                          : 'bg-white/10 text-white/55 hover:bg-white/20'
                      }`}
                      title={shuffleOn ? 'Đang bật phát ngẫu nhiên' : 'Bật phát ngẫu nhiên'}
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handlePrevVocal}
                      className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
                      title="Bài trước"
                    >
                      <SkipBack className="w-3.5 h-3.5" />
                    </button>
                    {isPlaying && youtubeEmbedUrl ? (
                      <button
                        onClick={handleStopAll}
                        className="p-2 rounded-full bg-rose-500 text-white shadow"
                        title="Dừng"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                      </button>
                    ) : (
                      <button
                        onClick={() => playVocalSong(vocalIndex)}
                        className="p-2 rounded-full bg-amber-400 text-red-950 shadow"
                        title="Phát bài này"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    )}
                    <button
                      onClick={handleNextVocal}
                      className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
                      title="Bài tiếp"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Song List */}
                <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                  {VOCAL_TET_SONGS.map((song, idx) => {
                    const isCurrent =
                      youtubeEmbedUrl?.includes(song.youtubeId) && isPlaying;
                    return (
                      <button
                        key={song.id}
                        onClick={() => playVocalSong(idx)}
                        className={`w-full text-left px-3 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                          isCurrent
                            ? 'bg-amber-400/25 border-amber-300 text-yellow-100'
                            : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{song.emoji}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{song.title}</p>
                            <p className="text-[10px] opacity-65 truncate">
                              {song.artist} • {song.mood}
                            </p>
                          </div>
                        </div>
                        {isCurrent ? (
                          <Pause className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-white/50 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <form onSubmit={handleLoadCustomUrl} className="space-y-1.5">
                  <label className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5" /> Dán link YouTube hoặc .mp3 bất kỳ:
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://youtu.be/... hoặc .mp3"
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 text-[11px] text-white placeholder:text-white/35 outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-amber-400 text-red-950 text-[11px] font-black hover:bg-amber-300 shrink-0"
                    >
                      Phát
                    </button>
                  </div>
                  {mp3Error && <p className="text-[10px] text-rose-300">{mp3Error}</p>}
                </form>

                <a
                  href="https://www.youtube.com/results?search_query=lien+khuc+nhac+tet+remix+soi+dong+2027"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-400/30 text-xs font-bold text-amber-100"
                >
                  <span>🎧 Tìm thêm Liên Khúc Tết Remix</span>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
                </a>

                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <p className="text-[10px] font-bold text-white/55 uppercase">Nhạc nền Offline dự phòng</p>
                  {SYNTH_TET_TRACKS.map((t, idx) => (
                    <button
                      key={t.id}
                      onClick={() => playSynthOffline(idx)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center justify-between"
                    >
                      <span>{t.title}</span>
                      <span className="text-[10px] opacity-60">{t.mood}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>

      {/* Draggable Floating Spinning Vinyl Disc Button */}
      {!isDiscHidden && (
        <button
          ref={discBtnRef}
          onPointerDown={handleDiscPointerDown}
          onPointerMove={handleDiscPointerMove}
          onPointerUp={handleDiscPointerUp}
          onPointerCancel={handleDiscPointerUp}
          style={
            discPos
              ? { left: discPos.x, top: discPos.y, touchAction: 'none' }
              : { touchAction: 'none' }
          }
          className={`fixed z-40 ${
            discPos ? '' : 'bottom-[4.25rem] md:bottom-4 right-3 sm:right-4'
          } w-12 h-12 sm:w-14 sm:h-14 rounded-full p-[2px] shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-transform active:scale-95 hover:scale-105 cursor-grab active:cursor-grabbing ${
            isPlaying
              ? 'bg-gradient-to-tr from-amber-300 via-yellow-500 to-red-500 shadow-[0_0_20px_rgba(245,158,11,0.55)]'
              : 'bg-gradient-to-tr from-amber-500/60 to-red-900/80'
          }`}
          title="Chạm để mở nhạc • Kéo để di chuyển"
          aria-label="Mở Kho Nhạc Tết (có thể kéo di chuyển)"
        >
          <div
            className={`w-full h-full rounded-full bg-[radial-gradient(circle_at_center,#111_0%,#262626_28%,#0d0d0d_32%,#222_52%,#0a0a0a_56%,#1f1f1f_78%,#000_100%)] flex items-center justify-center relative overflow-hidden ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={isPlaying ? { animationDuration: '4s' } : undefined}
          >
            {/* Subtle vinyl sheen */}
            <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,255,255,0.16)_35deg,transparent_85deg,transparent_180deg,rgba(255,255,255,0.12)_215deg,transparent_270deg)] pointer-events-none" />
            {/* Center red-gold record label */}
            <div className="relative z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-red-600 to-amber-500 border border-amber-200 flex items-center justify-center shadow-inner">
              <div className="w-1.5 h-1.5 rounded-full bg-[#160205]" />
            </div>
          </div>
          {/* Tiny glowing music dot when playing */}
          {isPlaying && (
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#160205] flex items-center justify-center">
              <Disc className="w-2 h-2 text-emerald-950" />
            </span>
          )}
        </button>
      )}
    </>
  );
};
