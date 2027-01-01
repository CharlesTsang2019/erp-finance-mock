/** 过渡期（批次2 B02～B05）：页面与手写 service 仍从这里取域类型；B06 随手写层删除 */
export interface ApiRes<T> {
  code: number;
  message: string;
  data: T;
}

export * from '../mock-data/types';
