import { describe, expect, it } from 'vitest';
import { roleCanCall } from './admin-permissions';

describe('roleCanCall', () => {
  it('lets every role read everything', () => {
    for (const role of ['admin', 'orders'] as const)
      for (const area of ['orders', 'admin'] as const) expect(roleCanCall(role, 'GET', area)).toBe(true);
  });

  it('lets an admin change anything', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'])
      for (const area of ['orders', 'admin'] as const) expect(roleCanCall('admin', method, area)).toBe(true);
  });

  it('lets the order manager change orders and nothing else', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(roleCanCall('orders', method, 'orders')).toBe(true);
      expect(roleCanCall('orders', method, 'admin')).toBe(false);
    }
  });
});
