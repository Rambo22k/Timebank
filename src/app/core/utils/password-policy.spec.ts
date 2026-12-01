import { FormControl } from '@angular/forms';
import { strongPasswordValidators } from './password-policy';

describe('strongPasswordValidators', () => {
  it('accepts eight or more characters with lowercase, uppercase, and a number', () => {
    const control = new FormControl('SecureTime2026', strongPasswordValidators());

    expect(control.valid).toBe(true);
  });

  it('rejects passwords shorter than eight characters', () => {
    const control = new FormControl('Abc1234', strongPasswordValidators());

    expect(control.hasError('minlength')).toBe(true);
  });

  it('rejects a password without an uppercase letter, lowercase letter, or number', () => {
    for (const password of ['securetime2026', 'SECURETIME2026', 'SecureTimePass']) {
      const control = new FormControl(password, strongPasswordValidators());
      expect(control.hasError('pattern')).toBe(true);
    }
  });
});
