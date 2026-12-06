import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly isConfigured: boolean;
  readonly client: SupabaseClient | null;

  constructor() {
    const url = (window.__TIMEBANK_CONFIG__?.supabaseUrl || environment.supabaseUrl).trim();
    const key = (window.__TIMEBANK_CONFIG__?.supabasePublishableKey || environment.supabasePublishableKey).trim();
    this.isConfigured = isValidSupabaseUrl(url) && key.length > 20;
    this.client = this.isConfigured
      ? createClient(url, key, {
          auth: {
            autoRefreshToken: true,
            detectSessionInUrl: true,
            flowType: 'pkce',
            persistSession: true
          }
        })
      : null;
  }

  requireClient(): SupabaseClient {
    if (!this.client) {
      throw new Error('El servicio de acceso no está disponible. Inténtalo de nuevo más tarde.');
    }
    return this.client;
  }
}

function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const isLocal = parsed.protocol === 'http:' && ['localhost', '127.0.0.1', 'host.docker.internal'].includes(parsed.hostname);
    return (parsed.protocol === 'https:' || isLocal) && parsed.username === '' && parsed.password === '';
  } catch {
    return false;
  }
}

declare global {
  interface Window {
    __TIMEBANK_CONFIG__?: {
      supabaseUrl?: string;
      supabasePublishableKey?: string;
    };
  }
}
