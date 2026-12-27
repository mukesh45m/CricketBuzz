import { ConductorLayout } from '../../layouts/ConductorLayout';
import { Alert } from '../../components/ui';

export function ConductorPlaceholderPage({ title, phase, description }) {
  return (
    <ConductorLayout title={title} subtitle={`Scheduled for ${phase}`}>
      <Alert tone="info" title={`${title} — Coming in ${phase}`}>
        {description}
      </Alert>
    </ConductorLayout>
  );
}
