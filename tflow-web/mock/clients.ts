import type { Request, Response } from 'express';
import {
  clientStore as store,
  type ClientRow,
  newClientId as newId,
} from './client-data';
import { waitTime } from './utils';

export default {
  /** GET /api/sys-server/clients — 分页 + 过滤 */
  'GET /api/sys-server/clients': async (req: Request, res: Response) => {
    await waitTime(200);
    const {
      page = '1',
      size = '10',
      clientId,
      status,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (clientId) rows = rows.filter((r) => r.clientId.includes(clientId));
    if (status !== undefined && status !== '') {
      rows = rows.filter((r) => String(r.status) === String(status));
    }

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/sys-server/clients/all — 全量客户端（用于下拉选择，不分页） */
  'GET /api/sys-server/clients/all': async (_req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: store });
  },

  /** GET /api/client/:id */
  'GET /api/client/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((r) => r.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'CLIENT-404',
        errorMessage: '客户端不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/client — 新建 */
  'POST /api/client': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as Partial<ClientRow>;
    if (!body.clientId || !body.authorizedGrantTypes) {
      res.send({
        success: false,
        errorCode: 'CLIENT-400',
        errorMessage: '客户端ID和授权类型不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((r) => r.clientId === body.clientId)) {
      res.send({
        success: false,
        errorCode: 'CLIENT-409',
        errorMessage: '客户端ID已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: ClientRow = {
      id: newId(),
      clientId: body.clientId,
      clientSecret: body.clientSecret ?? '',
      scope: body.scope ?? '',
      authorizedGrantTypes: body.authorizedGrantTypes,
      redirectUri: body.redirectUri ?? '',
      accessTokenValidity: body.accessTokenValidity ?? 7200,
      refreshTokenValidity: body.refreshTokenValidity ?? 86400,
      status: body.status ?? 1,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    store.unshift(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/client/:id — 更新 */
  'PUT /api/client/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'CLIENT-404',
        errorMessage: '客户端不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<ClientRow>;
    store[idx] = {
      ...store[idx],
      ...body,
      id: store[idx].id,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: new Date().toISOString(),
    };
    res.send({ success: true, data: store[idx] });
  },

  /** DELETE /api/client/:id */
  'DELETE /api/client/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'CLIENT-404',
        errorMessage: '客户端不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};