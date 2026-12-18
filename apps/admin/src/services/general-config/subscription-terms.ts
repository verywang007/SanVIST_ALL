import { createAgreementService } from './agreement';

export const subscriptionTermsService = createAgreementService(
  {
    rows: 'admin.general-config.subscription-terms-release.rows',
    contents: 'admin.subscription-terms-release.contents',
    logs: 'admin.subscription-terms-release.logs',
  },
  true,
);
