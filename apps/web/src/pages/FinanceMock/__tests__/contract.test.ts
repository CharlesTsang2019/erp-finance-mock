import contract from '../contract/finance-openapi.json';

interface Parameter {
  name: string;
  in: string;
  required?: boolean;
}

interface RequestBody {
  required?: boolean;
  content?: { 'application/json'?: { schema?: { $ref?: string } } };
}

interface Operation {
  tags?: string[];
  operationId?: string;
  parameters?: Parameter[];
  requestBody?: RequestBody;
  responses: {
    default?: unknown;
    '200'?: { content?: { 'application/json'?: { schema?: { $ref?: string } } } };
  };
}

interface Schema {
  type?: string;
  $ref?: string;
  required?: string[];
  properties?: Record<string, Schema>;
}

interface Contract {
  openapi: string;
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema> };
}

const doc = contract as unknown as Contract;

const SCHEMA_REF_PREFIX = '#/components/schemas/';

/** 本批已登记的业务域；随批次追加 */
const ALLOWED_TAGS = ['voucher'];

const operations = Object.entries(doc.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, operation]) => ({ path, method, operation })),
);

const refName = (ref: string) => ref.replace(SCHEMA_REF_PREFIX, '');

const schemaOf = (ref = ''): Schema | undefined => doc.components.schemas[refName(ref)];

/** 递归收集文档内全部 $ref */
const collectRefs = (node: unknown, found: string[] = []): string[] => {
  if (Array.isArray(node)) {
    node.forEach((item) => collectRefs(item, found));
  } else if (typeof node === 'object' && node !== null) {
    const record = node as { $ref?: unknown; [key: string]: unknown };
    if (typeof record.$ref === 'string') {
      found.push(record.$ref);
    }
    Object.values(record).forEach((value) => collectRefs(value, found));
  }
  return found;
};

describe('接口契约 sanity（contract/finance-openapi.json）', () => {
  it('OpenAPI 3.x 文档，含 Schema 与端点', () => {
    expect(doc.openapi.startsWith('3.')).toBe(true);
    expect(Object.keys(doc.components.schemas).length).toBeGreaterThan(0);
    expect(operations.length).toBeGreaterThan(0);
  });

  it('全部路径以 /api/finance/ 开头', () => {
    operations.forEach(({ path }) => expect(path.startsWith('/api/finance/')).toBe(true));
  });

  it('operationId 存在、唯一且为小驼峰', () => {
    const ids = operations.map(({ operation }) => operation.operationId);
    ids.forEach((id) => expect(id).toMatch(/^[a-z][a-zA-Z0-9]*$/));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('每个端点归属且仅归属一个已登记的 tag', () => {
    operations.forEach(({ operation }) => {
      expect(operation.tags).toHaveLength(1);
      expect(ALLOWED_TAGS).toContain(operation.tags?.[0]);
    });
  });

  it('每个端点都有 200 响应，响应 Schema 是带必备信封字段的 *Result', () => {
    operations.forEach(({ operation }) => {
      const ref = operation.responses['200']?.content?.['application/json']?.schema?.$ref;
      expect(ref?.startsWith(SCHEMA_REF_PREFIX)).toBe(true);
      expect(refName(ref ?? '').endsWith('Result')).toBe(true);
      const schema = schemaOf(ref);
      expect(schema?.type).toBe('object');
      expect(schema?.required ?? []).toEqual(expect.arrayContaining(['code', 'message', 'data']));
      expect(schema?.properties?.code?.type).toBe('integer');
      expect(schema?.properties?.message?.type).toBe('string');
      expect(schema?.properties?.data).toBeDefined();
    });
  });

  it('不声明 default 响应（生成器会优先取 default 作为返回类型）', () => {
    operations.forEach(({ operation }) => expect(operation.responses.default).toBeUndefined());
  });

  it('全部 $ref 都指向 components.schemas 内已有定义（生成器不解析外部引用）', () => {
    collectRefs(doc).forEach((ref) => {
      expect(ref.startsWith(SCHEMA_REF_PREFIX)).toBe(true);
      expect(schemaOf(ref)).toBeDefined();
    });
  });

  it('路径参数必填，且与路径占位一一对应', () => {
    operations.forEach(({ path, operation }) => {
      const placeholders = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      const pathParams = (operation.parameters ?? []).filter((p) => p.in === 'path');
      expect(pathParams.map((p) => p.name).sort()).toEqual([...placeholders].sort());
      pathParams.forEach((p) => expect(p.required).toBe(true));
    });
  });

  it('创建／更新类端点（createVoucher／updateVoucher）有必填请求体，且引用已有 Schema', () => {
    const byId = new Map(operations.map(({ operation }) => [operation.operationId, operation]));
    ['createVoucher', 'updateVoucher'].forEach((id) => {
      const body = byId.get(id)?.requestBody;
      expect(body?.required).toBe(true);
      const ref = body?.content?.['application/json']?.schema?.$ref;
      expect(ref?.startsWith(SCHEMA_REF_PREFIX)).toBe(true);
      expect(refName(ref ?? '')).toBe('VoucherInput');
      expect(schemaOf(ref)).toBeDefined();
    });
  });

  it('其余端点不携带请求体（凭证域仅创建／更新收 body）', () => {
    operations.forEach(({ operation }) => {
      if (['createVoucher', 'updateVoucher'].includes(operation.operationId ?? '')) {
        return;
      }
      expect(operation.requestBody).toBeUndefined();
    });
  });

  it('凭证域端点齐备：列表为分页信封，创建类有请求体', () => {
    const ids = operations.map(({ operation }) => operation.operationId);
    [
      'listVouchers',
      'getVoucher',
      'createVoucher',
      'updateVoucher',
      'deleteVoucher',
      'auditVoucher',
      'unauditVoucher',
      'postVoucher',
      'reverseVoucher',
    ].forEach((id) => expect(ids).toContain(id));
    const page = schemaOf(
      schemaOf('#/components/schemas/VoucherPageResult')?.properties?.data?.$ref,
    );
    expect(page?.required ?? []).toEqual(
      expect.arrayContaining(['list', 'total', 'pages', 'page', 'size']),
    );
  });
});
