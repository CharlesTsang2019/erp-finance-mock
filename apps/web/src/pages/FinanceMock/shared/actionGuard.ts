/**
 * 动作在途守卫（防重复提交）：同一 key 的动作在途时，后续触发直接短路。
 * 页面用法：const guard = useRef(new ActionGuard());
 *   if (!guard.current.tryStart(key)) return;
 *   try { await … } finally { guard.current.finish(key); }
 */
export class ActionGuard {
  private readonly pending = new Set<string>();

  /** 尝试占用：成功返回 true；同 key 在途返回 false */
  tryStart(key: string): boolean {
    if (this.pending.has(key)) {
      return false;
    }
    this.pending.add(key);
    return true;
  }

  /** 释放（成功失败都要调用） */
  finish(key: string): void {
    this.pending.delete(key);
  }

  /** 是否在途 */
  isPending(key: string): boolean {
    return this.pending.has(key);
  }
}
