import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { environment } from '../../../environments/environment';
import { ExperimentProgress, UserExperiments } from '../domain/model/experiment';
import { UsageEvent, UsageEventBatchResult } from '../domain/model/usage-event';

@Injectable({ providedIn: 'root' })
export class ExperimentationApi extends BaseApi {
  private readonly baseUrl = environment.platformProviderApiBaseUrl;

  constructor(private http: HttpClient) {
    super();
  }

  getMyExperiments(): Observable<UserExperiments> {
    return this.http.get<UserExperiments>(`${this.baseUrl}/experiments/me`);
  }

  sendEvents(events: UsageEvent[]): Observable<UsageEventBatchResult> {
    return this.http.post<UsageEventBatchResult>(`${this.baseUrl}/analytics/events`, { events });
  }

  getProgress(): Observable<ExperimentProgress[]> {
    return this.http.get<ExperimentProgress[]>(`${this.baseUrl}/experiments/progress`);
  }
}
