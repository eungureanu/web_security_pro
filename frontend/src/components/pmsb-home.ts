import { LitElement, html, unsafeCSS, type TemplateResult, nothing } from "lit";
import { state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import tailwindStyles from "../styles/tailwind.css?inline";
import { API_BASE_URL } from "../config/api.config";

interface ApiResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface NewsItem {
  _id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
}

interface TaxItem {
  _id: string;
  title: string;
  amount: number;
  dueDate: string;
  status: string;
}

interface PropertyItem {
  _id: string;
  address: string;
  propertyType: string;
  details?: string;
}

interface AppointmentItem {
  _id: string;
  department: string;
  date: string;
  purpose: string;
  status: string;
}

interface RequestItem {
  _id: string;
  documentType: string;
  status: string;
  adminComment?: string;
  legalResponseDays: number;
  createdAt: string;
}

interface PublicDocumentItem {
  _id: string;
  title: string;
  description?: string;
  category: string;
  fileUrl: string;
}

type TabDataItem = NewsItem | TaxItem | PropertyItem | AppointmentItem | RequestItem | PublicDocumentItem;

type FormMode = "none" | "add" | "edit";

interface FormData {
  title?: string;
  content?: string;
  author?: string;
  amount?: number;
  dueDate?: string;
  status?: string;
  address?: string;
  propertyType?: string;
  details?: string;
  department?: string;
  date?: string;
  purpose?: string;
  documentType?: string;
  legalResponseDays?: number;
  adminComment?: string;
  description?: string;
  category?: string;
  fileUrl?: string;
  uploadedBy?: string;
  citizenId?: string;
}

const DEMO_CITIZEN_ID = "000000000000000000000001";

const TAB_ENDPOINTS: Record<string, string> = {
  stiri: "news",
  "formulare-tip": "public-documents",
  programari: "appointments",
  proprietati: "properties",
  cereri: "requests",
  "taxe-impozite": "taxes",
};

const HOME_CONTENT = html`
  <section class="max-w-3xl">
    <h2 class="text-2xl font-semibold text-slate-800 mb-6">
      Bun venit pe site-ul primăriei MIERCUREA SIBIULUI județul Sibiu
    </h2>
    <div class="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
      <h3 class="text-lg font-medium text-slate-700 mb-4">Date de contact</h3>
      <dl class="space-y-3 text-slate-600">
        <div>
          <dt class="text-sm font-medium text-slate-500">Adresă</dt>
          <dd class="mt-0.5">
            Str. Ilie Măcelariu Nr.48 Miercurea Sibiului jud.Sibiu
          </dd>
        </div>
        <div>
          <dt class="text-sm font-medium text-slate-500">E-mail</dt>
          <dd class="mt-0.5">
            primmsb@yahoo.com , primaria.miercureasibiului@sibiu.stslink.ro
          </dd>
        </div>
        <div>
          <dt class="text-sm font-medium text-slate-500">Telefon</dt>
          <dd class="mt-0.5">0269533102/0269533213</dd>
        </div>
        <div>
          <dt class="text-sm font-medium text-slate-500">Fax</dt>
          <dd class="mt-0.5">0269533124</dd>
        </div>
      </dl>
    </div>
  </section>
`;

const TABS: { id: string; label: string; isStatic?: boolean }[] = [
  { id: "home", label: "Home", isStatic: true },
  { id: "stiri", label: "Stiri" },
  { id: "formulare-tip", label: "Formulare Tip" },
  { id: "programari", label: "Programari" },
  { id: "date-personale", label: "Date personale", isStatic: true },
  { id: "proprietati", label: "Proprietati" },
  { id: "cereri", label: "Cereri" },
  { id: "taxe-impozite", label: "Taxe si Impozite" },
];

export class PmsbHome extends LitElement {
  static styles = unsafeCSS(tailwindStyles);

  @state()
  private activeTab = TABS[0].id;

  @state()
  private tabData: TabDataItem[] = [];

  @state()
  private isLoading = false;

  @state()
  private errorMessage = "";

  @state()
  private formMode: FormMode = "none";

  @state()
  private formData: FormData = {};

  @state()
  private editingItemId: string | null = null;

  @state()
  private isSubmitting = false;

  @state()
  private formError = "";

  private async fetchTabData(tabId: string): Promise<void> {
    const endpoint = TAB_ENDPOINTS[tabId];
    if (!endpoint) return;

    this.isLoading = true;
    this.errorMessage = "";
    this.tabData = [];

    try {
      const response = await fetch(`${API_BASE_URL}/${endpoint}`);
      
      if (!response.ok) {
        this.errorMessage = "Nu s-au putut încărca datele. Vă rugăm încercați din nou.";
        return;
      }

      const result: ApiResponse<TabDataItem> = await response.json();
      this.tabData = result.data;
    } catch {
      this.errorMessage = "Eroare de conexiune. Verificați conexiunea la internet.";
    } finally {
      this.isLoading = false;
    }
  }

  private handleTabClick(tabId: string): void {
    this.activeTab = tabId;
    this.formMode = "none";
    this.formData = {};
    this.editingItemId = null;
    this.formError = "";
    const tab = TABS.find((t) => t.id === tabId);
    if (tab && !tab.isStatic) {
      this.fetchTabData(tabId);
    }
  }

  private openAddForm(): void {
    this.formMode = "add";
    this.formData = {};
    this.editingItemId = null;
    this.formError = "";
  }

  private openEditForm(item: TabDataItem): void {
    this.formMode = "edit";
    this.editingItemId = item._id;
    this.formError = "";
    this.formData = { ...item } as FormData;
  }

  private closeForm(): void {
    this.formMode = "none";
    this.formData = {};
    this.editingItemId = null;
    this.formError = "";
  }

  private handleInputChange(field: keyof FormData, value: string | number): void {
    this.formData = { ...this.formData, [field]: value };
  }

  private async handleSubmit(e: Event): Promise<void> {
    e.preventDefault();
    const endpoint = TAB_ENDPOINTS[this.activeTab];
    if (!endpoint) return;

    this.isSubmitting = true;
    this.formError = "";

    try {
      const payload = this.buildPayload();
      const url = this.formMode === "edit" 
        ? `${API_BASE_URL}/${endpoint}/${encodeURIComponent(this.editingItemId!)}`
        : `${API_BASE_URL}/${endpoint}`;
      
      const response = await fetch(url, {
        method: this.formMode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Operațiunea a eșuat.");
      }

      this.closeForm();
      await this.fetchTabData(this.activeTab);
    } catch (err) {
      this.formError = err instanceof Error ? err.message : "A apărut o eroare.";
    } finally {
      this.isSubmitting = false;
    }
  }

  private async handleDelete(itemId: string): Promise<void> {
    if (!confirm("Sigur doriți să ștergeți acest element?")) return;

    const endpoint = TAB_ENDPOINTS[this.activeTab];
    if (!endpoint) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/${endpoint}/${encodeURIComponent(itemId)}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Ștergerea a eșuat.");
      }

      await this.fetchTabData(this.activeTab);
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : "A apărut o eroare.";
    }
  }

  private buildPayload(): Record<string, unknown> {
    const payload: Record<string, unknown> = {};
    const tabId = this.activeTab;

    if (tabId === "stiri") {
      payload.title = this.formData.title?.trim();
      payload.content = this.formData.content?.trim();
      payload.author = this.formData.author?.trim();
    } else if (tabId === "taxe-impozite") {
      if (this.formMode === "add") payload.citizenId = DEMO_CITIZEN_ID;
      payload.title = this.formData.title?.trim();
      payload.amount = Number(this.formData.amount);
      payload.dueDate = this.formData.dueDate;
      if (this.formData.status) payload.status = this.formData.status;
    } else if (tabId === "proprietati") {
      if (this.formMode === "add") payload.citizenId = DEMO_CITIZEN_ID;
      payload.address = this.formData.address?.trim();
      payload.propertyType = this.formData.propertyType;
      if (this.formData.details) payload.details = this.formData.details.trim();
    } else if (tabId === "programari") {
      if (this.formMode === "add") payload.citizenId = DEMO_CITIZEN_ID;
      payload.department = this.formData.department?.trim();
      payload.date = this.formData.date;
      payload.purpose = this.formData.purpose?.trim();
      if (this.formData.status) payload.status = this.formData.status;
    } else if (tabId === "cereri") {
      if (this.formMode === "add") payload.citizenId = DEMO_CITIZEN_ID;
      payload.documentType = this.formData.documentType?.trim();
      payload.legalResponseDays = Number(this.formData.legalResponseDays);
      if (this.formData.status) payload.status = this.formData.status;
      if (this.formData.adminComment) payload.adminComment = this.formData.adminComment.trim();
    } else if (tabId === "formulare-tip") {
      payload.title = this.formData.title?.trim();
      payload.category = this.formData.category?.trim();
      payload.fileUrl = this.formData.fileUrl?.trim();
      if (this.formMode === "add") payload.uploadedBy = this.formData.uploadedBy?.trim() || "Admin";
      if (this.formData.description) payload.description = this.formData.description.trim();
    }

    return payload;
  }

  private renderForm(): TemplateResult {
    const tabId = this.activeTab;
    const isEdit = this.formMode === "edit";
    const title = isEdit ? "Editare" : "Adăugare";

    return html`
      <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div class="p-6">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-xl font-semibold text-slate-800">${title}</h2>
              <button 
                @click=${this.closeForm}
                class="text-slate-400 hover:text-slate-600 text-2xl leading-none cursor-pointer"
                type="button"
              >&times;</button>
            </div>
            
            ${this.formError ? html`
              <div class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
                ${this.formError}
              </div>
            ` : nothing}

            <form @submit=${this.handleSubmit} class="space-y-4">
              ${tabId === "stiri" ? this.renderNewsForm() : nothing}
              ${tabId === "taxe-impozite" ? this.renderTaxForm() : nothing}
              ${tabId === "proprietati" ? this.renderPropertyForm() : nothing}
              ${tabId === "programari" ? this.renderAppointmentForm() : nothing}
              ${tabId === "cereri" ? this.renderRequestForm() : nothing}
              ${tabId === "formulare-tip" ? this.renderPublicDocumentForm() : nothing}

              <div class="flex gap-3 pt-4">
                <button
                  type="submit"
                  ?disabled=${this.isSubmitting}
                  class="flex-1 bg-slate-800 text-white py-2.5 px-4 rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer font-medium"
                >
                  ${this.isSubmitting ? "Se procesează..." : isEdit ? "Salvează" : "Adaugă"}
                </button>
                <button
                  type="button"
                  @click=${this.closeForm}
                  class="px-4 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Anulează
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  private renderNewsForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Titlu *</label>
        <input
          type="text"
          required
          maxlength="200"
          minlength="1"
          .value=${this.formData.title || ""}
          @input=${(e: Event) => this.handleInputChange("title", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Introduceți titlul"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Conținut *</label>
        <textarea
          required
          maxlength="5000"
          minlength="1"
          rows="4"
          .value=${this.formData.content || ""}
          @input=${(e: Event) => this.handleInputChange("content", (e.target as HTMLTextAreaElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 resize-none"
          placeholder="Introduceți conținutul"
        ></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Autor *</label>
        <input
          type="text"
          required
          maxlength="100"
          minlength="1"
          .value=${this.formData.author || ""}
          @input=${(e: Event) => this.handleInputChange("author", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Introduceți autorul"
        />
      </div>
    `;
  }

  private renderTaxForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Denumire taxă *</label>
        <input
          type="text"
          required
          maxlength="200"
          minlength="1"
          .value=${this.formData.title || ""}
          @input=${(e: Event) => this.handleInputChange("title", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Ex: Impozit clădiri 2024"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Sumă (RON) *</label>
        <input
          type="number"
          required
          min="0"
          max="1000000000"
          step="0.01"
          .value=${this.formData.amount?.toString() || ""}
          @input=${(e: Event) => this.handleInputChange("amount", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="0.00"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Data scadenței *</label>
        <input
          type="date"
          required
          .value=${this.formData.dueDate?.split("T")[0] || ""}
          @input=${(e: Event) => this.handleInputChange("dueDate", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Status</label>
        <select
          .value=${this.formData.status || "pending"}
          @change=${(e: Event) => this.handleInputChange("status", (e.target as HTMLSelectElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        >
          <option value="pending">În așteptare</option>
          <option value="paid">Plătit</option>
        </select>
      </div>
    `;
  }

  private renderPropertyForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Adresă *</label>
        <input
          type="text"
          required
          maxlength="300"
          minlength="1"
          .value=${this.formData.address || ""}
          @input=${(e: Event) => this.handleInputChange("address", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Introduceți adresa"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Tip proprietate *</label>
        <select
          required
          .value=${this.formData.propertyType || ""}
          @change=${(e: Event) => this.handleInputChange("propertyType", (e.target as HTMLSelectElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        >
          <option value="" disabled>Selectați tipul</option>
          <option value="house">Casă</option>
          <option value="land">Teren</option>
          <option value="car">Autovehicul</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Detalii</label>
        <textarea
          maxlength="500"
          rows="3"
          .value=${this.formData.details || ""}
          @input=${(e: Event) => this.handleInputChange("details", (e.target as HTMLTextAreaElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 resize-none"
          placeholder="Detalii suplimentare (opțional)"
        ></textarea>
      </div>
    `;
  }

  private renderAppointmentForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Departament *</label>
        <input
          type="text"
          required
          maxlength="100"
          minlength="1"
          .value=${this.formData.department || ""}
          @input=${(e: Event) => this.handleInputChange("department", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Ex: Serviciul Urbanism"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Data și ora *</label>
        <input
          type="datetime-local"
          required
          .value=${this.formData.date?.slice(0, 16) || ""}
          @input=${(e: Event) => this.handleInputChange("date", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Scopul programării *</label>
        <textarea
          required
          maxlength="500"
          minlength="1"
          rows="3"
          .value=${this.formData.purpose || ""}
          @input=${(e: Event) => this.handleInputChange("purpose", (e.target as HTMLTextAreaElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 resize-none"
          placeholder="Descrieți scopul programării"
        ></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Status</label>
        <select
          .value=${this.formData.status || "scheduled"}
          @change=${(e: Event) => this.handleInputChange("status", (e.target as HTMLSelectElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        >
          <option value="scheduled">Programat</option>
          <option value="completed">Finalizat</option>
          <option value="cancelled">Anulat</option>
        </select>
      </div>
    `;
  }

  private renderRequestForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Tip document *</label>
        <input
          type="text"
          required
          maxlength="100"
          minlength="1"
          .value=${this.formData.documentType || ""}
          @input=${(e: Event) => this.handleInputChange("documentType", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Ex: Certificat de urbanism"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Termen legal de răspuns (zile) *</label>
        <input
          type="number"
          required
          min="1"
          max="365"
          .value=${this.formData.legalResponseDays?.toString() || ""}
          @input=${(e: Event) => this.handleInputChange("legalResponseDays", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="30"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Status</label>
        <select
          .value=${this.formData.status || "pending"}
          @change=${(e: Event) => this.handleInputChange("status", (e.target as HTMLSelectElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
        >
          <option value="pending">În procesare</option>
          <option value="approved">Aprobat</option>
          <option value="rejected">Respins</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Comentariu administrator</label>
        <textarea
          maxlength="500"
          rows="2"
          .value=${this.formData.adminComment || ""}
          @input=${(e: Event) => this.handleInputChange("adminComment", (e.target as HTMLTextAreaElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 resize-none"
          placeholder="Comentariu (opțional)"
        ></textarea>
      </div>
    `;
  }

  private renderPublicDocumentForm(): TemplateResult {
    return html`
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Titlu *</label>
        <input
          type="text"
          required
          maxlength="200"
          minlength="1"
          .value=${this.formData.title || ""}
          @input=${(e: Event) => this.handleInputChange("title", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Introduceți titlul documentului"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Categorie *</label>
        <input
          type="text"
          required
          maxlength="50"
          minlength="1"
          pattern="[a-zA-Z0-9\\s\\-]+"
          .value=${this.formData.category || ""}
          @input=${(e: Event) => this.handleInputChange("category", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="Ex: Formulare, Cereri"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">URL Fișier *</label>
        <input
          type="url"
          required
          maxlength="500"
          .value=${this.formData.fileUrl || ""}
          @input=${(e: Event) => this.handleInputChange("fileUrl", (e.target as HTMLInputElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
          placeholder="https://example.com/document.pdf"
        />
      </div>
      ${this.formMode === "add" ? html`
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Încărcat de *</label>
          <input
            type="text"
            required
            maxlength="100"
            minlength="1"
            .value=${this.formData.uploadedBy || ""}
            @input=${(e: Event) => this.handleInputChange("uploadedBy", (e.target as HTMLInputElement).value)}
            class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
            placeholder="Numele persoanei"
          />
        </div>
      ` : nothing}
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Descriere</label>
        <textarea
          maxlength="1000"
          rows="3"
          .value=${this.formData.description || ""}
          @input=${(e: Event) => this.handleInputChange("description", (e.target as HTMLTextAreaElement).value)}
          class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 resize-none"
          placeholder="Descriere document (opțional)"
        ></textarea>
      </div>
    `;
  }

  private renderActionButtons(item: TabDataItem): TemplateResult {
    return html`
      <div class="flex gap-2 mt-3 pt-3 border-t border-slate-100">
        <button
          @click=${() => this.openEditForm(item)}
          class="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 rounded hover:bg-slate-200 cursor-pointer"
        >
          Editează
        </button>
        <button
          @click=${() => this.handleDelete(item._id)}
          class="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded hover:bg-red-100 cursor-pointer"
        >
          Șterge
        </button>
      </div>
    `;
  }

  private renderListItem(item: TabDataItem): TemplateResult {
    if ("title" in item && "content" in item && "author" in item) {
      const news = item as NewsItem;
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <h3 class="font-semibold text-slate-800">${news.title}</h3>
          <p class="text-slate-600 mt-1 text-sm">${news.content}</p>
          <p class="text-slate-400 text-xs mt-2">De: ${news.author} | ${new Date(news.createdAt).toLocaleDateString("ro-RO")}</p>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    if ("amount" in item && "dueDate" in item) {
      const tax = item as TaxItem;
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="font-semibold text-slate-800">${tax.title}</h3>
              <p class="text-slate-500 text-sm">Scadent: ${new Date(tax.dueDate).toLocaleDateString("ro-RO")}</p>
            </div>
            <div class="text-right">
              <p class="font-bold text-lg">${tax.amount} RON</p>
              <span class="text-xs px-2 py-1 rounded ${tax.status === "paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}">
                ${tax.status === "paid" ? "Plătit" : "În așteptare"}
              </span>
            </div>
          </div>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    if ("address" in item && "propertyType" in item) {
      const prop = item as PropertyItem;
      const typeLabels: Record<string, string> = { house: "Casă", land: "Teren", car: "Autovehicul" };
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-slate-800">${prop.address}</h3>
              ${prop.details ? html`<p class="text-slate-600 text-sm mt-1">${prop.details}</p>` : nothing}
            </div>
            <span class="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">${typeLabels[prop.propertyType] || prop.propertyType}</span>
          </div>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    if ("department" in item && "purpose" in item) {
      const apt = item as AppointmentItem;
      const statusLabels: Record<string, string> = { scheduled: "Programat", completed: "Finalizat", cancelled: "Anulat" };
      const statusColors: Record<string, string> = { scheduled: "bg-blue-100 text-blue-700", completed: "bg-green-100 text-green-700", cancelled: "bg-red-100 text-red-700" };
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-slate-800">${apt.department}</h3>
              <p class="text-slate-600 text-sm mt-1">${apt.purpose}</p>
              <p class="text-slate-400 text-xs mt-2">${new Date(apt.date).toLocaleDateString("ro-RO", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
            </div>
            <span class="text-xs px-2 py-1 rounded ${statusColors[apt.status] || "bg-slate-100 text-slate-600"}">${statusLabels[apt.status] || apt.status}</span>
          </div>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    if ("documentType" in item && "legalResponseDays" in item) {
      const req = item as RequestItem;
      const statusLabels: Record<string, string> = { pending: "În procesare", approved: "Aprobat", rejected: "Respins" };
      const statusColors: Record<string, string> = { pending: "bg-yellow-100 text-yellow-700", approved: "bg-green-100 text-green-700", rejected: "bg-red-100 text-red-700" };
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-slate-800">${req.documentType}</h3>
              ${req.adminComment ? html`<p class="text-slate-600 text-sm mt-1">${req.adminComment}</p>` : nothing}
              <p class="text-slate-400 text-xs mt-2">Depus: ${new Date(req.createdAt).toLocaleDateString("ro-RO")} | Răspuns în: ${req.legalResponseDays} zile</p>
            </div>
            <span class="text-xs px-2 py-1 rounded ${statusColors[req.status] || "bg-slate-100 text-slate-600"}">${statusLabels[req.status] || req.status}</span>
          </div>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    if ("fileUrl" in item && "category" in item) {
      const doc = item as PublicDocumentItem;
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-slate-800">${doc.title}</h3>
              ${doc.description ? html`<p class="text-slate-600 text-sm mt-1">${doc.description}</p>` : nothing}
            </div>
            <span class="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">${doc.category}</span>
          </div>
          ${this.renderActionButtons(item)}
        </li>
      `;
    }

    return html`<li class="bg-white rounded-lg border border-slate-200 p-4 text-slate-600">Element necunoscut</li>`;
  }

  private renderTabContent(): TemplateResult {
    const tab = TABS.find((t) => t.id === this.activeTab);
    
    if (!tab) return HOME_CONTENT;
    
    if (tab.id === "home") return HOME_CONTENT;
    
    if (tab.id === "date-personale") {
      return html`<p class="py-16 text-center text-xl text-slate-500">Această funcționalitate necesită autentificare.</p>`;
    }

    const addButton = html`
      <div class="mb-4">
        <button
          @click=${this.openAddForm}
          class="px-4 py-2.5 bg-slate-800 text-white rounded-lg hover:bg-slate-700 cursor-pointer font-medium flex items-center gap-2"
        >
          <span class="text-lg leading-none">+</span>
          Adaugă
        </button>
      </div>
    `;

    if (this.isLoading) {
      return html`
        ${addButton}
        <p class="py-16 text-center text-xl text-slate-500">Se încarcă...</p>
      `;
    }

    if (this.errorMessage) {
      return html`
        ${addButton}
        <p class="py-16 text-center text-xl text-red-500">${this.errorMessage}</p>
      `;
    }

    if (this.tabData.length === 0) {
      return html`
        ${addButton}
        <p class="py-16 text-center text-xl text-slate-500">Nu există date disponibile.</p>
      `;
    }

    return html`
      ${addButton}
      <ul class="space-y-3 max-w-3xl">
        ${repeat(this.tabData, (item) => item._id, (item) => this.renderListItem(item))}
      </ul>
    `;
  }

  render() {
    return html`
      <div class="min-h-screen bg-slate-50">
        <header class="bg-white border-b border-slate-200 shadow-sm">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Primaria Miercurea Sibiului
            </h1>
          </div>
          <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ul class="flex flex-wrap gap-1 border-t border-slate-100 pt-1">
              ${repeat(
                TABS,
                (tab) => tab.id,
                (tab) => html`
                  <li>
                    <button
                      @click=${() => this.handleTabClick(tab.id)}
                      class="px-3 py-2.5 text-sm font-medium rounded-t-md transition-colors cursor-pointer
                        ${this.activeTab === tab.id
                          ? "bg-slate-800 text-white"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}"
                    >
                      ${tab.label}
                    </button>
                  </li>
                `
              )}
            </ul>
          </nav>
        </header>

        <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          ${this.renderTabContent()}
        </main>

        ${this.formMode !== "none" ? this.renderForm() : nothing}
      </div>
    `;
  }
}

customElements.define("pmsb-home", PmsbHome);
