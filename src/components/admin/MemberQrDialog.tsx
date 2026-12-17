import { useMemo, useState } from "react";
import { X, Download, ExternalLink, Copy } from "lucide-react";
import type { TeamMember } from "@/hooks/useTeamMembers";
import { useLang } from "@/lib/language-context";
import { buildRoundedQrSvg, downloadSvgAsPng, downloadText, memberProfileUrl, memberShortCode } from "@/lib/member-qr";

const COLORS = [
  { value: "#111111", label: "Хар" },
  { value: "#B82346", label: "NEGDi" },
  { value: "#3F4146", label: "Саарал" },
];

export default function MemberQrDialog({ member, onClose }: { member: TeamMember; onClose: () => void }) {
  const { lang } = useLang();
  const [color, setColor] = useState(COLORS[0].value);
  const [transparent, setTransparent] = useState(false);

  const url = memberProfileUrl(member.id);
  const { svg, modules } = useMemo(
    () => buildRoundedQrSvg(url, { color, background: transparent ? "transparent" : "#ffffff" }),
    [url, color, transparent],
  );
  const fileBase = `QR_${(member.name_en || member.name).replace(/\s+/g, "_")}`;
  const code = memberShortCode(member.id);
  const openUrl = `https://www.negdi.mn/t/${code}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 p-4" onClick={onClose}>
      <div
        className="bg-background rounded-xl border border-border p-6 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">{lang === "mn" ? "Нэрийн хуудасны QR" : "Business card QR"}</h3>
            <p className="text-xs text-muted-foreground">{member.name_mn || member.name}</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>

        <div
          className="mx-auto w-56 h-56 rounded-2xl border border-border overflow-hidden"
          style={transparent ? { backgroundImage: "repeating-conic-gradient(#eee 0 25%, #fff 0 50%)", backgroundSize: "16px 16px" } : undefined}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          {modules}×{modules} {lang === "mn" ? "цэг" : "modules"} · {url}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c.value}
                title={c.label}
                onClick={() => setColor(c.value)}
                className={`w-7 h-7 rounded-full border-2 ${color === c.value ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
                style={{ background: c.value }}
              />
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
            {lang === "mn" ? "Тунгалаг фон" : "Transparent"}
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => downloadText(svg, `${fileBase}.svg`, "image/svg+xml")}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-accent transition-colors"
          >
            <Download className="w-4 h-4" /> SVG
          </button>
          <button
            onClick={() => downloadSvgAsPng(svg, `${fileBase}.png`)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-input text-sm font-medium hover:bg-muted transition-colors"
          >
            <Download className="w-4 h-4" /> PNG
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(openUrl)}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted"
          >
            <Copy className="w-3.5 h-3.5" /> {lang === "mn" ? "Холбоос хуулах" : "Copy link"}
          </button>
          <a
            href={`/t/${code}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted"
          >
            <ExternalLink className="w-3.5 h-3.5" /> {lang === "mn" ? "Хуудсыг үзэх" : "Open page"}
          </a>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground leading-snug">
          {lang === "mn"
            ? "Хэвлэхэд SVG-г ашиглана уу (хэмжээ алдагдахгүй). Нэрийн хуудсан дээр хамгийн багадаа 1.5×1.5 см."
            : "Use SVG for print (lossless). Minimum 1.5×1.5 cm on a business card."}
        </p>
      </div>
    </div>
  );
}
