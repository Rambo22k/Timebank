import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { IonIcon } from '@ionic/angular/ion-icon';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline, lockClosedOutline, timeOutline } from 'ionicons/icons';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { AuthService } from '../../core/services/auth.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { strongPasswordValidators } from '../../core/utils/password-policy';
import { ToastService } from '../../core/services/toast.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

function passwordMatch(control: AbstractControl): ValidationErrors | null {
  return control.get('password')?.value === control.get('confirmPassword')?.value ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-auth-update-password', standalone: true,
  imports: [
    TranslatePipe,CommonModule, ReactiveFormsModule, RouterModule, IonIcon, NavbarComponent, FooterComponent],
  templateUrl: './update-password.page.html', styleUrls: ['./register/register.page.scss']
})
export class UpdatePasswordPage implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private supabase = inject(SupabaseService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  isReady = signal(false);
  isLoading = signal(true);
  isLinkInvalid = signal(false);
  isSaving = signal(false);
  form: FormGroup;
  constructor() {
    addIcons({ checkmarkCircleOutline, lockClosedOutline, timeOutline });
    this.form = this.fb.group({ password: ['', [Validators.required, ...strongPasswordValidators()]], confirmPassword: ['', Validators.required] }, { validators: passwordMatch });
  }

  async ngOnInit(): Promise<void> {
    const hasAuthError = this.route.snapshot.queryParamMap.has('error') ||
      this.route.snapshot.queryParamMap.has('error_code');
    if (hasAuthError) {
      this.isLinkInvalid.set(true);
      this.isLoading.set(false);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const session = await Promise.race([
        this.supabase.requireClient().auth.getSession().then(({ data, error }) => {
          if (error) throw error;
          return data.session;
        }),
        new Promise<null>(resolve => {
          timeoutId = setTimeout(() => resolve(null), 12000);
        })
      ]);
      if (!session) {
        this.isLinkInvalid.set(true);
        return;
      }
      this.isReady.set(true);
    } catch {
      this.isLinkInvalid.set(true);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      this.isLoading.set(false);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.isSaving.set(true);
    try {
      await this.auth.updatePassword(this.form.controls['password'].value!);
      await this.router.navigate(['/profile']);
    } catch (error) {
      this.toast.danger(error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.');
    } finally { this.isSaving.set(false); }
  }
}
