export interface Spot {
  id: string;
  label: string;
  metro: string;
  lon: number;
  lat: number;
}

export const SPOTS: Spot[] = [
  { id: "bitza", label: "Битцевский лес", metro: "Новоясеневская", lon: 37.553, lat: 55.6 },
  { id: "sanduny", label: "Сандуны", metro: "Кузнецкий Мост", lon: 37.621, lat: 55.764 },
  { id: "gorky", label: "Парк Горького", metro: "Парк культуры", lon: 37.601, lat: 55.729 },
  { id: "sparrow", label: "Воробьёвы горы", metro: "Воробьёвы горы", lon: 37.545, lat: 55.71 },
  { id: "yauza", label: "Долина Яузы", metro: "Ботанический сад", lon: 37.638, lat: 55.844 },
  { id: "chistye", label: "Чистые пруды", metro: "Чистые пруды", lon: 37.638, lat: 55.76 },
  { id: "arbat", label: "Подвал на Арбате", metro: "Смоленская", lon: 37.582, lat: 55.747 },
];

export const VALUE_LABELS: Record<string, string> = {
  "bez-alkogolya": "без алкоголя",
  pohody: "походы",
  banya: "баня",
  yoga: "йога",
  online: "онлайн",
  holod: "моржевание",
  nastolki: "настолки",
};

export const FILTERS = [
  { id: "bez-alkogolya", label: "без алкоголя" },
  { id: "pohody", label: "походы" },
  { id: "banya", label: "баня" },
  { id: "yoga", label: "йога" },
  { id: "online", label: "онлайн" },
] as const;
