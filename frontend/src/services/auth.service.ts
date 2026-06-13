import { API_BASE_URL } from '../config/api.config';

export type UserRole = 'citizen' | 'registry' | 'taxes' | 'super_admin';

export interface AuthUser {
  id: string;
  email?: string;
  role: UserRole;
  citizenId: string | null;
}

export interface LoginResponse {
  data: {
    token: string;
    user: AuthUser & { email: string };
  };
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
}

type AuthChangeCallback = (state: AuthState) => void;

class AuthService {
  private token: string | null = null;
  private user: AuthUser | null = null;
  private listeners: Set<AuthChangeCallback> = new Set();

  getToken(): string | null {
    return this.token;
  }

  getUser(): AuthUser | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return this.token !== null && this.user !== null;
  }

  getState(): AuthState {
    return {
      user: this.user,
      isAuthenticated: this.isAuthenticated()
    };
  }

  subscribe(callback: AuthChangeCallback): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    const state = this.getState();
    this.listeners.forEach(callback => callback(state));
  }

  async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { success: false, error: errorData.error || 'Login failed.' };
      }

      const result: LoginResponse = await response.json();
      
      this.token = result.data.token;
      this.user = {
        id: result.data.user.id,
        role: result.data.user.role,
        citizenId: result.data.user.citizenId
      };

      this.notifyListeners();
      return { success: true };
    } catch {
      return { success: false, error: 'Connection error. Please try again.' };
    }
  }

  logout(): void {
    this.token = null;
    this.user = null;
    this.notifyListeners();
  }

  async fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (response.status === 401) {
      this.logout();
    }

    return response;
  }

  hasRole(...roles: UserRole[]): boolean {
    if (!this.user) return false;
    return roles.includes(this.user.role);
  }

  isEmployee(): boolean {
    return this.hasRole('registry', 'taxes', 'super_admin');
  }

  canEditNews(): boolean {
    return this.isEmployee();
  }

  canEditPublicDocuments(): boolean {
    return this.isEmployee();
  }

  canEditTaxes(): boolean {
    return this.hasRole('taxes', 'super_admin');
  }

  canEditProperties(): boolean {
    return this.hasRole('registry', 'super_admin');
  }

  canEditAppointments(): boolean {
    return this.hasRole('citizen', 'registry', 'super_admin');
  }

  canEditRequests(): boolean {
    return this.hasRole('registry', 'super_admin');
  }

  canEditCitizens(): boolean {
    return this.hasRole('citizen', 'super_admin');
  }

  canViewAllCitizens(): boolean {
    return this.hasRole('super_admin');
  }

  canCreateCitizen(): boolean {
    return this.hasRole('super_admin');
  }

  canDeleteCitizen(): boolean {
    return this.hasRole('super_admin');
  }

  canCreateProperty(): boolean {
    return this.hasRole('registry', 'super_admin');
  }

  canCreateRequest(): boolean {
    return this.hasRole('citizen', 'registry', 'super_admin');
  }

  canCreateAppointment(): boolean {
    return this.hasRole('citizen', 'registry', 'super_admin');
  }

  canDeleteAppointment(): boolean {
    return this.hasRole('registry', 'super_admin');
  }
}

export const authService = new AuthService();
