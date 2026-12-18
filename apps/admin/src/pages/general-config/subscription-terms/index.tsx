import AgreementPage from '../agreement';
import { subscriptionTermsService } from '@/services/general-config/subscription-terms';

export default function SubscriptionTermsPage() {
  return (
    <AgreementPage title="订阅使用条款管理" subscriptionTerms service={subscriptionTermsService} />
  );
}
