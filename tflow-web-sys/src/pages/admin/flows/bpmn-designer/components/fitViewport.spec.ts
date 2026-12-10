import { describe, expect, it, vi } from 'vitest';
import { fitViewport } from './fitViewport';

type Box = { x: number; y: number; width: number; height: number };

/**
 * 极简的 canvas 假实现：只还原 fitViewport 用到的三个方法，
 * 并且按 diagram-js 的语义算 scale（scale = min(outer / box)）。
 */
function createCanvas(inner: Box, size: { width: number; height: number }) {
  let state = {
    x: 0,
    y: 0,
    width: size.width,
    height: size.height,
    scale: 1,
    inner,
    outer: size,
  };

  const canvas = {
    resized: vi.fn(),
    getSize: () => size,
    viewbox: (box?: Box) => {
      if (!box) return state;
      const scale = Math.min(size.width / box.width, size.height / box.height);
      state = { ...box, scale, inner, outer: size };
      return state;
    },
  };

  return { canvas, read: () => state };
}

describe('fitViewport', () => {
  it('小流程图会被放大并居中（bpmn-js 自带的 fit-viewport 不会放大）', () => {
    const size = { width: 740, height: 455 };
    const inner = { x: 200, y: 100, width: 500, height: 100 };
    const { canvas, read } = createCanvas(inner, size);

    fitViewport(canvas as never);

    const box = read();
    // 留白 32：可用宽 676 / 500，可用高 391 / 100，取小者
    expect(box.scale).toBeCloseTo(676 / 500, 3);
    expect(box.scale).toBeGreaterThan(1);
    // 中心对齐
    expect(box.x + box.width / 2).toBeCloseTo(inner.x + inner.width / 2, 3);
    expect(box.y + box.height / 2).toBeCloseTo(inner.y + inner.height / 2, 3);
  });

  it('大流程图会缩小，保证整张图都进得来', () => {
    const size = { width: 740, height: 455 };
    const inner = { x: 0, y: 0, width: 4000, height: 2000 };
    const { canvas, read } = createCanvas(inner, size);

    fitViewport(canvas as never);

    expect(read().scale).toBeLessThan(1);
  });

  it('极端小的流程图放大倍数有上限（默认 2 倍）', () => {
    const size = { width: 740, height: 455 };
    const inner = { x: 0, y: 0, width: 20, height: 20 };
    const { canvas, read } = createCanvas(inner, size);

    fitViewport(canvas as never);

    expect(read().scale).toBeCloseTo(2, 5);
  });

  it('画布尺寸变化后会先让 bpmn-js 重新测量', () => {
    const size = { width: 740, height: 455 };
    const inner = { x: 0, y: 0, width: 500, height: 200 };
    const { canvas } = createCanvas(inner, size);

    fitViewport(canvas as never);

    expect(canvas.resized).toHaveBeenCalledTimes(1);
  });

  it('空画布（还没有任何节点）不做任何缩放，避免除零算出 NaN', () => {
    const size = { width: 740, height: 455 };
    const inner = { x: 0, y: 0, width: 0, height: 0 };
    const { canvas, read } = createCanvas(inner, size);

    fitViewport(canvas as never);

    expect(read().scale).toBe(1);
    expect(read().width).toBe(size.width);
  });
});
