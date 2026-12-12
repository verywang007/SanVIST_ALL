import { useState } from 'react';
import { LegalDocBody } from './LegalDocBody';
import { PRIVACY_SETTINGS, SERVICE_TERMS, type LegalDoc } from '@/data/legal';
import { SDK_LIST_DOC, COOKIES_LIST_DOC } from '@/data/complianceLists';
import './LegalPage.css';

export function LegalPage({ kind, onBack, onAgree, doc }: {
  kind: 'privacy' | 'service' | 'share';
  onBack: () => void;
  onAgree?: () => void;
  doc?: LegalDoc;
}) {
  const [sdkOpen, setSdkOpen] = useState(false);
  const [cookiesOpen, setCookiesOpen] = useState(false);
  const back = () => { setSdkOpen(false); setCookiesOpen(false); };
  const sdk = kind === 'share' || sdkOpen;
  const content = cookiesOpen ? COOKIES_LIST_DOC : sdk
    ? SDK_LIST_DOC
    : doc ?? (kind === 'privacy' ? PRIVACY_SETTINGS : SERVICE_TERMS);
  return (
    <section className="legal-page" role="dialog" aria-modal="true" aria-label={cookiesOpen ? 'cookies列表' : sdk ? '第三方SDK列表' : kind === 'privacy' ? '隐私政策' : content.title}>
      <header>
        <button type="button" onClick={sdkOpen || cookiesOpen ? back : onBack}>返回</button>
        <strong>{cookiesOpen ? 'cookies列表' : sdk ? '第三方SDK列表' : kind === 'privacy' ? '隐私政策' : content.title}</strong>
        <span />
      </header>
      <div className="legal-page-body" key={cookiesOpen ? 'cookies' : sdk ? 'sdk' : kind}>
        <LegalDocBody doc={content} />
        <p>（原型演示文本，不构成正式法律文件。）</p>
        {!sdk && !cookiesOpen && kind === 'privacy' && (
          <>
            <p><button type="button" className="legal-page-link" onClick={() => setSdkOpen(true)}>《SDK列表》</button></p>
            <p><button type="button" className="legal-page-link" onClick={() => setCookiesOpen(true)}>《cookies列表》</button></p>
          </>
        )}
      </div>
      {!sdk && !cookiesOpen && onAgree && <footer><button type="button" onClick={onAgree}>同意并继续</button></footer>}
    </section>
  );
}
