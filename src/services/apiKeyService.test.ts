import { describe, expect, it } from 'vitest';
import { API_KEY_SCOPES } from '../components/instance-detail/apiKeyScopes';
import { getAPIKeyStatus } from './apiKeyService';

describe('getAPIKeyStatus', () => {
  const now = new Date('2026-06-15T12:00:00Z');

  it('expires at the exact date, and never without one', () => {
    expect(getAPIKeyStatus({ is_active: true, expires_at: null }, now)).toBe('active');
    expect(getAPIKeyStatus({ is_active: true, expires_at: '2026-06-15T12:00:01Z' }, now)).toBe('active');
    expect(getAPIKeyStatus({ is_active: true, expires_at: '2026-06-15T12:00:00Z' }, now)).toBe('expired');
  });

  it('shows a disabled key as disabled, even once expired', () => {
    expect(getAPIKeyStatus({ is_active: false, expires_at: '2020-01-01T00:00:00Z' }, now)).toBe('inactive');
  });
});

it('offers the scopes the API knows', () => {
  expect(API_KEY_SCOPES.map(scope => scope.id)).toEqual(['read', 'write', 'delete']);
});
