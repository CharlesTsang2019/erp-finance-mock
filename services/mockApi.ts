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
