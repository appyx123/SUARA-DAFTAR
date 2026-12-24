/**
 * ASR Adapter Pattern:
 * Saat ini menggunakan Web Speech API (id-ID) bawaan peramban (Chrome).
 * Dirancang agar mudah diganti ke on-device ASR (mis. Whisper lokal)
 * pada tahap pilot/produksi tanpa mengubah UI maupun mesin triase.
 */

export interface SpeechResultEvent {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export interface SpeechRecognitionAdapter {
  readonly providerName: string;
  isSupported(): boolean;
  start(callbacks: {
    lang?: string;
    interimResults?: boolean;
    onStart?: () => void;
    onResult?: (res: SpeechResultEvent) => void;
    onError?: (message: string, rawCode?: string) => void;
    onEnd?: () => void;
  }): () => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult:
    | ((event: {
        results: ArrayLike<
          ArrayLike<{ transcript: string; confidence: number }> & {
            isFinal: boolean;
          }
        >;
      }) => void)
    | null;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const webSpeechAdapter: SpeechRecognitionAdapter = {
  providerName: "Web Speech API (Browser)",
  isSupported() {
    return getSpeechRecognitionCtor() !== null;
  },
  start({
    lang = "id-ID",
    interimResults = true,
    onStart,
    onResult,
    onError,
    onEnd,
  }) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onError?.(
        "Pengenalan suara tidak didukung di peramban ini. Gunakan Chrome atau mode demo teks.",
        "unsupported"
      );
      return () => {};
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.interimResults = interimResults;
    recognition.continuous = false;

    recognition.onstart = () => onStart?.();
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (!last || !last[0]) return;
      onResult?.({
        transcript: last[0].transcript,
        confidence: last[0].confidence || 0.9,
        isFinal: last.isFinal,
      });
    };
    recognition.onerror = (event) => {
      const msg =
        event.error === "not-allowed"
          ? "Izin mikrofon ditolak. Mohon izinkan mikrofon atau gunakan mode demo teks."
          : event.error === "network"
            ? "Koneksi internet dibutuhkan oleh Web Speech API peramban."
            : "Suara tidak terdengar jelas. Silakan coba lagi.";
      onError?.(msg, event.error);
    };
    recognition.onend = () => onEnd?.();

    try {
      recognition.start();
    } catch {
      onError?.("Mikrofon sedang aktif atau gagal dimulai.", "start-error");
    }

    return () => {
      try {
        recognition.abort();
      } catch {
        // ignore cleanup errors
      }
    };
  },
};
