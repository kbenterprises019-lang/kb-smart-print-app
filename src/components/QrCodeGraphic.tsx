import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeGraphicProps {
  value: string;
  size?: number;
  className?: string;
}

export function QrCodeGraphic({ value, size = 160, className = '' }: QrCodeGraphicProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#0B1C30',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center rounded-md bg-white border border-light-outline-variant text-xs font-mono text-light-on-surface-variant ${className}`}
        style={{ width: size, height: size }}
      >
        {value.slice(0, 8)}
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for ${value}`}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`rounded-md bg-white p-1.5 border border-light-outline-variant block ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
