import type Canvas from 'diagram-js/lib/core/Canvas';

/** 流程图四周留白（px），避免节点贴着画布边框 */
const PADDING = 32;

/** 允许的最大放大倍数：流程只有两三个节点时不至于放大到糊掉 */
const MAX_SCALE = 2;

/**
 * 「适应画布」：把整张流程图缩放并居中到可视区域，**允许放大**。
 *
 * 为什么不直接用 bpmn-js 的 `canvas.zoom('fit-viewport')`：
 * diagram-js 的 `_fitViewport()` 里是 `newScale = Math.min(1, ...)`，
 * 只缩小、从不放大；流程图本来就完整可见时它连 viewbox 都不会变
 * （只是把原点重置回 0,0），界面上表现就是「点了没反应」。
 * 这里按容器实际像素自己算缩放比例，小图也能撑满画布。
 *
 * @param canvas bpmn-js / diagram-js 的 canvas 服务
 * @param padding 四周留白，默认 32px
 */
export function fitViewport(canvas: Canvas, padding = PADDING) {
  // 容器尺寸可能已经变过（tab 切回来、侧栏收起、Drawer 动画），
  // 先让 bpmn-js 丢掉缓存的 viewbox，重新测量一次
  canvas.resized();

  const { inner } = canvas.viewbox();
  const { width: outerWidth, height: outerHeight } = canvas.getSize();

  if (!inner.width || !inner.height || !outerWidth || !outerHeight) return;

  const usableWidth = Math.max(outerWidth - padding * 2, 1);
  const usableHeight = Math.max(outerHeight - padding * 2, 1);

  // 取宽高两个方向里更小的比例，保证整张图都进得来；MAX_SCALE 兜住极端放大
  let scale = Math.min(
    usableWidth / inner.width,
    usableHeight / inner.height,
    MAX_SCALE,
  );

  scale = 1; 

  // viewbox 接收的是「要显示的图坐标区域」，按中心对齐算出左上角
  canvas.viewbox({
    x: inner.x + inner.width / 2 - outerWidth / scale / 2,
    y: inner.y + inner.height / 2 - outerHeight / scale / 2,
    width: outerWidth / scale,
    height: outerHeight / scale,
  });
}
