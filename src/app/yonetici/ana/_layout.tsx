import { TabStack } from '@/components';
import { tr } from '@/i18n/tr';

export default function Layout() {
  return <TabStack title={tr.tabs.home} inlineTitle={false} />;
}
