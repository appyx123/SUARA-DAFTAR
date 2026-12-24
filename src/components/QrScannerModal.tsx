"use client";

import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import QRCode from "qrcode";
import { Camera, QrCode, X } from "lucide-react";
import { DEMO_PATIENTS } from "@/core/lexicon-data";

export function QrCameraScanner({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;
  const lastCodeRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;

    async function init() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Kamera tidak tersedia di perangkat/peramban ini.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
            };
          }
        ).BarcodeDetector;
        const detector = BarcodeDetectorCtor
          ? new BarcodeDetectorCtor({ formats: ["qr_code"] })
          : null;

        const tick = async () => {
          if (!active) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          let raw: string | null = null;
          if (v && v.videoWidth > 0) {
            try {
              if (detector) {
                const res = await detector.detect(v);
                if (res[0]?.rawValue) raw = res[0].rawValue;
              } else if (c) {
                c.width = v.videoWidth;
                c.height = v.videoHeight;
                const ctx = c.getContext("2d");
                if (ctx) {
                  ctx.drawImage(v, 0, 0);
                  const img = ctx.getImageData(0, 0, c.width, c.height);
                  const decoded = jsQR(img.data, img.width, img.height);
                  if (decoded?.data) raw = decoded.data;
                }
              }
            } catch {
              // ignore frame decode error
            }
          }
          if (raw) {
            const now = Date.now();
            if (
              raw !== lastCodeRef.current.code ||
              now - lastCodeRef.current.at > 1800
            ) {
              lastCodeRef.current = { code: raw, at: now };
              onDetectedRef.current(raw);
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setError("Izin kamera ditolak. Gunakan kartu simulasi di bawah.");
      }
    }

    init();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="rounded-2xl border-2 border-[#0a2a66] bg-[#0a1f44] text-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 font-bold text-sm">
          <Camera className="w-4 h-4" />
          Pemindai QR Kartu Berobat
        </span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
        >
          <X className="w-3.5 h-3.5" /> Tutup
        </button>
      </div>
      {error ? (
        <p className="text-sm text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded-xl p-3">
          {error}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-64 object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-44 h-44 border-2 border-emerald-400 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
        </div>
      )}
      <p className="text-xs text-blue-100">
        Arahkan kode QR kartu ke kotak hijau. Yang terbaca hanya nomor kartu (bukan NIK).
      </p>
    </div>
  );
}

export function DemoQrCardsGrid() {
  const [dataUrls, setDataUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;
    Promise.all(
      DEMO_PATIENTS.map(async (p) => {
        const url = await QRCode.toDataURL(p.cardCode, {
          width: 140,
          margin: 1,
          color: { dark: "#0a2a66", light: "#ffffff" },
        });
        return [p.cardCode, url] as const;
      })
    ).then((pairs) => {
      if (mounted) setDataUrls(Object.fromEntries(pairs));
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3">
      {DEMO_PATIENTS.map((p) => (
        <div
          key={p.cardCode}
          className="rounded-xl border border-slate-200 bg-white p-3 text-center flex flex-col items-center gap-1.5"
        >
          <span className="text-xs font-semibold text-slate-900">
            {p.displayName}
          </span>
          {dataUrls[p.cardCode] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrls[p.cardCode]}
              alt={`QR ${p.cardCode}`}
              className="w-full max-w-28 aspect-square rounded-lg border border-slate-200"
            />
          ) : (
            <div className="w-full max-w-28 aspect-square rounded-lg bg-slate-100 flex items-center justify-center">
              <QrCode className="w-6 h-6 text-slate-400" />
            </div>
          )}
          <span className="text-[11px] font-mono text-slate-500 break-all">
            {p.cardCode}
          </span>
        </div>
      ))}
    </div>
  );
}
