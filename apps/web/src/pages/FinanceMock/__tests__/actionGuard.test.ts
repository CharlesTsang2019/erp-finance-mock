import { ActionGuard } from '../shared/actionGuard';

describe('ActionGuard 动作在途守卫', () => {
  it('同 key 并发 tryStart 只有一次 true', () => {
    const guard = new ActionGuard();
    expect(guard.tryStart('save')).toBe(true);
    expect(guard.tryStart('save')).toBe(false);
    expect(guard.tryStart('save')).toBe(false);
  });

  it('finish 后同 key 可再次占用', () => {
    const guard = new ActionGuard();
    guard.tryStart('audit:1');
    guard.finish('audit:1');
    expect(guard.tryStart('audit:1')).toBe(true);
  });

  it('不同 key 互不影响', () => {
    const guard = new ActionGuard();
    expect(guard.tryStart('audit:1')).toBe(true);
    expect(guard.tryStart('audit:2')).toBe(true);
    expect(guard.tryStart('post:1')).toBe(true);
    guard.finish('audit:1');
    expect(guard.isPending('audit:1')).toBe(false);
    expect(guard.isPending('audit:2')).toBe(true);
    expect(guard.isPending('post:1')).toBe(true);
  });

  it('isPending 随状态变化', () => {
    const guard = new ActionGuard();
    expect(guard.isPending('delete:1')).toBe(false);
    guard.tryStart('delete:1');
    expect(guard.isPending('delete:1')).toBe(true);
    guard.finish('delete:1');
    expect(guard.isPending('delete:1')).toBe(false);
    // 未占用过的 key 释放不抛错、仍为不在途
    guard.finish('delete:1');
    expect(guard.isPending('delete:1')).toBe(false);
  });
});
