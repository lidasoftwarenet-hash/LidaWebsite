import type { TroubleshootingScenario } from '../../types/troubleshooting';
import { hardwareScenarios } from './hardware';
import { windowsScenarios } from './windows';
import { networkingScenarios } from './networking';
import { activeDirectoryScenarios } from './active-directory';
import { cloudServicesScenarios } from './cloud-services';
import { securityRmmMacosScenarios } from './security-rmm-macos';
import { additionalScenarios } from './additional';

export const ALL_SCENARIOS: TroubleshootingScenario[] = [
  ...hardwareScenarios,
  ...windowsScenarios,
  ...networkingScenarios,
  ...activeDirectoryScenarios,
  ...cloudServicesScenarios,
  ...securityRmmMacosScenarios,
  ...additionalScenarios,
];
