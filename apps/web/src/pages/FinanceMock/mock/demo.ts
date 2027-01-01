import { exportDemo, importDemo, resetDemo } from '../mock-data/demo';
import { reply, type MockRouteTable } from '../mock-data/shared/http';

/** 演示数据管理端点：重置／导出／导入（内存快照语义，跨 dev 重启不保值） */
const routes: MockRouteTable = {
  'POST /api/finance/demo/reset': (req, res) => reply(res, () => resetDemo()),
  'GET /api/finance/demo/export': (req, res) => reply(res, () => exportDemo()),
  'POST /api/finance/demo/import': (req, res) =>
    reply(res, () => importDemo((req.body as { content?: string }).content ?? '')),
};

export default routes;
