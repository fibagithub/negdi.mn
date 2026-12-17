import type { Lang } from "./translations";

/**
 * Нэрийн хуудсан дээрх хувийн холбоо барих мэдээлэл.
 * Түлхүүр нь ажилтны QR код (UUID-ийн эхний 8 тэмдэгт, том үсгээр).
 * Мэдээллийн санд албан тушаал бөглөсөн бол тэр нь давамгайлна.
 */
export interface MemberContact {
  phone?: string; // залгахад: +976XXXXXXXX
  email?: string;
  position?: Record<Lang, string>;
}

export const MEMBER_CONTACTS: Record<string, MemberContact> = {
  // ORKHONKHUU Ichinnorov
  "3ECC430F": {
    phone: "+97699110013",
    email: "orkhoo@negdi.mn",
    position: { mn: "Гүйцэтгэх захирал", en: "CEO" },
  },
  // BATBILEG Erdenee
  "31207DE5": {
    phone: "+97686055071",
    email: "batbileg@negdi.mn",
    position: { mn: "ТУЗ-ийн дарга", en: "Board Chairman" },
  },
  // TSENGEL Tseveendorj
  C6F91001: {
    phone: "+97699117386",
    email: "tsengel@negdi.mn",
    position: { mn: "Үйл ажиллагаа хариуцсан захирал", en: "COO" },
  },
  // KHATANBAATAR Lochinjalbuu
  EEBBB1CC: { phone: "+97699098543" },
  // MUNKHBOLD Sukhbaatar
  B63E1B70: { phone: "+97699113052" },
  // NYAMJAV Dorjnyam
  "4BFC1B07": { phone: "+97690900560" },
  // OTGONJARGAL Javzan
  B1EACACF: { phone: "+97699196272" },
};

/** +97699110013 → +976 9911 0013 */
export function formatPhone(phone: string): string {
  const m = phone.match(/^\+976(\d{4})(\d{4})$/);
  return m ? `+976 ${m[1]} ${m[2]}` : phone;
}
