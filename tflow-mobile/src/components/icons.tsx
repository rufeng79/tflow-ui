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
