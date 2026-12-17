import termsData from '@values/data/terms-page.json';
import { LegalPage } from './LegalPage';

/** Termos de Uso: texto em values/data/terms-page.json. */
const TermsPage = () => <LegalPage document={termsData} />;

export default TermsPage;
