import { useTranslation } from 'react-i18next';
import {
  statusRolle,
  type EligibilityStatus,
  type NachrangigGrund,
} from '@eligibilitycheck/shared';
import { StatusIcon } from './StatusIcon.js';

/**
 * Statuslabel mit Icon. Die Klasse `.status-pille` traegt nur die Farbgebung —
 * das Icon steht als eigenes SVG daneben und ist nicht optional
 * (docs/design-system.md 2.5).
 */
export function StatusPille({
  status,
  grund,
}: {
  status: EligibilityStatus;
  grund?: NachrangigGrund;
}) {
  const { t } = useTranslation();
  return (
    <span className="status-pille" data-rolle={statusRolle(status, grund)}>
      <StatusIcon status={status} />
      {t(`status.${status}`)}
    </span>
  );
}
