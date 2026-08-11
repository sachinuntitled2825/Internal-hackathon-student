import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Spinner from "./Spinner";

export default function QRDisplay({ value, size = 220 }) {
  const [dataUrl, setDataUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div key={value} className="animate-pop-in flex items-center justify-center rounded-2xl bg-white p-3 shadow-inner">
      {dataUrl ? (
        <img src={dataUrl} alt="Attendance QR" style={{ width: size, height: size }} className="rounded-lg" />
      ) : (
        <div className="flex items-center justify-center" style={{ width: size, height: size }}>
          <Spinner size={28} />
        </div>
      )}
    </div>
  );
}
