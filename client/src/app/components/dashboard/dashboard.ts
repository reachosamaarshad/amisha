import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridOptions, IDatasource, IGetRowsParams } from 'ag-grid-community';
import { ApiService } from '../../services/api';
import { Router } from '@angular/router';

// Register AG Grid Community features
import { ModuleRegistry } from 'ag-grid-community';
import { ClientSideRowModelModule, InfiniteRowModelModule } from 'ag-grid-community';
ModuleRegistry.registerModules([ClientSideRowModelModule, InfiniteRowModelModule]);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatFormFieldModule, MatSelectModule, MatInputModule, MatButtonModule, FormsModule, AgGridAngular],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent {
  private apiService = inject(ApiService);
  private router = inject(Router);

  collections = [
    { value: 'organizations', viewValue: 'Organizations' },
    { value: 'repos', viewValue: 'Repositories' },
    { value: 'commits', viewValue: 'Commits' },
    { value: 'pulls', viewValue: 'Pull Requests' },
    { value: 'issues', viewValue: 'Issues' },
    { value: 'changelogs', viewValue: 'Changelogs' },
    { value: 'users', viewValue: 'Users' }
  ];

  activeIntegration = signal('GitHub');
  selectedCollection = signal('repos');
  globalSearch = signal('');

  // AG Grid Options
  gridOptions: GridOptions = {
    pagination: true,
    paginationPageSize: 20,
    cacheBlockSize: 20,
    rowModelType: 'infinite',
    defaultColDef: {
      sortable: true,
      filter: true,
      resizable: true,
      flex: 1,
      minWidth: 150
    }
  };

  columnDefs = signal<ColDef[]>([]);
  private isColumnsSet = false;

  @ViewChild(AgGridAngular) agGrid!: AgGridAngular;

  constructor() {
    // Initial columns will be set when data arrives
  }

  onGridReady(params: any) {
    this.setDataSource();
  }

  onCollectionChange() {
    this.isColumnsSet = false; // Reset columns on collection change
    this.columnDefs.set([]); // Clear current columns
    if (this.agGrid && this.agGrid.api) {
      this.agGrid.api.setGridOption('datasource', undefined); // Clear datasource temporarily
      setTimeout(() => this.setDataSource(), 0); // Re-set datasource
    }
  }

  onSearch() {
    if (this.agGrid && this.agGrid.api) {
      this.agGrid.api.purgeInfiniteCache(); // Reload data
    }
  }

  setDataSource() {
    const dataSource: IDatasource = {
      getRows: (params: IGetRowsParams) => {
        const { startRow, endRow, sortModel, filterModel } = params;

        this.apiService.getData(this.selectedCollection(), {
          startRow,
          endRow,
          sortModel,
          filterModel,
          globalSearch: this.globalSearch()
        }).subscribe({
          next: (data) => {
            // Dynamic Column Generation
            if (!this.isColumnsSet && data.rows.length > 0) {
              this.generateColumns(data.rows[0]);
              this.isColumnsSet = true;
            } else if (!this.isColumnsSet && data.rows.length === 0) {
              // If no data, maybe set some default or leave empty
              this.columnDefs.set([{ headerName: 'No Data', field: 'noData' }]);
            }

            params.successCallback(data.rows, data.lastRow);
          },
          error: (err) => {
            console.error('Grid data error', err);
            params.failCallback();
          }
        });
      }
    };

    this.agGrid.api.setGridOption('datasource', dataSource);
  }

  generateColumns(row: any) {
    const cols: ColDef[] = [];

    // Helper to flatten object keys or just use top level
    // Requirement: "Each field in the collection should be a separate field and a separate column."
    // We will iterate top-level keys. For nested objects, we might want to flatten or just show as JSON.
    // For this task, simple top-level keys + specific nested handling if needed.
    // Let's try to be smart: if value is object, maybe flatten one level?
    // For simplicity and robustness, let's stick to top-level keys first, filtering out internal ones.

    Object.keys(row).forEach(key => {
      if (key === '_id' || key === '__v' || key === 'integrationId') return; // Skip internal fields

      const value = row[key];
      let col: ColDef = { field: key, headerName: this.formatHeader(key) };

      // Basic type inference for filter
      if (typeof value === 'number') {
        col.filter = 'agNumberColumnFilter';
      } else if (typeof value === 'string' && (key.includes('Date') || key.includes('At'))) {
        col.filter = 'agDateColumnFilter';
      } else {
        col.filter = 'agTextColumnFilter';
      }

      // Handle nested objects (like 'user', 'commit') by flattening specific common sub-fields or using valueGetter
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // For objects, we might want to display a string representation or specific subfield
        // Example: user -> user.login
        if (key === 'user' && value.login) {
          col.field = 'user.login';
          col.headerName = 'User';
        } else if (key === 'commit' && value.message) {
          col.field = 'commit.message';
          col.headerName = 'Message';
        } else if (key === 'owner' && value.login) {
          col.field = 'owner.login';
          col.headerName = 'Owner';
        } else {
          // Fallback: stringify
          col.valueGetter = (params) => JSON.stringify(params.data[key]);
        }
      }

      cols.push(col);
    });

    this.columnDefs.set(cols);
  }

  formatHeader(key: string): string {
    // camelCase to Title Case
    const result = key.replace(/([A-Z])/g, " $1");
    return result.charAt(0).toUpperCase() + result.slice(1);
  }

  goBack() {
    this.router.navigate(['/integration']);
  }
}
