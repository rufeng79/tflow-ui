import { PlaceholderPage } from '@/components/PlaceholderPage';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** 抄送我的（工作台快捷入口）—— 页面未接入，先占位 */
export default function CcPage() {
  const ready = useAuthGuard();
  if (!ready) return null;

  return <PlaceholderPage title="抄送我的" description="抄送列表待接入" back />;
}
