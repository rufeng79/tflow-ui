import { PlaceholderPage } from '@/components/PlaceholderPage';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** 消息（底部导航「消息」）—— 页面未接入，先占位 */
export default function MessagesPage() {
  const ready = useAuthGuard();
  if (!ready) return null;

  return (
    <PlaceholderPage
      title="消息"
      description="消息中心待接入"
      activeTab="messages"
    />
  );
}
