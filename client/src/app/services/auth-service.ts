import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiResponse } from '../models/api-response';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = 'http://localhost:5000/api/account/';
  private token = 'token';
  isLoading = signal(false);
  private httpClient = inject(HttpClient);

  register(data: FormData): Observable<ApiResponse<string>> {
    return this.httpClient.post<ApiResponse<string>>(`${this.baseUrl}register`, data)
      .pipe(tap(response => {
        localStorage.setItem(this.token, response.data);
      }));
  }

  login(data: any): Observable<ApiResponse<string>> {
    return this.httpClient.post<ApiResponse<string>>(`${this.baseUrl}login`, data)
      .pipe(tap(response => {
        localStorage.setItem(this.token, response.data);
      }));
  }

  me(): Observable<ApiResponse<User>> {
    return this.httpClient.get<ApiResponse<User>>(`${this.baseUrl}me`, {
      headers: {
        Authorization: `Bearer ${this.getAccessToken}`
      }
    }).pipe(tap(response => {
      if (response.isSuccess) {
        localStorage.setItem('user', JSON.stringify(response.data));
      }
    }));
  }

  get getAccessToken(): string {
    return localStorage.getItem(this.token) || '';
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.token);
  }

  logout() {
    localStorage.removeItem(this.token);
    localStorage.removeItem('user');
  }

  get getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
}
