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
    const tab = TABS.find((t) => t.id === tabId);
    if (tab && !tab.isStatic) {
      this.fetchTabData(tabId);
    }
  }

  private renderListItem(item: TabDataItem): TemplateResult {
    if ("title" in item && "content" in item && "author" in item) {
      const news = item as NewsItem;
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4">
          <h3 class="font-semibold text-slate-800">${news.title}</h3>
          <p class="text-slate-600 mt-1 text-sm">${news.content}</p>
          <p class="text-slate-400 text-xs mt-2">De: ${news.author} | ${new Date(news.createdAt).toLocaleDateString("ro-RO")}</p>
        </li>
      `;
    }

    if ("amount" in item && "dueDate" in item) {
      const tax = item as TaxItem;
      return html`
        <li class="bg-white rounded-lg border border-slate-200 p-4 flex justify-between items-center">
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

    if (this.isLoading) {
      return html`<p class="py-16 text-center text-xl text-slate-500">Se încarcă...</p>`;
    }

    if (this.errorMessage) {
      return html`<p class="py-16 text-center text-xl text-red-500">${this.errorMessage}</p>`;
    }

    if (this.tabData.length === 0) {
      return html`<p class="py-16 text-center text-xl text-slate-500">Nu există date disponibile.</p>`;
    }

    return html`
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
      </div>
    `;
  }
}

customElements.define("pmsb-home", PmsbHome);
