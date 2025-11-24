import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-integration',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatExpansionModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './integration.html',
  styleUrl: './integration.scss'
})
export class IntegrationComponent implements OnInit {
  private apiService = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isConnected = signal(false);
  username = signal('');
  connectedAt = signal<Date | null>(null);
  isLoading = signal(false);
  syncStatus = signal('');

  ngOnInit() {
    // Check for query params (success/failure)
    this.route.queryParams.subscribe(params => {
      if (params['status'] === 'success') {
        // Clear query params
        this.router.navigate([], { relativeTo: this.route, queryParams: {} });
      }
    });

    this.checkStatus();
  }

  checkStatus() {
    this.apiService.getAuthStatus().subscribe({
      next: (res) => {
        if (res.connected) {
          this.isConnected.set(true);
          this.username.set(res.username);
          this.connectedAt.set(new Date(res.connectedAt));
        } else {
          this.isConnected.set(false);
        }
      },
      error: (err) => console.error(err)
    });
  }

  connect() {
    window.location.href = 'http://localhost:3000/api/auth/github';
  }

  removeIntegration() {
    if (confirm('Are you sure you want to remove this integration?')) {
      this.apiService.logout().subscribe(() => {
        this.isConnected.set(false);
        this.username.set('');
        this.connectedAt.set(null);
      });
    }
  }

  resync() {
    this.isLoading.set(true);
    this.syncStatus.set('Syncing data...');
    this.apiService.syncData().subscribe({
      next: () => {
        this.isLoading.set(false);
        this.syncStatus.set('Sync completed successfully!');
        setTimeout(() => this.syncStatus.set(''), 3000);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.syncStatus.set('Sync failed: ' + err.message);
      }
    });
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }
}
