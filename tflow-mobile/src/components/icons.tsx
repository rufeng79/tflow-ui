import type { ReactNode, SVGProps } from 'react';

/**
 * 轻量图标集
 *
 * 统一 24 视口、线性描边，颜色继承 currentColor。
 * 不引第三方图标库，避免再多一份依赖；需要新图标时在这里补。
 */

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({
  size = 22,
  children,
  ...rest
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** 工作台：active 时用实心，贴近设计稿选中态 */
export function HomeIcon({
  filled = false,
  ...rest
}: IconProps & { filled?: boolean }) {
  return (
    <Svg {...rest}>
      <path d="M3.6 10.4 12 3.4l8.4 7" />
      <path d="M5.8 9.4V20h12.4V9.4" fill={filled ? 'currentColor' : 'none'} />
    </Svg>
  );
}

/** 待办：带勾选的方框 */
export function TodoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4" />
      <path d="m8 12.2 2.6 2.6 5.4-5.6" />
    </Svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18.2 16.2H5.8l1.3-2.2v-4a4.9 4.9 0 0 1 9.8 0v4l1.3 2.2Z" />
      <path d="M9.8 19.2a2.3 2.3 0 0 0 4.4 0" />
    </Svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8.2" r="3.6" />
      <path d="M4.8 20.2c1.3-3.6 3.9-5.1 7.2-5.1s5.9 1.5 7.2 5.1" />
    </Svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.6V12l3 1.9" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.4" />
      <path d="m15.8 15.8 4.4 4.4" />
    </Svg>
  );
}

/** 我发起的：纸飞机 */
export function SendIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20.6 3.4 9.9 20.2l-2.2-7-6.3-2.4z" />
      <path d="M20.6 3.4 9.7 13.2" />
    </Svg>
  );
}

/** 抄送我的：收件箱 */
export function InboxIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.2 4.8h15.6l1.6 8.4v6H2.6v-6z" />
      <path d="M2.6 13.2h4.6l1.5 2.4h6.6l1.5-2.4h4.6" />
    </Svg>
  );
}

/** 筛选：漏斗 */
export function FilterIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h16l-6.2 7.2V19l-3.6 1.6v-7.4z" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg size={14} {...props}>
      <path d="m9 5 7 7-7 7" />
    </Svg>
  );
}

/** 返回：比 ChevronRight 更大一档，导航栏左侧用 */
export function BackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </Svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Svg size={14} {...props}>
      <path d="M15 5 8 12l7 7" />
    </Svg>
  );
}

/** 更多操作：三个点 */
export function MoreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 12.6 4.6 4.6L19 6.8" />
    </Svg>
  );
}

/** 附件：回形针 */
export function AttachIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19.4 11.2 12 18.6a4.2 4.2 0 0 1-6-6l7.8-7.8a2.8 2.8 0 0 1 4 4l-7.8 7.8a1.4 1.4 0 0 1-2-2l7.2-7.1" />
    </Svg>
  );
}

/** 文件：详情页附件行左侧图标 */
export function FileIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13.6 3.6H7a1.6 1.6 0 0 0-1.6 1.6v13.6A1.6 1.6 0 0 0 7 20.4h10a1.6 1.6 0 0 0 1.6-1.6V8.6z" />
      <path d="M13.4 3.6v5h5" />
    </Svg>
  );
}

/** 流程图入口缩略图 */
export function FlowIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="6.5" r="2.6" />
      <circle cx="6" cy="17.5" r="2.6" />
      <circle cx="18" cy="12" r="2.6" />
      <path d="M6 9.1v5.8M8.6 6.5h4.4a2.4 2.4 0 0 1 2.4 2.4v.5M8.6 17.5H13a2.4 2.4 0 0 0 2.4-2.4v-.5" />
    </Svg>
  );
}

/** 只读态提示 */
export function EyeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </Svg>
  );
}

/** 转办：双向箭头 */
export function SwapIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.4 8.4h12l-3-3M17.6 15.6h-12l3 3" />
    </Svg>
  );
}

/** 加签：带加号的人 */
export function UserPlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="8" r="3.6" />
      <path d="M3.6 20.2c1.1-3.5 3.5-5.1 6.4-5.1 1.4 0 2.7.4 3.8 1.1" />
      <path d="M17.6 14.4v5M15.1 16.9h5" />
    </Svg>
  );
}

/** 复制：两张叠起来的纸 */
export function CopyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2.2" />
      <path d="M15 6.2A2.2 2.2 0 0 0 12.8 4H6.2A2.2 2.2 0 0 0 4 6.2v6.6A2.2 2.2 0 0 0 6.2 15" />
    </Svg>
  );
}

/** 下载：文件落进托盘 */
export function DownloadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.8v10.6" />
      <path d="m8.2 10.8 3.8 3.8 3.8-3.8" />
      <path d="M4.4 16.6v1.8a2 2 0 0 0 2 2h11.2a2 2 0 0 0 2-2v-1.8" />
    </Svg>
  );
}

/** 退回：折返箭头 */
export function ReturnIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 8.4H6.2a2.6 2.6 0 0 0-2.6 2.6v0a2.6 2.6 0 0 0 2.6 2.6h11.6" />
      <path d="m11.6 5.4-2.9 3 2.9 3" />
      <path d="M20.4 13.6v2.2a2.6 2.6 0 0 1-2.6 2.6H9.2" />
    </Svg>
  );
}
