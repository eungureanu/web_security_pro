import { LitElement, html, unsafeCSS, type TemplateResult, nothing } from 'lit';
import { state } from 'lit/decorators.js';
import tailwindStyles from '../styles/tailwind.css?inline';
import { authService } from '../services/auth.service';

export class PmsbLogin extends LitElement {
  static styles = unsafeCSS(tailwindStyles);

  @state()
  private email = '';

  @state()
  private password = '';

  @state()
  private errorMessage = '';

  @state()
  private isLoading = false;

  private async handleSubmit(e: Event): Promise<void> {
    e.preventDefault();
    
    this.errorMessage = '';
    this.isLoading = true;

    const result = await authService.login(this.email, this.password);

    this.isLoading = false;

    if (!result.success) {
      this.errorMessage = result.error || 'Login failed.';
      return;
    }

    this.dispatchEvent(new CustomEvent('login-success', { bubbles: true, composed: true }));
  }

  private handleEmailInput(e: Event): void {
    this.email = (e.target as HTMLInputElement).value;
  }

  private handlePasswordInput(e: Event): void {
    this.password = (e.target as HTMLInputElement).value;
  }

  private handleCancel(): void {
    this.dispatchEvent(new CustomEvent('login-cancel', { bubbles: true, composed: true }));
  }

  render(): TemplateResult {
    return html`
      <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-lg shadow-xl max-w-md w-full">
          <div class="flex justify-between items-center p-4 border-b border-slate-200">
            <h2 class="text-xl font-semibold text-slate-800">Autentificare</h2>
            <button
              @click=${this.handleCancel}
              class="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              type="button"
            >
              &times;
            </button>
          </div>

          <form @submit=${this.handleSubmit} class="p-6 space-y-4">
            ${this.errorMessage
              ? html`
                  <div class="p-3 bg-red-50 border border-red-200 rounded-md">
                    <p class="text-red-600 text-sm">${this.errorMessage}</p>
                  </div>
                `
              : nothing}

            <label class="block">
              <span class="text-sm font-medium text-slate-700">Email</span>
              <input
                type="email"
                name="username"
                autocomplete="username"
                required
                .value=${this.email}
                @input=${this.handleEmailInput}
                class="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="exemplu@email.com"
              />
            </label>

            <label class="block">
              <span class="text-sm font-medium text-slate-700">Parolă</span>
              <input
                type="password"
                name="password"
                autocomplete="current-password"
                required
                minlength="8"
                .value=${this.password}
                @input=${this.handlePasswordInput}
                class="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Introduceți parola"
              />
            </label>

            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                @click=${this.handleCancel}
                class="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                Anulează
              </button>
              <button
                type="submit"
                ?disabled=${this.isLoading}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                ${this.isLoading ? 'Se conectează...' : 'Conectare'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }
}

customElements.define('pmsb-login', PmsbLogin);
