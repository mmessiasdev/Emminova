import privacyData from '@values/data/privacy-page.json';
import { LegalPage } from './LegalPage';

/** Politica de Privacidade: texto em values/data/privacy-page.json. */
const PrivacyPage = () => <LegalPage document={privacyData} />;

export default PrivacyPage;
