export const accountCaptchaModes = {
  onload: '입력 중 백그라운드 검증',
  onsubmit: '제출할 때 검증',
} as const;

export const accountCaptchaStrengths = {
  light: { label: '낮음', cost: 2_500 },
  standard: { label: '보통', cost: 5_000 },
  strong: { label: '높음', cost: 10_000 },
} as const;

export function accountCaptchaSettings(settings: Record<string, string>) {
  const mode = settings.account_captcha_mode === 'onsubmit' ? 'onsubmit' : 'onload';
  const configuredStrength = settings.account_captcha_strength;
  const strength = configuredStrength === 'light' || configuredStrength === 'strong' ? configuredStrength : 'standard';
  return { mode, strength } as const;
}
