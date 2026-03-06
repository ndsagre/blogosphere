import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

interface AuthResponse {
  token: string;
  user: any;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  private TOKEN_KEY = 'blogosphere_token';
  private USER_KEY = 'blogosphere_user';

  private _user = signal<any | null>(this.getStoredUser());
  private _token = signal<string | null>(localStorage.getItem(this.TOKEN_KEY));

  user = this._user.asReadonly();
  token = this._token.asReadonly();
  isLoggedIn = computed(() => !!this._token());

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/auth/login`,
      { email, password }
    );
  }

  register(name: string, username: string, email: string, password: string) {
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/auth/register`,
      { name, username, email, password }
    );
  }

  setSession(res: AuthResponse) {
    localStorage.setItem(this.TOKEN_KEY, res.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(res.user));
    this._token.set(res.token);
    this._user.set(res.user);
  }

  logout() {
    localStorage.clear();
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  private getStoredUser() {
    const user = localStorage.getItem(this.USER_KEY);
    return user ? JSON.parse(user) : null;
  }
}