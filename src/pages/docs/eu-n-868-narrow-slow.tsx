import type {ReactNode} from 'react';
import GuideRedirect from '@site/src/components/GuideRedirect';

export default function NetworkSettingsRedirect(): ReactNode {
  return (
    <GuideRedirect to="/docs/network-settings" title="Ρυθμίσεις δικτύου" />
  );
}
