import QRCode from "qrcode";

/**
 * Ажилтны QR-д орох URL.
 *
 * QR-ийн цэгийн тоог багасгахын тулд:
 *  - UUID-ийн эхний 8 тэмдэгтийг л ашиглана (богино код)
 *  - Бүх URL-ийг ТОМ үсгээр бичиж QR-ийн "alphanumeric" горимд кодлоно.
 *    Энэ горим нь byte горимоос ~1.4 дахин нягт тул QR жижиг (25×25) болно.
 *    Домэйн болон /t/ зам нь том жижиг үсэг ялгахгүй тул утас зөв нээнэ.
 */
const SITE = "HTTPS://WWW.NEGDI.MN";

export function memberShortCode(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export function memberProfileUrl(id: string): string {
  return `${SITE}/T/${memberShortCode(id)}`;
}

export function matchesShortCode(id: string, code: string): boolean {
  return memberShortCode(id) === code.trim().toUpperCase();
}

export interface QrSvgOptions {
  /** Цэгийн өнгө */
  color?: string;
  /** Арын өнгө ("transparent" бол арын дэвсгэргүй) */
  background?: string;
  /** Захын хоосон зай (модулийн тоогоор). Стандарт 4, нэрийн хуудсанд 2-3 хангалттай. */
  margin?: number;
  /** Энгийн цэгийн булангийн бөөрөнхийлөлт 0..0.5 */
  dotRadius?: number;
}

/** URL-ээс бөөрөнхий булантай QR-ийн SVG мөр үүсгэнэ. */
export function buildRoundedQrSvg(text: string, opts: QrSvgOptions = {}): { svg: string; modules: number } {
  const { color = "#111111", background = "#ffffff", margin = 3, dotRadius = 0.38 } = opts;

  const isAlnum = /^[0-9A-Z $%*+\-./:]+$/.test(text);
  const qr = QRCode.create(isAlnum ? [{ data: text, mode: "alphanumeric" }] : text, {
    errorCorrectionLevel: "M",
  });

  const n = qr.modules.size;
  const data = qr.modules.data;
  const dark = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && !!data[r * n + c];

  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  const total = n + margin * 2;
  const parts: string[] = [];

  // Энгийн цэгүүд — бөөрөнхий булантай дөрвөлжин
  const rr = Math.max(0, Math.min(0.5, dotRadius));
  let dots = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!dark(r, c) || inFinder(r, c)) continue;
      const x = c + margin;
      const y = r + margin;
      dots += roundedRectPath(x, y, 1, 1, rr);
    }
  }
  parts.push(`<path d="${dots}" fill="${color}"/>`);

  // Гурван буланд байрлах "нүд" (finder pattern) — бөөрөнхий
  const finders: Array<[number, number]> = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];
  for (const [r, c] of finders) {
    const x = c + margin;
    const y = r + margin;
    const ring = roundedRectPath(x, y, 7, 7, 2.2) + roundedRectPath(x + 1, y + 1, 5, 5, 1.5, true);
    parts.push(`<path d="${ring}" fill="${color}" fill-rule="evenodd"/>`);
    parts.push(`<path d="${roundedRectPath(x + 2, y + 2, 3, 3, 1)}" fill="${color}"/>`);
  }

  const bg =
    background === "transparent"
      ? ""
      : `<rect width="${total}" height="${total}" rx="${margin > 0 ? 2 : 0}" fill="${background}"/>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="geometricPrecision">` +
    bg +
    parts.join("") +
    `</svg>`;

  return { svg, modules: n };
}

function roundedRectPath(x: number, y: number, w: number, h: number, r: number, reverse = false): string {
  r = Math.min(r, w / 2, h / 2);
  const f = (v: number) => +v.toFixed(3);
  if (r <= 0) {
    return reverse
      ? `M${f(x)} ${f(y)}v${h}h${w}v${-h}z`
      : `M${f(x)} ${f(y)}h${w}v${h}h${-w}z`;
  }
  if (!reverse) {
    return (
      `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}` +
      `v${f(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}` +
      `h${f(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}` +
      `v${f(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}z`
    );
  }
  // Эсрэг чиглэлтэй (нүх гаргахад)
  return (
    `M${f(x + r)} ${f(y)}a${r} ${r} 0 0 0 ${-r} ${r}` +
    `v${f(h - 2 * r)}a${r} ${r} 0 0 0 ${r} ${r}` +
    `h${f(w - 2 * r)}a${r} ${r} 0 0 0 ${r} ${-r}` +
    `v${f(-(h - 2 * r))}a${r} ${r} 0 0 0 ${-r} ${-r}z`
  );
}

/** SVG-ийг PNG болгож татна (хэвлэлд 2048px). */
export async function downloadSvgAsPng(svg: string, filename: string, size = 2048): Promise<void> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, size, size);
    const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/png"));
    triggerDownload(blob, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadText(text: string, filename: string, type: string): void {
  triggerDownload(new Blob([text], { type }), filename);
}

function triggerDownload(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
