import { ValidatorFn, Validators } from '@angular/forms';

const strongPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

export function strongPasswordValidators(): ValidatorFn[] {
  return [Validators.minLength(8), Validators.pattern(strongPasswordPattern)];
}
