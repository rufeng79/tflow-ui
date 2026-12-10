import { describe, expect, it } from 'vitest';
import { MAX_TEXT_PREVIEW_BYTES, resolvePreviewKind } from './previewKind';

describe('resolvePreviewKind', () => {
  it('图片按扩展名识别', () => {
    expect(resolvePreviewKind({ name: '截图.PNG' })).toBe('image');
    expect(resolvePreviewKind({ name: 'avatar.webp' })).toBe('image');
    expect(resolvePreviewKind({ name: 'icon.svg' })).toBe('image');
  });

  it('没有扩展名时用 contentType 兜底', () => {
    expect(
      resolvePreviewKind({ name: 'blob', contentType: 'image/jpeg' }),
    ).toBe('image');
    expect(
      resolvePreviewKind({ name: 'blob', contentType: 'application/pdf' }),
    ).toBe('pdf');
  });

  it('PDF 走内联预览', () => {
    expect(resolvePreviewKind({ name: '创建一个新的项目.pdf' })).toBe('pdf');
  });

  it('音视频分别识别', () => {
    expect(resolvePreviewKind({ name: 'demo.mp4' })).toBe('video');
    expect(resolvePreviewKind({ name: 'record.mp3' })).toBe('audio');
  });

  it('文本类可以预览，但超过 2MB 改为下载', () => {
    expect(resolvePreviewKind({ name: 'readme.md', size: 1024 })).toBe('text');
    expect(resolvePreviewKind({ name: 'data.csv', size: '2048' })).toBe('text');
    expect(
      resolvePreviewKind({
        name: 'huge.log',
        size: MAX_TEXT_PREVIEW_BYTES + 1,
      }),
    ).toBe('none');
  });

  it('Office / 压缩包等浏览器渲染不了的返回 none', () => {
    expect(resolvePreviewKind({ name: 'depts-20261110.xlsx' })).toBe('none');
    expect(resolvePreviewKind({ name: '报告.docx' })).toBe('none');
    expect(resolvePreviewKind({ name: 'download.zip' })).toBe('none');
  });

  it('ext 字段优先于文件名（后端单独下发扩展名时）', () => {
    expect(resolvePreviewKind({ name: 'noext', ext: '.pdf' })).toBe('pdf');
  });
});
