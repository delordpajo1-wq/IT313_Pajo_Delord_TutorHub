export type AuthUser = {
  id: string;
  fullName: string;
  studentId: string;
  email: string;
  campus: string;
  photoUri?: string | null;
};

export type RegisterInput = {
  fullName: string;
  studentId: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};