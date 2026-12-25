import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import type { Language } from "../types/medeasy";
import { getLanguageOption } from "../lib/i18n";

interface VoiceControlsProps {
  textEn: string;
  textLocal: string;
  defaultLanguage: Language;
  preferOnlineVoice?: boolean;
  voiceRate?: number;
  isOnline?: boolean;
  compact?: boolean;
  label?: string;
}

export function VoiceControls({
  textEn,
  textLocal,
  defaultLanguage,
  preferOnlineVoice = true,
  voiceRate = 0.9,
  isOnline = true,
  compact = false,
  label,
}: VoiceControlsProps) {
  const localLangOpt = getLanguageOption(defaultLanguage === "en" ? "hi" : defaultLanguage);
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [engineNote, setEngineNote] = useState<string>("");
  const [error, setError] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setLang(defaultLanguage);
  }, [defaultLanguage]);

  const stopAll = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  };

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, []);

  const currentOpt = getLanguageOption(lang);
  const currentText = (lang === "en" ? textEn : textLocal).trim() || textEn.trim() || textLocal.trim();

  const playDeviceSpeech = (text: string, targetLang: Language) => {
    setError("");
    const opt = getLanguageOption(targetLang);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Voice reading is not supported in this browser.");
      setStatus("idle");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const prefix = targetLang.toLowerCase();
    const match =
      voices.find((v) => v.lang.toLowerCase() === opt.bcp47.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (match) {
      utterance.voice = match;
      utterance.lang = match.lang;
    } else {
      utterance.lang = opt.bcp47;
    }
    utterance.rate = Math.min(1.2, Math.max(0.7, voiceRate));
    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => {
      setStatus("idle");
      setError("Could not start device voice playback.");
    };
    setEngineNote(`${opt.nativeName} · Device voice`);
    setStatus("playing");
    window.speechSynthesis.speak(utterance);
  };

  const handlePlay = async () => {
    if (!currentText) return;
    setError("");

    if (status === "paused") {
      if (audioRef.current) {
        await audioRef.current.play();
        setStatus("playing");
        return;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
        setStatus("playing");
        return;
      }
    }

    stopAll();

    if (preferOnlineVoice && isOnline) {
      setStatus("loading");
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: currentText.slice(0, 2400), language: lang }),
        });
        if (!res.ok) throw new Error("Voice API unavailable");
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) throw new Error("Empty audio");
        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || "audio/wav" });
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        const audio = new Audio(url);
        audio.playbackRate = Math.min(1.25, Math.max(0.75, voiceRate));
        audio.onended = () => setStatus("idle");
        audio.onerror = () => {
          stopAll();
          playDeviceSpeech(currentText, lang);
        };
        audioRef.current = audio;
        setEngineNote(`${currentOpt.nativeName} · Clear AI voice`);
        await audio.play();
        setStatus("playing");
        return;
      } catch {
        playDeviceSpeech(currentText, lang);
        return;
      }
    }

    playDeviceSpeech(currentText, lang);
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setStatus("paused");
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setStatus("paused");
    }
  };

  const handleReplay = () => {
    stopAll();
    void handlePlay();
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-xl bg-[#EFF6F4] p-1">
          <button
            type="button"
            onClick={() => {
              stopAll();
              setLang("en");
            }}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
              lang === "en" ? "bg-white text-[#132A26] shadow-xs" : "text-[#435E58]"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => {
              stopAll();
              setLang(localLangOpt.code);
            }}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
              lang !== "en" ? "bg-white text-[#132A26] shadow-xs" : "text-[#435E58]"
            }`}
          >
            {localLangOpt.nativeName}
          </button>
        </div>

        {status === "playing" ? (
          <button
            type="button"
            onClick={handlePause}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048] whitespace-nowrap shrink-0"
          >
            <Pause className="h-4 w-4" />
            Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            disabled={status === "loading" || !currentText}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {status === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {status === "paused" ? "Resume" : label || "Listen"}
          </button>
        )}

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8E5E1] bg-white text-[#132A26] hover:bg-[#EFF6F4]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        {error && <span className="text-xs text-[#9E2121]">{error}</span>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#D8E5E1] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F3FA] text-[#175C85]">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#132A26]">
              {label || `Listen in ${currentOpt.englishName}`}
            </p>
            <p className="text-xs text-[#5F7973]">
              {engineNote || `${currentOpt.nativeName} · English`}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center rounded-xl bg-[#EFF6F4] p-1">
          <button
            type="button"
            onClick={() => {
              stopAll();
              setLang("en");
            }}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold whitespace-nowrap shrink-0 ${
              lang === "en" ? "bg-white text-[#132A26] shadow-xs" : "text-[#435E58]"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => {
              stopAll();
              setLang(localLangOpt.code);
            }}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold whitespace-nowrap shrink-0 ${
              lang !== "en" ? "bg-white text-[#132A26] shadow-xs" : "text-[#435E58]"
            }`}
          >
            {localLangOpt.nativeName}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {status === "playing" ? (
          <button
            type="button"
            onClick={handlePause}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-5 text-base font-semibold text-white hover:bg-[#0F6048] whitespace-nowrap"
          >
            <Pause className="h-5 w-5" />
            Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            disabled={status === "loading" || !currentText}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-5 text-base font-semibold text-white hover:bg-[#0F6048] disabled:opacity-60 whitespace-nowrap"
          >
            {status === "loading" ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Play className="h-5 w-5" />
            )}
            {status === "paused" ? "Resume" : "Play Aloud"}
          </button>
        )}

        <button
          type="button"
          onClick={handleReplay}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4] whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" />
          Replay
        </button>

        {status !== "idle" && (
          <button
            type="button"
            onClick={stopAll}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#435E58] hover:bg-[#FDECEC] hover:text-[#9E2121] whitespace-nowrap"
          >
            <Square className="h-4 w-4" />
            Stop
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 text-sm text-[#9E2121]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
