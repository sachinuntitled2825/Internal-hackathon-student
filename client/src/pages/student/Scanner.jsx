import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { ScanLine, CheckCircle2, XCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { useAuth, getDeviceId } from "../../context/AuthContext";
import { markAttendance } from "../../api/attendance";
import { extractError } from "../../api/axios";
import Spinner from "../../components/Spinner";

function decodeQr(text) {
  try {
    let raw = (text || "").trim();
    const idx = raw.lastIndexOf("/scan/");
    if (idx !== -1) raw = raw.slice(idx + 6);
    const decoded = atob(raw.replace(/-/g, "+").replace(/_/g, "/"));
    const parsed = JSON.parse(decoded);
    if (parsed.sessionId && parsed.token) return parsed;
  } catch {
    /* fall through */
  }
  return null;
}

export default function StudentScanner() {
  const { user } = useAuth();
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [result, setResult] = useState(null); // { ok, message, name }
  const [submitting, setSubmitting] = useState(false);
  const [startKey, setStartKey] = useState(0);

  async function pickCameraConfig() {
    let cameras = [];
    try {
      cameras = await Html5Qrcode.getCameras();
    } catch {
      /* enumeration failed, fall through */
    }
    if (cameras.length) {
      const back = cameras.find((c) => /back|rear|environment/i.test(c.label || ""));
      if (back) return { deviceId: { exact: back.id } };
      if (cameras.length === 1) return { deviceId: { exact: cameras[0].id } };
    }
    return { facingMode: "environment" };
  }

  useEffect(() => {
    if (result) return;
    let stopped = false;

    const start = async () => {
      setCameraError(null);
      setScanning(false);
      try {
        const proto = window.location.protocol;
        const onLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
        if (proto !== "https:" && !onLocalhost) {
          setCameraError("The camera only works over HTTPS. Open https://<PC-LAN-IP>:5443 on your phone instead.");
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Your browser does not support camera access. Try Chrome or Safari.");
          return;
        }
        const permStream = await navigator.mediaDevices.getUserMedia({ video: true });
        permStream.getTracks().forEach((t) => t.stop());

        const cameraConfig = await pickCameraConfig();
        const scanner = new Html5Qrcode("qr-reader", { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          cameraConfig,
          { fps: 10, qrbox: { width: 260, height: 260 } },
          async (decodedText) => {
            if (stopped || !decodedText) return;
            await handleScan(decodedText.trim());
          },
          () => {}
        );
        setScanning(true);
      } catch (err) {
        const msg = String(err?.message || err);
        if (err?.name === "NotAllowedError" || /permission/i.test(msg)) {
          setCameraError("Camera permission was denied. Tap the camera icon in the address bar, allow camera access for this site, then tap Retry.");
        } else if (err?.name === "NotFoundError" || /no camera|could not start|couldn't start/i.test(msg)) {
          setCameraError("No usable camera was detected on this device.");
        } else {
          setCameraError(`Could not start the camera (${msg}). Tap Retry, or allow camera access in your browser settings.`);
        }
      }
    };

    start();

    return () => {
      stopped = true;
      const sc = scannerRef.current;
      if (sc) {
        try {
          sc.stop()
            .then(() => sc.clear())
            .catch(() => {});
        } catch {
          try {
            sc.clear();
          } catch {
            /* ignore */
          }
        }
        scannerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, startKey]);

  const handleScan = async (decodedText) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const sc = scannerRef.current;
      if (sc) {
        try {
          await sc.stop();
        } catch {
          /* scanner already stopped */
        }
        try {
          sc.clear();
        } catch {
          /* ignore */
        }
      }
      const qr = decodeQr(decodedText);
      if (!qr) {
        setResult({ ok: false, message: "This is not a Smart Curriculum attendance QR." });
        return;
      }
      const rec = await markAttendance({ sessionId: qr.sessionId, token: qr.token, deviceId: getDeviceId() });
      setResult({ ok: true, name: user.name, rec });
    } catch (err) {
      setResult({ ok: false, message: extractError(err, "Scan could not be processed") });
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setResult(null);
    setCameraError(null);
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header className="animate-fade-in-up text-center">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">Scan Attendance QR</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Point your camera at the teacher's live QR code to mark yourself present.
        </p>
      </header>

      {cameraError && (
        <div className="card animate-fade-in border-rose-500/40 p-6 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">{cameraError}</p>
          <button
            onClick={() => setStartKey((k) => k + 1)}
            className="btn-primary mt-5"
          >
            <RotateCcw className="h-4 w-4" /> Retry camera
          </button>
        </div>
      )}

      {!result && !cameraError && (
        <div className="card relative animate-fade-in-up overflow-hidden p-6">
          <div className="relative mx-auto aspect-square max-w-sm overflow-hidden rounded-2xl bg-slate-950">
            <div id="qr-reader" className="h-full w-full" />
            {/* scanner overlay */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-8 rounded-2xl border-2 border-brand-500/70" />
              <div className="absolute left-8 right-8 h-0.5 animate-[scan-line_2.4s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-brand-400 to-transparent" />
            </div>
            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60">
                <div className="text-center">
                  <Spinner size={28} />
                  <p className="mt-2 text-xs text-slate-300">Starting camera…</p>
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Each QR token is valid for one 10-second window and is verified server-side.
          </div>
        </div>
      )}

      {result && (
        <div className={`card animate-pop-in p-8 text-center ${result.ok ? "border-emerald-500/40" : "animate-shake border-rose-500/40"}`}>
          {result.ok ? (
            <>
              <span className="mx-auto flex h-20 w-20 animate-pulse-ring items-center justify-center rounded-full bg-emerald-500/15">
                <CheckCircle2 className="h-11 w-11 text-emerald-500" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">You're marked present!</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {user.name} · {new Date().toLocaleTimeString()}
              </p>
              <button onClick={reset} className="btn-primary mt-6">
                <RotateCcw className="h-4 w-4" /> Scan another
              </button>
            </>
          ) : (
            <>
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/15">
                <XCircle className="h-11 w-11 text-rose-500" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">Scan rejected</h2>
              <p className="mt-1 text-sm text-rose-500">{result.message}</p>
              <button onClick={reset} className="btn-primary mt-6">
                <ScanLine className="h-4 w-4" /> Try again
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
