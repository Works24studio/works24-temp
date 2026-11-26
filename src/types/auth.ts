export type PersonaEnum = "CANDIDATE" | "FREELANCER" | "EMPLOYER" | "ADMIN";

export type OTPPurpose = "LOGIN" | "REGISTER" | "RESET_PASSWORD";

export interface SendOTPRequest {
  email: string;
  purpose: OTPPurpose;
  intended_persona: PersonaEnum;
}

export interface SendOTPResponse {
  success: boolean;
  message: string;
}

export interface VerifyOTPRequest {
  email: string;
  otp: string; // 6 numeric digits
  purpose: OTPPurpose;
  intended_persona: PersonaEnum;
  full_name?: string | null;
  new_password?: string | null;
}

export interface PasswordLoginRequest {
  email: string;
  password: string;
}

export interface SwitchPersonaRequest {
  target_persona: PersonaEnum;
}

export interface UserPublic {
  id: string;
  email: string;
  full_name: string;
  is_email_verified: boolean;
  active_persona: PersonaEnum;
  is_freelancer_enabled: boolean;
  is_employer_enabled: boolean;
  is_super_admin: boolean;
  last_login_at: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  session_id: string;
  user: UserPublic;
}

export interface SwitchPersonaResponse {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: UserPublic;
}

export interface SessionInfo {
  session_id: string;
  device: string;
  ip: string;
  created_at: string;
  is_current: boolean;
}

export interface AuthActionResponse {
  success: boolean;
  message: string;
}

export interface FastAPIValidationItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export interface FastAPIErrorPayload {
  detail: string | FastAPIValidationItem[];
}