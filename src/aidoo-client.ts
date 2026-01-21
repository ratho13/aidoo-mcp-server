/**
 * Aidoo API Client
 * Handles all communication with the Aidoo REST API
 */

export interface AidooConfig {
  apiKey: string;
  baseUrl: string;
  gymId?: string;
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface MemberFilter {
  id?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  contract_type?: string;
  status?: string;
}

export interface ContractFilter {
  id?: string;
  member_id?: string;
  status?: string;
  min_end_date?: string;
  max_end_date?: string;
}

export interface ClassFilter {
  id?: string;
  min_begin?: string;
  max_begin?: string;
  emin_begin?: string;
  emax_begin?: string;
  trainer_id?: string;
  room_id?: string;
}

export interface BookingFilter {
  id?: string;
  member_id?: string;
  class_id?: string;
  min_date?: string;
  max_date?: string;
}

export interface WebhookConfig {
  entity_name: string;
  observer_name: string;
  api_url: string;
  api_key?: string;
  api_gym_id?: string;
  header_field?: string;
  interval_seconds?: number;
  filters?: Record<string, unknown>;
  extensions?: string[];
}

export interface WebhookNotification {
  change_type: 'create' | 'update' | 'delete';
  changed_key: string;
  entity_name: string;
  entity_data: Record<string, unknown>;
}

export class AidooClient {
  private config: AidooConfig;

  constructor(config: AidooConfig) {
    this.config = {
      ...config,
      baseUrl: config.baseUrl || 'https://api.aidoo-online.de:10015',
    };
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'DELETE',
    endpoint: string,
    params?: Record<string, unknown>,
    body?: Record<string, unknown>
  ): Promise<T> {
    const url = new URL(`${this.config.baseUrl}${endpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.config.apiKey}`,
      'Content-Type': 'application/json',
    };

    const options: RequestInit = {
      method,
      headers,
    };

    if (body && (method === 'POST')) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url.toString(), options);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Aidoo API Error (${response.status}): ${errorText}`);
    }

    return response.json() as Promise<T>;
  }

  // ==================== MEMBERS ====================

  async getMembers(
    filter?: MemberFilter,
    pagination?: PaginationParams,
    extensions?: string[]
  ): Promise<unknown[]> {
    const params: Record<string, unknown> = {
      ...filter,
      ...pagination,
    };

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown[]>('GET', '/v2/members', params);
  }

  async getMember(
    memberId: string,
    extensions?: string[]
  ): Promise<unknown> {
    const params: Record<string, unknown> = {};

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown>('GET', `/v2/member/${memberId}`, params);
  }

  async createMember(memberData: Record<string, unknown>): Promise<unknown> {
    return this.request<unknown>('POST', '/v2/members', undefined, memberData);
  }

  async updateMember(
    memberId: string,
    memberData: Record<string, unknown>
  ): Promise<unknown> {
    return this.request<unknown>('POST', '/v2/members', undefined, {
      id: memberId,
      ...memberData,
    });
  }

  // ==================== CONTRACTS ====================

  async getContracts(
    filter?: ContractFilter,
    pagination?: PaginationParams,
    extensions?: string[]
  ): Promise<unknown[]> {
    const params: Record<string, unknown> = {
      ...filter,
      ...pagination,
    };

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown[]>('GET', '/v2/contracts', params);
  }

  async getContract(
    contractId: string,
    extensions?: string[]
  ): Promise<unknown> {
    const params: Record<string, unknown> = {};

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown>('GET', `/v2/contract/${contractId}`, params);
  }

  async getExpiringContracts(
    minEndDate: string,
    maxEndDate: string,
    pagination?: PaginationParams
  ): Promise<unknown[]> {
    return this.getContracts(
      {
        min_end_date: minEndDate,
        max_end_date: maxEndDate,
      },
      pagination,
      ['member']
    );
  }

  // ==================== CLASSES ====================

  async getClasses(
    filter?: ClassFilter,
    pagination?: PaginationParams,
    extensions?: string[]
  ): Promise<unknown[]> {
    const params: Record<string, unknown> = {
      ...filter,
      ...pagination,
    };

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown[]>('GET', '/v2/classes', params);
  }

  async getClass(
    classId: string,
    extensions?: string[]
  ): Promise<unknown> {
    const params: Record<string, unknown> = {};

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown>('GET', `/v2/class/${classId}`, params);
  }

  async getClassesByDateRange(
    minDate: string,
    maxDate: string,
    pagination?: PaginationParams
  ): Promise<unknown[]> {
    return this.getClasses(
      {
        min_begin: minDate,
        emax_begin: maxDate,
      },
      pagination,
      ['trainer', 'room']
    );
  }

  // ==================== BOOKINGS ====================

  async getBookings(
    filter?: BookingFilter,
    pagination?: PaginationParams,
    extensions?: string[]
  ): Promise<unknown[]> {
    const params: Record<string, unknown> = {
      ...filter,
      ...pagination,
    };

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown[]>('GET', '/v2/bookings', params);
  }

  async getBooking(
    bookingId: string,
    extensions?: string[]
  ): Promise<unknown> {
    const params: Record<string, unknown> = {};

    if (extensions?.length) {
      params.extend = extensions.join(',');
    }

    return this.request<unknown>('GET', `/v2/booking/${bookingId}`, params);
  }

  async getMemberBookings(
    memberId: string,
    pagination?: PaginationParams
  ): Promise<unknown[]> {
    return this.getBookings(
      { member_id: memberId },
      pagination,
      ['class']
    );
  }

  async createBooking(bookingData: Record<string, unknown>): Promise<unknown> {
    return this.request<unknown>('POST', '/v2/bookings', undefined, bookingData);
  }

  async deleteBooking(bookingId: string): Promise<unknown> {
    return this.request<unknown>('DELETE', `/v2/booking/${bookingId}`);
  }

  // ==================== GYMS ====================

  async getGyms(pagination?: PaginationParams): Promise<unknown[]> {
    return this.request<unknown[]>('GET', '/v2/gyms', { ...pagination });
  }

  async getGym(gymId: string): Promise<unknown> {
    return this.request<unknown>('GET', `/v2/gym/${gymId}`);
  }

  // ==================== TRAINERS ====================

  async getTrainers(
    filter?: { class_attendee_id?: string },
    pagination?: PaginationParams
  ): Promise<unknown[]> {
    return this.request<unknown[]>('GET', '/v2/trainers', {
      ...filter,
      ...pagination,
    });
  }

  async getTrainer(trainerId: string): Promise<unknown> {
    return this.request<unknown>('GET', `/v2/trainer/${trainerId}`);
  }

  // ==================== WEBHOOKS ====================

  async createWebhook(config: WebhookConfig): Promise<unknown> {
    return this.request<unknown>('POST', '/v2/webhooks', undefined, {
      entity_name: config.entity_name,
      observer_name: config.observer_name,
      interval_seconds: config.interval_seconds || 10,
      webhook: {
        api_url: config.api_url,
        api_key: config.api_key,
        api_gym_id: config.api_gym_id || this.config.gymId,
        header_field: config.header_field,
      },
      filters: config.filters,
      extensions: config.extensions,
    });
  }

  async getWebhooks(): Promise<unknown[]> {
    return this.request<unknown[]>('GET', '/v2/webhooks');
  }

  async deleteWebhook(webhookId: string): Promise<unknown> {
    return this.request<unknown>('DELETE', `/v2/webhook/${webhookId}`);
  }

  // ==================== CHECK-INS ====================

  async getCheckIns(
    filter?: { member_id?: string; min_date?: string; max_date?: string },
    pagination?: PaginationParams
  ): Promise<unknown[]> {
    return this.request<unknown[]>('GET', '/v2/checkins', {
      ...filter,
      ...pagination,
    });
  }

  async createCheckIn(memberId: string): Promise<unknown> {
    return this.request<unknown>('POST', '/v2/checkins', undefined, {
      member_id: memberId,
    });
  }

  // ==================== STATISTICS ====================

  async getMemberStatistics(memberId: string): Promise<unknown> {
    return this.request<unknown>('GET', `/v2/member/${memberId}/statistics`);
  }

  async getGymStatistics(gymId?: string): Promise<unknown> {
    const id = gymId || this.config.gymId;
    if (!id) {
      throw new Error('Gym ID required for statistics');
    }
    return this.request<unknown>('GET', `/v2/gym/${id}/statistics`);
  }
}
