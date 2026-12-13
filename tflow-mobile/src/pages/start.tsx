import { PlaceholderPage } from '@/components/PlaceholderPage';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** 发起流程（底部导航「发起」）—— 页面未接入，先占位 */
export default function StartPage() {
  const ready = useAuthGuard();
  if (!ready) return null;

  return (
    <PlaceholderPage
      title="发起流程"
      description="发起流程待接入"
      activeTab="start"
    />
  );
}
