import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function RoomCodeChip({ roomId, copyValue = '', title = 'Copy room code' }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const value = copyValue || roomId;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored on restricted origins
    }
  }

  return (
    <button
      type="button"
      className={`room-code-chip ${copied ? 'room-code-chip--copied' : ''}`}
      onClick={handleCopy}
      title={title}
      aria-label={copied ? 'Copied to clipboard' : title}
    >
      <span>{roomId}</span>
      {copied ? (
        <>
          <Check size={14} strokeWidth={2.5} />
          <span className="room-code-chip-label">Copied</span>
        </>
      ) : (
        <Copy size={13} strokeWidth={2.2} />
      )}
    </button>
  );
}
