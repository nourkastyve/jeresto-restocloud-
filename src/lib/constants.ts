export const ROLES = ["SUPER_ADMIN", "GERANT", "MANAGER", "SERVEUR", "CUISINIER"] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REFUSED: "REFUSED",
  PREPARING: "PREPARING",
  READY: "READY",
  SERVED: "SERVED",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  ACCEPTED: "Acceptée",
  REFUSED: "Refusée",
  PREPARING: "En préparation",
  READY: "Prête",
  SERVED: "Servie",
};

export const STATUS_TONE: Record<string, string> = {
  PENDING: "warn",
  ACCEPTED: "accent",
  REFUSED: "bad",
  PREPARING: "accent",
  READY: "good",
  SERVED: "good",
};

export const DEFAULT_DISH_IMAGES = [
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1525351484163-7529414344d8?w=800&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=800&q=80&auto=format&fit=crop",
];
