import { describe, expect, it } from 'vitest';
import {
  collectUploadFileIds,
  isUploadFileValue,
  readUploadFileId,
} from './uploadValue';

const file = (id: number | string, name = `附件${id}.pdf`) => ({
  uid: `uid-${id}`,
  name,
  status: 'done',
  id,
  url: `/api/bpm-server/files/${id}/content`,
});

describe('readUploadFileId', () => {
  it('取顶层 id / 上传 response 里的 id', () => {
    expect(readUploadFileId({ id: 12 })).toBe('12');
    expect(readUploadFileId({ response: { data: { id: 13 } } })).toBe('13');
    expect(readUploadFileId({ response: { id: 14 } })).toBe('14');
  });

  it('没有 id 时返回 undefined', () => {
    expect(readUploadFileId({ name: 'a.pdf' })).toBeUndefined();
    expect(readUploadFileId(null)).toBeUndefined();
    expect(readUploadFileId('a.pdf')).toBeUndefined();
  });
});

describe('isUploadFileValue', () => {
  it('识别 Upload 字段值', () => {
    expect(isUploadFileValue(file(1))).toBe(true);
    expect(
      isUploadFileValue({
        uid: '1',
        name: 'a.pdf',
        response: { data: { id: 2 } },
      }),
    ).toBe(true);
  });

  it('不把普通对象 / 表格行当附件', () => {
    // 业务明细行：有 id 但没有 uid
    expect(isUploadFileValue({ id: 3, name: '张三', status: 'done' })).toBe(
      false,
    );
    // 普通字段对象
    expect(isUploadFileValue({ uid: 'x', id: 4 })).toBe(false);
    expect(isUploadFileValue('a.pdf')).toBe(false);
    expect(isUploadFileValue([file(5)])).toBe(false);
  });
});

describe('collectUploadFileIds', () => {
  it('收集顶层 / 嵌套对象 / 数组里的附件 id', () => {
    const values = {
      reason: '家中有事',
      attachments: [file(1), file(2)],
      detail: { extra: [file(3)] },
    };
    expect(collectUploadFileIds(values)).toEqual([1, 2, 3]);
  });

  it('去重且保持出现顺序', () => {
    const values = { a: [file(7), file(3)], b: file(7) };
    expect(collectUploadFileIds(values)).toEqual([7, 3]);
  });

  it('忽略没有 id 的文件（上传中 / 上传失败 / 老数据只存地址）', () => {
    const values = {
      attachments: [
        { uid: 'u1', name: '正在上传.pdf', status: 'uploading' },
        { uid: 'u2', name: '失败.pdf', status: 'error' },
        { uid: 'u3', name: '老数据.pdf', url: 'https://cdn/x.pdf' },
        file(9),
      ],
    };
    expect(collectUploadFileIds(values)).toEqual([9]);
  });

  it('不收集表格行这类普通对象的 id', () => {
    const values = {
      table: [{ id: 100, name: '行1', status: 'done' }],
      attachments: [file(11)],
    };
    expect(collectUploadFileIds(values)).toEqual([11]);
  });

  it('空值 / 基础类型安全返回空数组', () => {
    expect(collectUploadFileIds(undefined)).toEqual([]);
    expect(collectUploadFileIds(null)).toEqual([]);
    expect(collectUploadFileIds('abc')).toEqual([]);
    expect(collectUploadFileIds([1, 2, 3])).toEqual([]);
  });

  it('容忍自引用对象', () => {
    const a: Record<string, unknown> = { name: 'x' };
    a.self = a;
    expect(collectUploadFileIds(a)).toEqual([]);
  });
});
