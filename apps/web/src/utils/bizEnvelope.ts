/** 业务成功信封的 code 集合：200 普通成功、201 创建成功、0 兼容历史后端 */
export const BIZ_SUCCESS_CODES: readonly number[] = [200, 201, 0];

/** 业务信封：{ code, message, data }；失败时 data 缺省 */
export interface BizEnvelope<T = unknown> {
  code?: number;
  message?: string;
  data?: T;
}

/** 业务失败：信封 code ∉ {200, 201, 0} */
export class BizError extends Error {
  readonly code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = 'BizError';
    this.code = code;
  }
}

type Notify = (text: string) => void;

interface RequestOptionsLike {
  skipErrorHandler?: boolean;
}

interface ErrorWithResponse {
  response?: { status?: unknown };
}

/** 信封形状断言：非 null、非数组的对象，且同时具备 code／message／data 三字段，message 为字符串 */
function isCompleteEnvelope(res: unknown): res is BizEnvelope {
  if (typeof res !== 'object' || res === null || Array.isArray(res)) {
    return false;
  }
  return 'code' in res && 'message' in res && 'data' in res && typeof res.message === 'string';
}

/** 防御谓词：完整业务信封且 code ∈ {200, 201, 0} 才算成功；不完整信封、其余一律失败 */
export function isBizSuccess(res: unknown): boolean {
  return (
    isCompleteEnvelope(res) && typeof res.code === 'number' && BIZ_SUCCESS_CODES.includes(res.code)
  );
}

/** 明确的二进制响应（文件流）不参与业务判定 */
function isBinaryData(data: unknown): boolean {
  return data instanceof Blob || data instanceof ArrayBuffer;
}

/**
 * 信封断言：除明确二进制文件流外，响应必须是完整成功信封（三字段齐全且
 * code ∈ {200, 201, 0}），否则一律抛 BizError 交给请求错误处理器统一提示。
 * 完整失败信封用后端 message；不完整信封（缺 message／data 等）按协议违规
 * 用默认提示——接口契约规定全部 JSON 响应为业务信封。
 */
export function ensureBizSuccess(data: unknown): void {
  if (isBinaryData(data) || isBizSuccess(data)) {
    return;
  }
  const envelope = isCompleteEnvelope(data) ? data : ({} as BizEnvelope);
  const text =
    typeof envelope.message === 'string' && envelope.message
      ? envelope.message
      : '操作失败，请稍后重试';
  throw new BizError(typeof envelope.code === 'number' ? envelope.code : NaN, text);
}

/**
 * 请求错误处理器（umi request 的 errorConfig.errorHandler）——全仓失败提示的唯一出口，每次失败只提示一次。
 * 业务失败用后端给的 message；无响应视为网络异常；其余带上 HTTP 状态码。
 */
export function createRequestErrorHandler(notify: Notify) {
  return (error: unknown, opts?: RequestOptionsLike): void => {
    if (opts?.skipErrorHandler) {
      return;
    }
    if (error instanceof BizError) {
      notify(error.message);
      return;
    }
    const { response } = (error ?? {}) as ErrorWithResponse;
    if (!response) {
      notify('网络异常，无法连接服务器，请稍后重试');
      return;
    }
    notify(
      `请求失败（HTTP ${
        typeof response.status === 'number' ? response.status : '未知'
      }），请稍后重试`,
    );
  };
}
