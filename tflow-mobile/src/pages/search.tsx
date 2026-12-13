import { PlaceholderPage } from '@/components/PlaceholderPage';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** 流程查询（工作台快捷入口）—— 页面未接入，先占位 */
export default function SearchPage() {
  const ready = useAuthGuard();
  if (!ready) return null;

  return <PlaceholderPage title="流程查询" description="流程查询待接入" back />;
}
