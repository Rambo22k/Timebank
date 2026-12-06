import { SupabaseService } from './supabase.service';

describe('SupabaseService', () => {
  const originalConfig = window.__TIMEBANK_CONFIG__;

  afterEach(() => {
    window.__TIMEBANK_CONFIG__ = originalConfig;
  });

  it('uses a secure runtime Supabase URL and public key', () => {
    window.__TIMEBANK_CONFIG__ = {
      supabaseUrl: 'https://school-project.example',
      supabasePublishableKey: 'public-test-key-long-enough'
    };

    const service = new SupabaseService();

    expect(service.isConfigured).toBe(true);
    expect(service.client).not.toBeNull();
  });

  it('allows HTTP only for local Supabase development', () => {
    window.__TIMEBANK_CONFIG__ = {
      supabaseUrl: 'http://host.docker.internal:54321',
      supabasePublishableKey: 'public-test-key-long-enough'
    };

    expect(new SupabaseService().isConfigured).toBe(true);
  });

  it('rejects an insecure non-local Supabase URL', () => {
    window.__TIMEBANK_CONFIG__ = {
      supabaseUrl: 'http://supabase.example',
      supabasePublishableKey: 'public-test-key-long-enough'
    };

    const service = new SupabaseService();

    expect(service.isConfigured).toBe(false);
    expect(service.client).toBeNull();
  });
});
