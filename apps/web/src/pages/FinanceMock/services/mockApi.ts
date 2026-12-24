import type { ApiRes } from './types';

/** mock 网络延迟（毫秒） */
const MOCK_DELAY_MS = 120;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 成功信封：{ code: 200, message: 'ok', data } */
export async function withDelay<T>(data: T, ms = MOCK_DELAY_MS): Promise<ApiRes<T>> {
  await sleep(ms);
  return { code: 200, message: 'ok', data };
}

/** 失败信封：{ code: 500, message, data: undefined }——非法流转/校验不过走这里 */
export async function withDelayError(message: string, ms = MOCK_DELAY_MS): Promise<ApiRes<never>> {
  await sleep(ms);
  return { code: 500, message, data: undefined as never };
}

/** 业务成功判定（D2-01 统一成功集 {200, 201, 0}）：页面成功分支一律用它，禁散写 code === 200 */
export function isBizSuccess<T>(res: ApiRes<T>): boolean {
  return res.code === 200 || res.code === 201 || res.code === 0;
}

/** 演示时间戳：本地时区语义，格式 YYYY-MM-DD HH:mm:ss */
export function nowString(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(
    d.getMinutes(),
  )}:${p(d.getSeconds())}`;
}
