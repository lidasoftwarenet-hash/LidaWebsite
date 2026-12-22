import type { Chapter, RelatedContent } from '../types/curriculum';

const CHAPTER_TO_BATTLE_CATEGORY: Record<string, string> = {
  'modern-hardware': 'hardware',
  'windows-troubleshooting': 'windows',
  'networking': 'networking',
  'active-directory': 'active-directory',
  'entra-id': 'entra-id',
  'microsoft-365': 'microsoft-365',
  'intune-autopilot': 'intune',
  'endpoint-security': 'security',
  'rmm-powershell': 'powershell',
  'macos-support': 'macos',
};

const CHAPTER_TO_TROUBLESHOOTING_CATEGORY: Record<string, string> = {
  'modern-hardware': 'hardware',
  'windows-troubleshooting': 'windows',
  'networking': 'networking',
  'active-directory': 'active-directory',
  'entra-id': 'entra-id',
  'microsoft-365': 'microsoft-365',
  'intune-autopilot': 'intune',
  'endpoint-security': 'security',
  'rmm-powershell': 'rmm-powershell',
  'practical-scenarios': 'practical',
  'macos-support': 'macos',
};

export function getAutoRelatedContent(chapter: Chapter): RelatedContent {
  return {
    flashcardChapterId: chapter.id,
    troubleshootingCategory: CHAPTER_TO_TROUBLESHOOTING_CATEGORY[chapter.id],
    battleCategory: CHAPTER_TO_BATTLE_CATEGORY[chapter.id],
    dailyChallengeChapterId: chapter.id,
  };
}

const BATTLE_CATEGORY_LABELS: Record<string, string> = {
  hardware: 'חומרה',
  windows: 'Windows',
  networking: 'רשתות',
  'active-directory': 'Active Directory',
  'entra-id': 'Entra ID',
  'microsoft-365': 'Microsoft 365',
  intune: 'Intune',
  security: 'אבטחה',
  powershell: 'PowerShell',
  macos: 'macOS',
};

const TROUBLESHOOTING_CATEGORY_LABELS: Record<string, string> = {
  hardware: 'חומרה',
  windows: 'Windows',
  networking: 'רשתות',
  'active-directory': 'Active Directory',
  'entra-id': 'Entra ID',
  'microsoft-365': 'Microsoft 365',
  intune: 'Intune',
  security: 'אבטחה',
  'rmm-powershell': 'RMM & PowerShell',
  practical: 'תרחישים מעשיים',
  macos: 'macOS',
};

export function getBattleCategoryLabel(category: string): string {
  return BATTLE_CATEGORY_LABELS[category] ?? category;
}

export function getTroubleshootingCategoryLabel(category: string): string {
  return TROUBLESHOOTING_CATEGORY_LABELS[category] ?? category;
}
