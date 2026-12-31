export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt?: string;
}

export interface SessionInfo {
  id: string;
  device: string;
  location?: string;
  lastActive: string;
  current: boolean;
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  accountNotifications: boolean;
  briefNotifications: boolean;
  securityNotifications: boolean;
}

export interface ApiResponse<T = undefined> {
  status: 'ok' | 'not_configured' | 'unauthorized' | 'error';
  message: string;
  data?: T;
}

export interface PasswordValidationResult {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
  isValid: boolean;
  score: number; // 0..5
  label: 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
}

export function evaluatePasswordStrength(password: string): PasswordValidationResult {
  const minLength = password.length >= 8;
  const uppercase = /[A-Z]/.test(password);
  const lowercase = /[a-z]/.test(password);
  const number = /[0-9]/.test(password);
  const special = /[^A-Za-z0-9]/.test(password);

  const score = [minLength, uppercase, lowercase, number, special].filter(Boolean).length;
  const isValid = score === 5;

  const labels: PasswordValidationResult['label'][] = [
    'Very weak',
    'Very weak',
    'Weak',
    'Fair',
    'Strong',
    'Very strong',
  ];

  return {
    minLength,
    uppercase,
    lowercase,
    number,
    special,
    isValid,
    score,
    label: labels[score],
  };
}
