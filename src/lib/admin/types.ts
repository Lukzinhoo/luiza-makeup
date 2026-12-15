export type AdminRole = "owner" | "admin";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
}

export interface AdminSession {
  id: string;
  userId: string;
  expiresAt: number;
  createdAt: number;
}

export interface AuthenticatedAdmin {
  user: AdminUser;
  session: AdminSession;
}
