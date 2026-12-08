import { Component, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RouterOutlet } from '@angular/router';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { AuthService } from './core/services/auth.service';
import { ToastService } from './core/services/toast.service';
import { ToastComponent } from './shared/components/toast/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [
    RouterOutlet, ToastComponent],
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private lastHandledUrl = '';

  constructor() {
    if (Capacitor.isNativePlatform()) void this.listenForAuthRedirects();
  }

  private async listenForAuthRedirects(): Promise<void> {
    await App.addListener('appUrlOpen', ({ url }) => {
      void this.zone.run(() => this.handleAuthRedirect(url));
    });

    const launch = await App.getLaunchUrl();
    if (launch?.url) await this.handleAuthRedirect(launch.url);
  }

  private async handleAuthRedirect(rawUrl: string): Promise<void> {
    if (!rawUrl.startsWith('com.timebank.app://auth/') || rawUrl === this.lastHandledUrl) return;
    this.lastHandledUrl = rawUrl;

    try {
      const destination = await this.auth.handleNativeAuthCallback(rawUrl);
      await Browser.close().catch(() => undefined);
      await this.zone.run(() => this.router.navigateByUrl(
        destination === 'recovery' ? '/auth/update-password' : '/auth/callback'
      ));
    } catch (error) {
      await Browser.close().catch(() => undefined);
      this.toast.danger(error instanceof Error ? error.message : 'No se pudo validar el acceso.');
      await this.zone.run(() => this.router.navigateByUrl('/auth/login'));
    }
  }
}
