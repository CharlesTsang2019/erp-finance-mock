import contract from '../contract/finance-openapi.json';

interface Parameter {
  name: string;
  in: string;
  required?: boolean;
  schema?: { type?: string; minimum?: number; maximum?: number };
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
const ALLOWED_TAGS = ['voucher', 'settings', 'demo'];

/** 携带请求体的端点 → 请求体 Schema 名 */
const REQUEST_BODIES: Record<string, string> = {
  createVoucher: 'VoucherInput',
  updateVoucher: 'VoucherInput',
  updateBook: 'BookInput',
  createSubject: 'SubjectInput',
  updateSubject: 'SubjectInput',
  sealSubject: 'SealSubjectInput',
  createAuxItem: 'AuxItemInput',
  updateAuxItem: 'AuxItemInput',
  toggleAuxItem: 'EnabledInput',
  createPartnerMapping: 'PartnerMappingInput',
  updatePartnerMapping: 'PartnerMappingInput',
  togglePartnerMapping: 'EnabledInput',
  createPaymentAccount: 'PaymentAccountInput',
  updatePaymentAccount: 'PaymentAccountInput',
  togglePaymentAccount: 'EnabledInput',
  createCashFlowItem: 'CashFlowItemInput',
  updateCashFlowItem: 'CashFlowItemInput',
  createVoucherTemplate: 'VoucherTemplateInput',
  updateVoucherTemplate: 'VoucherTemplateInput',
  importDemoData: 'DemoImportInput',
};

/** 列表端点 → 分页数据 Schema 名 */
const PAGED_LISTS: Record<string, string> = {
  listVouchers: 'VoucherPage',
  listPeriods: 'PeriodPage',
  listSubjects: 'SubjectPage',
  listAuxItems: 'AuxItemPage',
  listPartnerMappings: 'PartnerMappingPage',
  listPaymentAccounts: 'PaymentAccountPage',
  listCashFlowItems: 'CashFlowItemPage',
  listVoucherTemplates: 'VoucherTemplatePage',
};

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

  it('operationId 存在、唯一且为小驼峰，端点总数 44', () => {
    const ids = operations.map(({ operation }) => operation.operationId);
    ids.forEach((id) => expect(id).toMatch(/^[a-z][a-zA-Z0-9]*$/));
    expect(new Set(ids).size).toBe(ids.length);
    expect(operations).toHaveLength(44);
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

  it('请求体登记表内的端点都有必填请求体，且引用登记的 Schema', () => {
    const byId = new Map(operations.map(({ operation }) => [operation.operationId, operation]));
    Object.entries(REQUEST_BODIES).forEach(([id, schemaName]) => {
      const body = byId.get(id)?.requestBody;
      expect(body?.required).toBe(true);
      const ref = body?.content?.['application/json']?.schema?.$ref;
      expect(ref?.startsWith(SCHEMA_REF_PREFIX)).toBe(true);
      expect(refName(ref ?? '')).toBe(schemaName);
      expect(schemaOf(ref)).toBeDefined();
    });
  });

  it('其余端点不携带请求体', () => {
    operations.forEach(({ operation }) => {
      if (operation.operationId !== undefined && operation.operationId in REQUEST_BODIES) {
        return;
      }
      expect(operation.requestBody).toBeUndefined();
    });
  });

  it('列表端点齐备且为分页信封', () => {
    const byId = new Map(operations.map(({ operation }) => [operation.operationId, operation]));
    Object.entries(PAGED_LISTS).forEach(([id, pageSchemaName]) => {
      const operation = byId.get(id);
      expect(operation).toBeDefined();
      const resultRef = operation?.responses['200']?.content?.['application/json']?.schema?.$ref;
      expect(refName(resultRef ?? '').endsWith('Result')).toBe(true);
      const pageRef = schemaOf(resultRef ?? '')?.properties?.data?.$ref;
      expect(refName(pageRef ?? '')).toBe(pageSchemaName);
      const page = schemaOf(pageRef);
      expect(page?.required ?? []).toEqual(
        expect.arrayContaining(['list', 'total', 'pages', 'page', 'size']),
      );
    });
  });

  it('列表端点都声明 page／size 查询参数，size 上限 200', () => {
    const byId = new Map(operations.map(({ operation }) => [operation.operationId, operation]));
    Object.keys(PAGED_LISTS).forEach((id) => {
      const params = byId.get(id)?.parameters ?? [];
      const page = params.find((p) => p.name === 'page' && p.in === 'query');
      const size = params.find((p) => p.name === 'size' && p.in === 'query');
      expect(page?.required).toBe(false);
      expect(page?.schema?.type).toBe('integer');
      expect(page?.schema?.minimum).toBe(1);
      expect(size?.required).toBe(false);
      expect(size?.schema?.type).toBe('integer');
      expect(size?.schema?.minimum).toBe(1);
      expect(size?.schema?.maximum).toBe(200);
    });
  });

  it('设置域与 demo 域端点齐备', () => {
    const ids = operations.map(({ operation }) => operation.operationId);
    [
      'getBook',
      'updateBook',
      'listPeriods',
      'enablePeriod',
      'listSubjects',
      'createSubject',
      'updateSubject',
      'deleteSubject',
      'sealSubject',
      'listAuxItems',
      'createAuxItem',
      'updateAuxItem',
      'toggleAuxItem',
      'deleteAuxItem',
      'listPartnerMappings',
      'createPartnerMapping',
      'updatePartnerMapping',
      'togglePartnerMapping',
      'deletePartnerMapping',
      'listPaymentAccounts',
      'createPaymentAccount',
      'updatePaymentAccount',
      'togglePaymentAccount',
      'deletePaymentAccount',
      'listCashFlowItems',
      'createCashFlowItem',
      'updateCashFlowItem',
      'deleteCashFlowItem',
      'listVoucherTemplates',
      'createVoucherTemplate',
      'updateVoucherTemplate',
      'deleteVoucherTemplate',
      'resetDemoData',
      'exportDemoData',
      'importDemoData',
    ].forEach((id) => expect(ids).toContain(id));
  });
});
