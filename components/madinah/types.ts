/** أنواع سجل مواضع المدينة المنورة في السنة الأولى. */

export type Confidence = 'موثق' | 'مرجح' | 'استنتاجي';

export type SourceRef = {
  work: string;
  loc?: string;
  url?: string;
  note?: string;
};

export type Geom = {
  /** العرض شرقًا (متر) */
  w?: number;
  /** العمق جنوبًا (متر) */
  d?: number;
  /** الارتفاع (متر) */
  h?: number;
  /** مركز البناء شرقًا، من وسط المسجد */
  x?: number;
  /** مركز البناء جنوبًا، من وسط المسجد */
  z?: number;
  /** عدد التكرار (حجرات، أبواب) */
  count?: number;
};

export type Place = {
  id: string;
  name_ar: string;
  kind: string;
  group: string;
  side_ar?: string;
  door_ar?: string | null;
  /** ثقة الموضع */
  confidence: Confidence;
  /** هل الشكل والأبعاد من المصدر أم استنتاجية */
  form: 'documented' | 'inferred';
  basis_ar: string;
  quote_ar?: string;
  sources: SourceRef[];
  today_ar?: string;
  dims_note_ar?: string;
  geom?: Geom;
};

export type AnchorRef = { id: string; name_ar: string; lat: number; lon: number; source: string };

export type Well = {
  id: string;
  name_ar: string;
  anchor: string | null;
  offset_m?: { east: number; north: number };
  radius_m?: number;
  map_mode: 'pin' | 'list';
  status_ar: string;
  relation_ar: string;
  quote_ar?: string;
  sources: SourceRef[];
};

export type ArchiveItem = {
  id: string;
  title_ar: string;
  holder_ar: string;
  ref: string;
  url: string;
  note_ar: string;
};

export type Registry = {
  meta: {
    version: string;
    city: string;
    era_ar: string;
    scope_ar: string;
    coords_ar: string;
    cubit_m: number;
    notice_ar: string;
    door_layout_note_ar?: string;
    read_status_ar: string[];
  };
  sources: Record<string, { work: string; author?: string; url?: string; note?: string }>;
  places: Place[];
  anchors?: AnchorRef[];
  wells?: Well[];
  archive?: ArchiveItem[];
};
