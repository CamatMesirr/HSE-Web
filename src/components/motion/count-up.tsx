// ============================================================================
// CountUp — angka KPI yang menghitung naik (anime.js v4, MIT).
// Pola resmi anime.js ("JavaScript Objects"): animasi objek polos { v }
// menuju nilai target dengan modifier utils.round(), tulis ke DOM di onUpdate.
// Dipakai HANYA untuk angka KPI saat pertama tampil / saat nilainya berubah
// (pengecualian yang diizinkan: "tanpa animasi pada angka/data yang sedang
// dibaca kecuali count-up KPI saat pertama tampil").
//   - Durasi 300 ms (batas atas aturan masuk 100–300 ms), ease outCubic.
//   - Hormati prefers-reduced-motion: nilai akhir langsung ditulis.
//   - Nilai null/"—"/"Belum diisi" tetap ditangani pemanggil — komponen ini
//     hanya menerima angka.
// Import ESM v4 (tanpa default export): `import { animate, utils } from 'animejs'`.
// ============================================================================

import { useEffect, useRef } from 'react';
import { animate, utils } from 'animejs';

type CountUpProps = {
  value: number;
  /** Jumlah desimal (0 = bilangan bulat, 2 = TRIR/LTIFR). */
  decimals?: number;
  /** Format kustom; default: id-ID (pemisah ribuan ".", desimal ","). */
  format?: (n: number) => string;
  className?: string;
  /** Durasi dalam ms. Default 300 (batas atas aturan masuk). */
  duration?: number;
};

export function CountUp({ value, decimals = 0, format, className, duration = 300 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(0);

  const fmt =
    format ??
    ((n: number) =>
      n.toLocaleString('id-ID', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = prevRef.current;
    prevRef.current = value;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      from === value
    ) {
      el.textContent = fmt(value);
      return;
    }
    const obj = { v: from };
    const anim = animate(obj, {
      v: value,
      duration,
      ease: 'outCubic',
      modifier: utils.round(decimals),
      onUpdate: () => {
        el.textContent = fmt(obj.v);
      },
    });
    return () => {
      anim.revert();
    };
    // fmt sengaja tidak di-dependency: format turunan dari decimals/format
    // yang stabil selama hidup kartu; value adalah pemicu animasi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decimals, duration]);

  return (
    <span ref={ref} className={className}>
      {fmt(0)}
    </span>
  );
}
