import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => NativeBarcodeDetector;
  }
}

export function ScannerPage() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handledRef = useRef(false);

  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [qrNotice, setQrNotice] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  useEffect(() => {
    let active = true;
    let rafId = 0;

    function stopAll() {
      if (rafId) cancelAnimationFrame(rafId);
      controlsRef.current?.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    }

    function onDetected(rawCode: string) {
      if (!active || handledRef.current) return;
      const code = rawCode.trim();
      if (!code) return;

      if (/^https?:\/\//i.test(code)) {
        setQrNotice(`QR text detected (not a retail product barcode): ${code}`);
        return;
      }

      handledRef.current = true;
      stopAll();
      navigate(`/product/${encodeURIComponent(code)}`);
    }

    async function startScanner() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage(
          'Camera access is unavailable in this browser. Note that camera scanning requires HTTPS (except localhost).'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!active || !videoRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStatus('scanning');

        // Use hardware-accelerated native BarcodeDetector when available (Chrome / Edge / Android)
        if (window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: [
              'ean_13',
              'ean_8',
              'upc_a',
              'upc_e',
              'code_128',
              'code_39',
              'itf',
              'qr_code',
            ],
          });

          const loop = async () => {
            if (!active || handledRef.current || !videoRef.current) return;
            try {
              const found = await detector.detect(videoRef.current);
              if (found[0]?.rawValue) {
                onDetected(found[0].rawValue);
                return;
              }
            } catch {
              // Ignore transient frame errors
            }
            rafId = requestAnimationFrame(loop);
          };

          rafId = requestAnimationFrame(loop);
          return;
        }

        // Fallback to ZXing for browsers without native BarcodeDetector (e.g. Firefox / Safari)
        const hints = new Map();
        hints.set(DecodeHintType.TRY_HARDER, true);
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.CODE_128,
          BarcodeFormat.CODE_39,
          BarcodeFormat.ITF,
          BarcodeFormat.QR_CODE,
        ]);

        const reader = new BrowserMultiFormatReader(hints);
        const controls = await reader.decodeFromStream(
          stream,
          videoRef.current,
          (result) => {
            if (result) {
              onDetected(result.getText());
            }
          }
        );

        if (!active) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          'Camera permission was denied or the camera could not be started. Please allow camera access or enter the barcode manually.'
        );
      }
    }

    startScanner();

    return () => {
      active = false;
      stopAll();
    };
  }, [navigate]);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = manualBarcode.trim();
    if (!code) return;
    controlsRef.current?.stop();
    navigate(`/product/${encodeURIComponent(code)}`);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Camera Barcode Scanner</h1>
            <p className="text-xs text-slate-500">
              Supports EAN-13, EAN-8, UPC-A, UPC-E, and Code 128
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const track = streamRef.current?.getVideoTracks()[0];
                if (!track) return;
                const nextZoom = !zoomed;
                try {
                  await track.applyConstraints({
                    advanced: [{ zoom: nextZoom ? 2 : 1 } as MediaTrackConstraintSet],
                  });
                  setZoomed(nextZoom);
                } catch {
                  setQrNotice('2x zoom is not supported on this camera.');
                }
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                zoomed
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {zoomed ? '2x Zoom On' : '2x Zoom'}
            </button>
            <button
              type="button"
              onClick={async () => {
                const track = streamRef.current?.getVideoTracks()[0];
                if (!track) return;
                const nextTorch = !torchOn;
                try {
                  await track.applyConstraints({
                    advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
                  });
                  setTorchOn(nextTorch);
                } catch {
                  setQrNotice('Flashlight is not supported on this camera.');
                }
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                torchOn
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {torchOn ? 'Flash On' : 'Flash'}
            </button>
            <button
              type="button"
              onClick={() => {
                controlsRef.current?.stop();
                navigate('/');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>

        {status === 'error' ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800">
            {errorMessage}
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-xl bg-black aspect-video flex items-center justify-center">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <div className="pointer-events-none absolute inset-6 border-2 border-teal-400/80 rounded-xl" />
            {status === 'starting' && (
              <div className="absolute inset-0 bg-slate-900/70 flex items-center justify-center text-white text-sm">
                Starting camera...
              </div>
            )}
          </div>
        )}

        {qrNotice && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
            {qrNotice}
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium text-slate-700">
              Manual Barcode or Photo Scan (for tiny barcodes)
            </label>
            <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-teal-700 text-teal-700 hover:bg-teal-50 text-xs font-semibold">
              Scan from Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  try {
                    const hints = new Map();
                    hints.set(DecodeHintType.TRY_HARDER, true);
                    const imgReader = new BrowserMultiFormatReader(hints);
                    const result = await imgReader.decodeFromImageUrl(url);
                    const code = result.getText().trim();
                    if (code) {
                      controlsRef.current?.stop();
                      navigate(`/product/${encodeURIComponent(code)}`);
                    }
                  } catch {
                    setQrNotice('Could not detect a barcode in that photo. Try a sharper close-up or type it below.');
                  } finally {
                    URL.revokeObjectURL(url);
                  }
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter barcode manually..."
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
            >
              Search Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
