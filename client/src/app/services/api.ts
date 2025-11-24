import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  constructor() { }

  getAuthStatus(): Observable<any> {
    return this.http.get(`${this.apiUrl}/auth/status`);
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/logout`, {});
  }

  syncData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/github/sync`);
  }

  getData(collection: string, params: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/github/data/${collection}`, params);
  }
}
