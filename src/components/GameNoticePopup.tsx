import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export type NoticeVariant = 'info' | 'warning' | 'error' | 'success';

export interface GameNotice {
  id: number;
  title?: string;
  message: string;
  variant: NoticeVariant;
  autoCloseMs?: number;
}

const NOTICE_EVENT = 'tet-games-notice';

export function showGameNotice(
  message: string,
  variant: NoticeVariant = 'warning',
  title?: string,
  autoCloseMs = 0
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<GameNotice>(NOTICE_EVENT, {
      detail: {
        id: Date.now() + Math.random(),
        title,
        message,
        variant,
        autoCloseMs,
      },
    })
  );
}

export const GlobalNoticeHost: React.FC = () => {
  const [notice, setNotice] = useState<GameNotice | null>(null);

  useEffect(() => {
    const onNotice = (e: Event) => {
      const detail = (e as CustomEvent<GameNotice>).detail;
      if (detail?.message) setNotice(detail);
    };
    window.addEventListener(NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(NOTICE_EVENT, onNotice);
  }, []);

  return <GameNoticePopup notice={notice} onClose={() => setNotice(null)} />;
};

interface GameNoticePopupProps {
  notice: GameNotice | null;
  onClose: () => void;
}

const VARIANT_STYLES: Record<
  NoticeVariant,
  {
    border: string;
    bg: string;
    iconBg: string;
    titleColor: string;
    btnBg: string;
    Icon: React.FC<{ className?: string }>;
    defaultTitle: string;
  }
> = {
  info: {
    border: 'border-amber-400/60',
    bg: 'from-[#3b0c12] via-[#260509] to-[#170205]',
    iconBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    titleColor: 'text-amber-200',
    btnBg: 'from-amber-400 to-yellow-500 text-red-950',
    Icon: Info,
    defaultTitle: 'Thông báo',
  },
  warning: {
    border: 'border-yellow-400/70',
    bg: 'from-[#421e06] via-[#2b1005] to-[#190503]',
    iconBg: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/45',
    titleColor: 'text-yellow-200',
    btnBg: 'from-yellow-400 to-amber-500 text-red-950',
    Icon: AlertTriangle,
    defaultTitle: 'Nhắc nhở',
  },
  error: {
    border: 'border-rose-400/75',
    bg: 'from-[#4a0714] via-[#2e050d] to-[#190206]',
    iconBg: 'bg-rose-500/25 text-rose-300 border-rose-400/50',
    titleColor: 'text-rose-200',
    btnBg: 'from-rose-500 to-red-600 text-white',
    Icon: XCircle,
    defaultTitle: 'Không hợp lệ',
  },
  success: {
    border: 'border-emerald-400/70',
    bg: 'from-[#063826] via-[#042419] to-[#02140d]',
    iconBg: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50',
    titleColor: 'text-emerald-200',
    btnBg: 'from-emerald-400 to-green-500 text-emerald-950',
    Icon: CheckCircle2,
    defaultTitle: 'Tuyệt vời!',
  },
};

export const GameNoticePopup: React.FC<GameNoticePopupProps> = ({ notice, onClose }) => {
  useEffect(() => {
    if (!notice || !notice.autoCloseMs) return;
    const t = window.setTimeout(onClose, notice.autoCloseMs);
    return () => window.clearTimeout(t);
  }, [notice, onClose]);

  if (!notice) return null;

  const style = VARIANT_STYLES[notice.variant];
  const Icon = style.Icon;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-black/55 animate-fadeIn"
      onClick={onClose}
      role="alertdialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[300px] rounded-3xl border-2 ${style.border} bg-gradient-to-b ${style.bg} p-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-2.5`}
      >
        <div
          className={`w-11 h-11 mx-auto rounded-2xl border flex items-center justify-center ${style.iconBg}`}
        >
          <Icon className="w-6 h-6" />
        </div>

        <h4 className={`text-sm font-black ${style.titleColor}`}>
          {notice.title || style.defaultTitle}
        </h4>

        <p className="text-xs text-white/90 leading-relaxed whitespace-pre-line">{notice.message}</p>

        <button
          type="button"
          onClick={onClose}
          className={`w-full mt-1 py-2 rounded-full bg-gradient-to-r ${style.btnBg} text-xs font-black shadow-md active:scale-95 transition-transform`}
        >
          OK
        </button>
      </div>
    </div>,
    document.body
  );
};

