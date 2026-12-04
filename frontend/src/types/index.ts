export type Role = "ADMIN" | "USER" | "STORE_OWNER";
export interface User {
  id: string; name: string; email: string; address: string; role: Role;
}
export interface Pagination { page: number; limit: number; total: number; totalPages: number; }
export interface Store {
  id: string; name: string; email: string; address: string;
  overallRating: number | null; totalRatings: number;
  userRating?: number | null; userRatingId?: string | null;
  owner?: { id: string; name: string; email: string } | null;
}
export interface Rating {
  id: string; rating: number; createdAt: string; updatedAt: string;
  store?: { id: string; name: string; address: string };
  user?: { id: string; name: string; email: string };
}
export interface ApiList<T> { data: T[]; pagination: Pagination; }
