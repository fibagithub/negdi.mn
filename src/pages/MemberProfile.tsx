import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Phone, Mail, Globe, MapPin, UserPlus, Languages, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { TeamMember } from "@/hooks/useTeamMembers";
import { useLang } from "@/lib/language-context";
import { translations } from "@/lib/translations";
import { matchesShortCode, memberShortCode, downloadText } from "@/lib/member-qr";
import { MEMBER_CONTACTS, formatPhone } from "@/lib/member-contacts";
import SafeHTML from "@/components/SafeHTML";
import logoFull from "@/assets/logo-full.png";

const info = translations.contact.info;
const PHONE_DIAL = "+97675092211";

const L = {
  call: { mn: "Залгах", en: "Call" },
  email: { mn: "И-мэйл", en: "Email" },
  web: { mn: "Вэб сайт", en: "Website" },
  save: { mn: "Холбоо барих хадгалах", en: "Save contact" },
  about: { mn: "Танилцуулга", en: "About" },
  company: { mn: "Компани", en: "Company" },
  contact: { mn: "Холбоо барих", en: "Contact" },
  notFound: { mn: "Ажилтан олдсонгүй", en: "Team member not found" },
  home: { mn: "Нүүр хуудас руу", en: "Go to homepage" },
};

function stripHtml(html: string) {
  const d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent || "").trim();
}

function vcardEscape(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

export default function MemberProfile() {
  const { code = "" } = useParams();
  const { lang, toggleLang } = useLang();
  const [member, setMember] = useState<TeamMember | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.from("team_members").select("*").eq("is_active", true);
      if (!alive) return;
      const found = ((data as TeamMember[]) || []).find((m) => matchesShortCode(m.id, code)) || null;
      setMember(found);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [code]);

  const name = useMemo(() => {
    if (!member) return "";
    return lang === "mn" ? member.name_mn || member.name : member.name_en || member.name;
  }, [member, lang]);
  const contact = member ? MEMBER_CONTACTS[memberShortCode(member.id)] : undefined;
  const position = member
    ? (lang === "mn" ? member.position_mn : member.position_en) || contact?.position?.[lang] || ""
    : "";
  const dialPhone = contact?.phone || PHONE_DIAL;
  const mainEmail = contact?.email || info.email;
  const description = member ? (lang === "mn" ? member.description_mn : member.description_en) : "";

  useEffect(() => {
    if (name) document.title = `${name} — NEGDi`;
  }, [name]);

  const saveContact = () => {
    if (!member) return;
    const nameEn = member.name_en || member.name;
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${vcardEscape(name)}`,
      `N:${vcardEscape(name)};;;;`,
      `ORG:${vcardEscape(info.company)}`,
      position ? `TITLE:${vcardEscape(position)}` : "",
      contact?.phone ? `TEL;TYPE=CELL,VOICE:${contact.phone}` : "",
      `TEL;TYPE=WORK,VOICE:${PHONE_DIAL}`,
      `EMAIL;TYPE=WORK:${mainEmail}`,
      `URL:${window.location.href}`,
      `ADR;TYPE=WORK:;;${vcardEscape(info.address[lang])};;;;Mongolia`,
      description ? `NOTE:${vcardEscape(stripHtml(description))}` : "",
      "END:VCARD",
    ].filter(Boolean);
    downloadText(lines.join("\r\n"), `${nameEn.replace(/\s+/g, "_")}.vcf`, "text/vcard");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-secondary/40">
        <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-secondary/40 p-6 text-center">
        <img src={logoFull} alt="NEGDi" className="h-12 w-auto" />
        <p className="text-muted-foreground">{L.notFound[lang]}</p>
        <Link to="/" className="text-primary font-medium hover:underline">
          {L.home[lang]}
        </Link>
      </div>
    );
  }

  const actions = [
    { icon: Phone, label: L.call[lang], href: `tel:${dialPhone}` },
    { icon: Mail, label: L.email[lang], href: `mailto:${mainEmail}` },
    { icon: Globe, label: L.web[lang], href: "/" },
  ];

  return (
    <div className="min-h-screen bg-secondary/40 flex justify-center sm:py-10">
      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-background sm:rounded-3xl sm:shadow-xl overflow-hidden"
      >
        {/* Толгой хэсэг */}
        <div className="relative h-40" style={{ background: "var(--gradient-brand)" }}>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, white 0, transparent 40%), radial-gradient(circle at 90% 80%, white 0, transparent 35%)",
            }}
          />
          <button
            onClick={toggleLang}
            className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30 transition-colors"
          >
            <Languages className="w-3.5 h-3.5" />
            {lang === "mn" ? "EN" : "MN"}
          </button>
        </div>

        {/* Зураг, нэр */}
        <div className="relative z-10 px-6 -mt-16 text-center">
          <div className="w-32 h-32 mx-auto rounded-3xl overflow-hidden ring-4 ring-background shadow-lg bg-secondary">
            {member.image_url ? (
              <img src={member.image_url} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-primary">
                {name.charAt(0)}
              </div>
            )}
          </div>
          <h1 className="mt-4 text-2xl font-bold leading-tight">{name}</h1>
          {position && <p className="mt-1 text-sm font-medium text-primary">{position}</p>}
          <p className="mt-1 text-xs text-muted-foreground">{info.company}</p>
        </div>

        {/* Үйлдлүүд */}
        <div className="px-6 mt-6 grid grid-cols-3 gap-3">
          {actions.map(({ icon: Icon, label, href }) => (
            <a
              key={label}
              href={href}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-secondary py-3 text-xs font-medium hover:bg-primary/10 hover:text-primary transition-colors"
            >
              <Icon className="w-5 h-5 text-primary" />
              {label}
            </a>
          ))}
        </div>

        <div className="px-6 mt-3">
          <button
            onClick={saveContact}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground hover:bg-accent transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            {L.save[lang]}
          </button>
        </div>

        {/* Танилцуулга */}
        {description && stripHtml(description) && (
          <section className="px-6 mt-8">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              {L.about[lang]}
            </h2>
            <SafeHTML html={description} className="text-sm leading-relaxed text-foreground/80 text-justify" />
          </section>
        )}

        {/* Хувийн холбоо барих */}
        {(contact?.phone || contact?.email) && (
          <section className="px-6 mt-8">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              {L.contact[lang]}
            </h2>
            <ul className="space-y-3 text-sm">
              {contact.phone && (
                <li className="flex gap-3">
                  <Smartphone className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                  <a href={`tel:${contact.phone}`} className="hover:text-primary">{formatPhone(contact.phone)}</a>
                </li>
              )}
              {contact.email && (
                <li className="flex gap-3">
                  <Mail className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                  <a href={`mailto:${contact.email}`} className="hover:text-primary">{contact.email}</a>
                </li>
              )}
            </ul>
          </section>
        )}

        {/* Компанийн мэдээлэл */}
        <section className="px-6 mt-8 mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            {L.company[lang]}
          </h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3">
              <Phone className="w-4 h-4 mt-0.5 text-primary shrink-0" />
              <a href={`tel:${PHONE_DIAL}`} className="hover:text-primary">{info.phone}</a>
            </li>
            <li className="flex gap-3">
              <Mail className="w-4 h-4 mt-0.5 text-primary shrink-0" />
              <a href={`mailto:${info.email}`} className="hover:text-primary">{info.email}</a>
            </li>
            <li className="flex gap-3">
              <MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" />
              <span className="text-muted-foreground">{info.address[lang]}</span>
            </li>
          </ul>
        </section>

        <footer className="border-t border-border py-5 flex justify-center">
          <Link to="/">
            <img src={logoFull} alt="NEGDi Processing Center" className="h-9 w-auto" />
          </Link>
        </footer>
      </motion.main>
    </div>
  );
}
