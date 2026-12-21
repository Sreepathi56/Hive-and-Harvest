import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { api } from "./lib/api";
import type { AuthUser } from "./lib/api";
import { estimateContract } from "./lib/agronomy";
import { geoJsonAreaHectares } from "./lib/geo";
import type {
  ContractRequest,
  CropType,
  DashboardData,
  HiveStatus,
  OperationsDashboard,
  Orchard,
  PeiResponse,
  SlaGrade,
  SprayEvent,
  ToxicityClass,
} from "./types";

type View = "overview" | "orchards" | "contracts" | "sprays" | "operations";
type IconName =
  | "grid"
  | "hive"
  | "map"
  | "spray"
  | "contract"
  | "plus"
  | "arrow"
  | "pin"
  | "chevron"
  | "close"
  | "leaf"
  | "shield"
  | "wind"
  | "sun"
  | "thermometer"
  | "weight"
  | "bee"
  | "clock"
  | "check"
  | "alert"
  | "upload"
  | "refresh"
  | "truck"
  | "eye"
  | "eyeOff";

const cropName: Record<CropType, string> = {
  APPLE: "Apple",
  ALMOND: "Almond",
  MUSTARD: "Mustard",
};

function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    hive: <><path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6Z" /><path d="M9 10h6M9 14h6" /></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15m6-12v15" /></>,
    spray: <><path d="M4 20h12M6 20v-5h8v5M7 15v-4h6v4M10 11V7m0 0H7l-2-2m5 2h3l2-2" /><path d="M16 8h3m-1-2v4" /></>,
    contract: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5m-9 4h5m-5 4h5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    leaf: <><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-7 10-16Z" /><path d="M5 20c3-5 7-8 12-11" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h6a2 2 0 1 1-2 2" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    thermometer: <><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z" /><path d="M12 12v5" /></>,
    weight: <><path d="M5 8h14l2 13H3L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0m-3 4v3" /></>,
    bee: <><ellipse cx="12" cy="13" rx="5" ry="3.5" /><path d="M9 10.1 8 7m7 3.1L16 7m-8 9-2 2m10-2 2 2M9 11v4m3-5v6m3-5v4" /><circle cx="7" cy="6" r="2" /><circle cx="17" cy="6" r="2" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    alert: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4-.1Z" /><path d="M12 9v4m0 4h.01" /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.6-2L20 12M4 12l2.9 5a7 7 0 0 0 11.6-2" /></>,
    truck: <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7" /><circle cx="7.5" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></>,
    eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a14 14 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.5 10.5 0 0 0 3-.4" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [authView, setAuthView] = useState<"landing" | "auth">("landing");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [view, setView] = useState<View>("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isContractOpen, setIsContractOpen] = useState(false);
  const [sprayOrchardId, setSprayOrchardId] = useState<string | null>(null);
  const [selectedOrchard, setSelectedOrchard] = useState<Orchard | null>(null);
  const [toast, setToast] = useState("");
  const [operationsData, setOperationsData] = useState<OperationsDashboard | null>(null);
  const [operationsLoading, setOperationsLoading] = useState(false);
  const [operationsError, setOperationsError] = useState("");
  const [operationsRefreshKey, setOperationsRefreshKey] = useState(0);

  useEffect(() => {
    const token = window.localStorage.getItem("hive-auth-token");
    if (!token) {
      setIsCheckingSession(false);
      return;
    }
    api.session()
      .then((response) => setAuthUser(response.user))
      .catch(() => window.localStorage.removeItem("hive-auth-token"))
      .finally(() => setIsCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    setIsLoading(true);
    api.dashboard()
      .then((response) => {
        if (active) {
          setData(response);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load the Grower Portal.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey, authUser]);

  useEffect(() => {
    if (view !== "operations" || !authUser) return;
    let active = true;
    setOperationsLoading(true);
    api.operations()
      .then((response) => {
        if (active) {
          setOperationsData(response);
          setOperationsError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setOperationsError(error instanceof Error ? error.message : "Could not load operations data.");
        }
      })
      .finally(() => {
        if (active) setOperationsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view, operationsRefreshKey, authUser]);

  const sprays = data?.sprays ?? [];
  const orchards = data?.orchards ?? [];

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 5000);
  }

  async function createContract(input: ContractRequest) {
    const result = await api.createContract(input);
    setIsContractOpen(false);
    setView("contracts");
    setRefreshKey((current) => current + 1);
    showToast(
      `${result.contract.orchardName}: ${result.recommendation.recommendedHives} hives recommended. Illustrative quote ready.`,
    );
  }

  async function createSpray(
    orchardId: string,
    input: {
      chemicalName: string;
      activeIngredient: string;
      toxicityClass: ToxicityClass;
      scheduledStart: string;
      scheduledEnd: string;
    },
  ) {
    const result = await api.createSpray(orchardId, input);
    setSprayOrchardId(null);
    setView("sprays");
    setRefreshKey((current) => current + 1);
    showToast(
      result.noticeWarning
        ? `Spray saved. ${result.noticeWarning}`
        : "Spray plan saved. Notification delivery is simulated in this MVP.",
    );
  }

  async function updateHive(id: string, input: { status: HiveStatus; orchardId: string | null }) {
    await api.updateHive(id, input);
    setOperationsRefreshKey((current) => current + 1);
    showToast("Hive inventory updated.");
  }

  async function acknowledgeAlert(id: string) {
    await api.acknowledgeAlert(id);
    setOperationsRefreshKey((current) => current + 1);
    showToast("Security alert acknowledged.");
  }

  async function handleLogin(email: string, password: string) {
    const response = await api.login(email, password);
    window.localStorage.setItem("hive-auth-token", response.token);
    setAuthUser(response.user);
  }

  async function handleSignup(name: string, email: string, password: string) {
    const response = await api.signup(name, email, password);
    window.localStorage.setItem("hive-auth-token", response.token);
    setAuthUser(response.user);
  }

  async function handleLogout() {
    await api.logout().catch(() => undefined);
    window.localStorage.removeItem("hive-auth-token");
    setAuthUser(null);
  }

  const navigation: { id: View; label: string; icon: IconName }[] = [
    { id: "overview", label: "Overview", icon: "grid" },
    { id: "orchards", label: "Orchards", icon: "map" },
    { id: "contracts", label: "Contracts & quotes", icon: "contract" },
    { id: "sprays", label: "Spray calendar", icon: "spray" },
    { id: "operations", label: "Operations", icon: "hive" },
  ];

  if (isCheckingSession) {
    return <div className="app-loading"><span className="loader" /> Checking your session</div>;
  }

  if (!authUser) {
    if (authView === "auth") {
      return (
        <LoginPage
          initialMode={authMode}
          onBack={() => setAuthView("landing")}
          onLogin={handleLogin}
          onSignup={handleSignup}
        />
      );
    }
    return (
      <LandingPage
        onSignIn={() => {
          setAuthMode("signin");
          setAuthView("auth");
        }}
        onSignUp={() => {
          setAuthMode("signup");
          setAuthView("auth");
        }}
      />
    );
  }

  if (isLoading && !data) {
    return <div className="app-loading"><span className="loader" /> Loading Grower Portal</div>;
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <a className="portal-brand" href="#" onClick={(event) => { event.preventDefault(); setView("overview"); }}>
          <span className="brand-mark"><Icon name="hive" size={23} /></span>
          <span>hive<span className="brand-amp">&amp;</span>harvest</span>
        </a>
        <div className="workspace-label">{view === "operations" ? "OPERATIONS WORKSPACE" : "GROWER WORKSPACE"}</div>
        <nav className="portal-nav" aria-label="Grower portal navigation">
          {navigation.map((item) => (
            <button
              aria-current={view === item.id ? "page" : undefined}
              className={`portal-nav-link ${view === item.id ? "is-active" : ""}`}
              key={item.id}
              onClick={() => setView(item.id)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.id === "sprays" && sprays.some((spray) => spray.status === "REVIEW_REQUIRED") && (
                <span className="nav-alert" aria-label="Review needed">!</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="season-note">
            <span className="season-note-icon"><Icon name="leaf" size={17} /></span>
            <div><strong>Pollination season</strong><span>Grower &amp; operations demo</span></div>
          </div>
          <div className="sidebar-profile">
            <div className="profile-avatar">JM</div>
            <div><strong>{authUser.name}</strong><span>{authUser.role}</span></div>
            <button className="profile-logout" type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out">
              <Icon name="close" size={14} />
            </button>
          </div>
        </div>
      </aside>

      <main className="portal-main">
        <header className="portal-topbar">
          <div className="breadcrumbs"><span>Grower workspace</span><Icon name="chevron" size={14} /><strong>{navigation.find((item) => item.id === view)?.label}</strong></div>
          <div className="topbar-right">
            <span className="sample-badge"><span /> SIMULATED TELEMETRY</span>
            <button className="icon-button" aria-label="Refresh dashboard data" onClick={() => setRefreshKey((current) => current + 1)}><Icon name="refresh" size={17} /></button>
          </div>
        </header>

        <div className="portal-content">
          {loadError && <div className="error-banner" role="alert"><Icon name="alert" /><span><strong>Couldn’t load portal data.</strong> {loadError}</span><button className="button button-outline" onClick={() => setRefreshKey((current) => current + 1)}>Retry</button></div>}
          {toast && <div className="toast" role="status">{toast}<button aria-label="Dismiss message" onClick={() => setToast("")}><Icon name="close" size={15} /></button></div>}

          {data && view === "overview" && (
            <DashboardPage
              data={data}
              onBook={() => setIsContractOpen(true)}
              onSelect={(orchard) => setSelectedOrchard(orchard)}
              onSpray={(orchardId) => setSprayOrchardId(orchardId)}
              onNavigate={setView}
            />
          )}
          {data && view === "orchards" && (
            <OrchardsPage
              orchards={orchards}
              onBook={() => setIsContractOpen(true)}
              onSelect={(orchard) => setSelectedOrchard(orchard)}
              onSpray={(orchardId) => setSprayOrchardId(orchardId)}
            />
          )}
          {data && view === "contracts" && <ContractsPage contracts={data.contracts} onBook={() => setIsContractOpen(true)} />}
          {data && view === "sprays" && <SpraysPage sprays={sprays} orchards={orchards} onCreate={(orchardId) => setSprayOrchardId(orchardId)} />}
          {view === "operations" && (
            <OperationsPage
              data={operationsData}
              orchards={orchards}
              isLoading={operationsLoading}
              error={operationsError}
              onRefresh={() => setOperationsRefreshKey((current) => current + 1)}
              onUpdateHive={updateHive}
              onAcknowledgeAlert={acknowledgeAlert}
            />
          )}
        </div>
      </main>

      {isContractOpen && <ContractWizard onClose={() => setIsContractOpen(false)} onCreate={createContract} />}
      {sprayOrchardId && data && (
        <SprayForm
          orchards={orchards}
          initialOrchardId={sprayOrchardId}
          onClose={() => setSprayOrchardId(null)}
          onCreate={createSpray}
        />
      )}
      {selectedOrchard && (
        <OrchardDetails orchard={selectedOrchard} onClose={() => setSelectedOrchard(null)} />
      )}
    </div>
  );
}

function LandingPage({
  onSignIn,
  onSignUp,
}: {
  onSignIn: () => void;
  onSignUp: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="marketing-page">
      <header className="marketing-header">
        <button className="marketing-brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span className="marketing-brand-mark">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>HIVE &amp; HARVEST</span>
        </button>
        <nav className={`marketing-nav ${menuOpen ? "is-open" : ""}`} aria-label="Primary navigation">
          <a href="#orchards" onClick={() => setMenuOpen(false)}>Orchards</a>
          <a href="#plans" onClick={() => setMenuOpen(false)}>Plans</a>
          <a href="#help" onClick={() => setMenuOpen(false)}>Help</a>
          <button type="button" onClick={onSignIn}>Sign in</button>
          <button type="button" onClick={onSignUp}>Sign up</button>
          <button className="marketing-menu" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <span />
            <span />
            <span />
          </button>
        </nav>
      </header>

      <section className="marketing-hero">
        <div className="marketing-hero-copy">
          <div className="marketing-kicker">
            <Icon name="leaf" size={18} />
            <span>POLLINATION, IN FOCUS</span>
          </div>
          <h1>
            Healthier Orchards,
            <br />
            Supported by
            <br />
            <em>Living Systems.</em>
          </h1>
          <p>
            Coordinate hive coverage, monitor pollination efficacy, and
            plan spray windows with clear data for growers and operations teams.
          </p>
          <div className="marketing-actions">
            <button className="marketing-primary" type="button" onClick={onSignUp}>
              Start a pollination plan
              <Icon name="arrow" size={18} />
            </button>
            <a className="marketing-secondary" href="#orchards">
              Explore orchard coverage
              <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className="marketing-benefits" aria-label="Product benefits">
            <div>
              <Icon name="wind" size={30} />
              <strong>Efficient Coverage</strong>
            </div>
            <div>
              <Icon name="shield" size={30} />
              <strong>Secure Operations</strong>
            </div>
            <div>
              <Icon name="hive" size={30} />
              <strong>Clear Hive Insights</strong>
            </div>
          </div>
        </div>
        <div className="marketing-visual" aria-label="Pollination coverage illustration">
          <div className="orchard-orb" />
          <div className="orchard-hive-card">
            <span className="orchard-hive-icon"><Icon name="hive" size={64} /></span>
            <span className="orchard-card-label">SAMPLE GRADE-A SLA</span>
            <strong>95%</strong>
            <span className="orchard-card-status"><i /> 57 of 60 deployed hives</span>
          </div>
          <div className="orchard-zone orchard-zone-one"><Icon name="leaf" size={18} /><span>Apple</span></div>
          <div className="orchard-zone orchard-zone-two"><Icon name="leaf" size={18} /><span>Almond</span></div>
          <div className="orchard-zone orchard-zone-three"><Icon name="leaf" size={18} /><span>Mustard</span></div>
        </div>
      </section>

      <section className="marketing-proof" aria-label="Platform highlights">
        <p>Current sample workspace — demonstration data, not live customer data</p>
        <div>
          <span><strong>68</strong> demo fleet hives</span>
          <span><strong>3</strong> sample orchards</span>
          <span><strong>3</strong> supported crop types</span>
          <span><strong>7 days</strong> dashboard PEI trend</span>
        </div>
      </section>

      <section className="marketing-feature-section" id="orchards">
        <div className="marketing-section-heading">
          <p className="marketing-eyebrow">WHAT YOUR WORKSPACE INCLUDES</p>
          <h2>Useful tools for a real pollination season</h2>
          <p>See exactly what is available today. The sample figures above come from seeded demo records; customer workspaces use the records they create.</p>
        </div>
        <div className="marketing-feature-grid">
          <article>
            <span className="marketing-feature-icon"><Icon name="map" size={24} /></span>
            <h3>Orchard planning</h3>
            <p>Review crop blocks, calculate coverage, and estimate colony requirements for Apple, Almond, and Mustard.</p>
            <a href="#plans">See crop recommendations <Icon name="arrow" size={14} /></a>
          </article>
          <article>
            <span className="marketing-feature-icon"><Icon name="hive" size={24} /></span>
            <h3>Hive operations</h3>
            <p>Track deployment, inventory status, gateways, migrations, and field alerts.</p>
            <a href="#how-it-works">How operations work <Icon name="arrow" size={14} /></a>
          </article>
          <article>
            <span className="marketing-feature-icon"><Icon name="spray" size={24} /></span>
            <h3>Spray coordination</h3>
            <p>Record spray windows and flag unknown or higher-risk classifications for manual review.</p>
            <a href="#help">Spray safety limits <Icon name="arrow" size={14} /></a>
          </article>
        </div>
      </section>

      <section className="marketing-plan-section" id="plans">
        <div className="marketing-section-heading">
          <p className="marketing-eyebrow">CROP HIVE ESTIMATES</p>
          <h2>Recommendations are based on your orchard</h2>
          <p>These are the current baseline rules used for estimates—not a guaranteed service quote or a substitute for local agronomic advice.</p>
        </div>
        <div className="marketing-crop-grid">
          <article><span>APPLE</span><strong>4 hives / ha</strong><p>150 m cluster spacing</p></article>
          <article><span>ALMOND</span><strong>6 hives / ha</strong><p>150 m cluster spacing</p></article>
          <article><span>MUSTARD</span><strong>3 hives / ha</strong><p>300 m cluster spacing</p></article>
        </div>
        <div className="marketing-plan-note">
          Estimate = area × crop baseline × applicable field-condition factors, rounded up. Low cultivar ratio applies ×1.25; competing flora applies ×1.15. Grade-B is currently available for mustard only.
          <strong> Seasonal pricing is not configured in this MVP; no price is quoted here.</strong>
        </div>
        <button className="marketing-plan-action" type="button" onClick={onSignUp}>Create an account to build an estimate <Icon name="arrow" size={15} /></button>
      </section>

      <section className="marketing-process" id="how-it-works">
        <div className="marketing-section-heading">
          <p className="marketing-eyebrow">HOW IT WORKS</p>
          <h2>From orchard details to a working plan</h2>
        </div>
        <div className="marketing-process-grid">
          <div><span>01</span><h3>Add your orchard</h3><p>Enter crop type, location, area, bloom dates, and field conditions.</p></div>
          <div><span>02</span><h3>Build the plan</h3><p>Generate hive recommendations and coordinate the service schedule.</p></div>
          <div><span>03</span><h3>Monitor the season</h3><p>Review efficacy, fleet status, and spray reviews throughout bloom.</p></div>
        </div>
      </section>

      <section className="marketing-cta">
        <div>
          <p className="marketing-eyebrow">GET STARTED</p>
          <h2>Give every orchard the coverage it needs.</h2>
        </div>
        <button type="button" onClick={onSignUp}>Create an account <Icon name="arrow" size={16} /></button>
      </section>

      <section className="marketing-faq" id="help">
        <div>
          <p className="marketing-eyebrow">HELP CENTER</p>
          <h2>Frequently asked questions</h2>
          <p>Need more help? Email the project support contact or return here to review product limits.</p>
          <a href="mailto:support@hiveandharvest.com?subject=Hive%20%26%20Harvest%20support">Contact support <Icon name="arrow" size={14} /></a>
          <small className="marketing-contact-note">Support email shown is a placeholder until your team provides its contact address.</small>
        </div>
        <div className="marketing-faq-list">
          <details>
            <summary>Who is Hive &amp; Harvest for?</summary>
            <p>Growers, beekeepers, orchard managers, and operations teams coordinating pollination services.</p>
          </details>
          <details>
            <summary>Can I create a pollination recommendation?</summary>
            <p>Yes. The platform calculates crop-specific hive recommendations from orchard area and service factors.</p>
          </details>
          <details>
            <summary>Does the app send real spray alerts?</summary>
            <p>This MVP records spray windows and marks unknown chemistry for review. It does not send live alerts or check authoritative toxicity registries. Verify product labels and local rules before applying.</p>
          </details>
          <details>
            <summary>How do I get account support?</summary>
            <p>Use the support email below or sign in to reach the operations workspace.</p>
          </details>
        </div>
      </section>

      <footer className="marketing-footer">
        <div className="marketing-footer-brand">
          <span className="marketing-brand-mark"><span /><span /><span /><span /></span>
          <strong>HIVE &amp; HARVEST</strong>
          <p>Pollination planning and operations for healthier orchards.</p>
        </div>
        <div className="marketing-footer-links">
          <div><strong>Product</strong><a href="#orchards">Features</a><a href="#how-it-works">How it works</a><a href="#plans">Crop estimates</a></div>
          <div><strong>Account</strong><button type="button" onClick={onSignIn}>Sign in</button><button type="button" onClick={onSignUp}>Create account</button><a href="#help">Help center</a></div>
          <div><strong>Contact</strong><a href="mailto:support@hiveandharvest.com">Support</a><a href="mailto:sales@hiveandharvest.com">Sales</a><a href="#help">FAQ</a></div>
        </div>
        <div className="marketing-footer-bottom">
          <span>&copy; 2026 Hive &amp; Harvest</span>
          <span>Privacy &nbsp; Terms &nbsp; Accessibility</span>
        </div>
      </footer>
    </main>
  );
}

function LoginPage({
  initialMode,
  onBack,
  onLogin,
  onSignup,
}: {
  initialMode: "signin" | "signup";
  onBack: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (name: string, email: string, password: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [email, setEmail] = useState(initialMode === "signin" ? "jordan@hiveandharvest.demo" : "");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (mode === "signup" && (password.length < 8 || !/\d/.test(password))) {
      setError("Use at least 8 characters and include at least one number.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      if (mode === "signup") {
        await onSignup(name, email, password);
      } else {
        await onLogin(email, password);
      }
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-card-top">
          <button className="login-back" type="button" onClick={onBack}>
            <Icon name="arrow" size={16} />
            Home
          </button>
          <div className="login-brand">
            <span className="brand-mark"><Icon name="hive" size={23} /></span>
            <span>HIVE &amp; HARVEST</span>
          </div>
        </div>
        <p className="eyebrow">GROWER &amp; OPERATIONS PORTAL</p>
        <h1 id="login-title">{mode === "signin" ? "Welcome back" : "Create an account"}</h1>
        <p className="login-description">
          {mode === "signin"
            ? "Sign in to review pollination coverage and operations."
            : "Sign up to access your grower workspace."}
        </p>
        <form className="login-form" onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Full name
              <input type="text" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </label>
          <label>
            {mode === "signup" ? "New password" : "Enter password"}
            <div className="password-input-wrap">
              <input
                type={passwordVisible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={mode === "signup" ? 8 : undefined}
                pattern={mode === "signup" ? ".*[0-9].*" : undefined}
                title={mode === "signup" ? "Use at least 8 characters and include at least one number." : undefined}
                placeholder={mode === "signup" ? "Create a new password" : "Enter your password"}
                required
              />
              <button
                className="password-visibility"
                type="button"
                onClick={() => setPasswordVisible((visible) => !visible)}
                aria-label={passwordVisible ? "Hide password" : "Show password"}
              >
                <Icon name={passwordVisible ? "eyeOff" : "eye"} size={16} />
                {passwordVisible ? "Hide" : "Show"}
              </button>
            </div>
            {mode === "signup" && (
              <span className="password-hint">At least 8 characters, including one number.</span>
            )}
          </label>
          {mode === "signup" && (
            <label>
              Confirm password
              <div className="password-input-wrap">
                <input
                  type={confirmPasswordVisible ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  required
                />
                <button
                  className="password-visibility"
                  type="button"
                  onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                  aria-label={confirmPasswordVisible ? "Hide confirm password" : "Show confirm password"}
                >
                  <Icon name={confirmPasswordVisible ? "eyeOff" : "eye"} size={16} />
                  {confirmPasswordVisible ? "Hide" : "Show"}
                </button>
              </div>
            </label>
          )}
          {error && <div className="login-error" role="alert">{error}</div>}
          <button className="button button-primary login-submit" type="submit" disabled={submitting}>
            {submitting
              ? (mode === "signin" ? "Signing in..." : "Creating account...")
              : (mode === "signin" ? "Sign in" : "Sign up")}
          </button>
        </form>
        <div className="login-switch">
          {mode === "signin" ? "New to Hive & Harvest?" : "Already have an account?"}
          <button type="button" onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError("");
            setPassword("");
            setConfirmPassword("");
            setPasswordVisible(false);
            setConfirmPasswordVisible(false);
            if (mode === "signin") setEmail("");
          }}>
            {mode === "signin" ? "Sign up" : "Sign in"}
          </button>
        </div>
        {mode === "signin" && (
          <p className="login-demo">Demo account: <strong>jordan@hiveandharvest.demo</strong> / <strong>demo123</strong></p>
        )}
      </section>
    </main>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action}
    </div>
  );
}

function DashboardPage({
  data,
  onBook,
  onSelect,
  onSpray,
  onNavigate,
}: {
  data: DashboardData;
  onBook: () => void;
  onSelect: (orchard: Orchard) => void;
  onSpray: (orchardId: string) => void;
  onNavigate: (view: View) => void;
}) {
  const averagePei = data.summary.meanPei;
  return (
    <>
      <PageHeading
        eyebrow={formatLongDate(new Date())}
        title="Pollination, in focus."
        description="A clear view of your orchard coverage, hive service levels, and spray plans."
        action={<button className="button button-primary" onClick={onBook}><Icon name="plus" size={17} /> New pollination quote</button>}
      />
      <div className="demo-notice"><span className="demo-notice-icon"><Icon name="alert" size={17} /></span><span><strong>Demo data.</strong> Sensor readings and alerts are simulated; no physical hives, live weather, SMS, or toxicity registry is connected.</span></div>
      <section className="metric-grid" aria-label="Pollination key performance indicators">
        <MetricCard label="Active hives" value={data.summary.activeHives.toLocaleString()} note={`${data.orchards.length} contracted orchard blocks`} icon="hive" tone="green" />
        <MetricCard label="Grade-A SLA compliance" value={`${data.summary.slaCompliancePercent}%`} note={`${data.summary.gradeAHives} colonies currently grade-ready`} icon="shield" tone="blue" />
        <MetricCard label="Average PEI" value={String(averagePei)} note={averagePei >= 80 ? "On track for target bloom coverage" : "Review low-scoring orchard zones"} icon="leaf" tone="gold" />
        <MetricCard label="Verified flight hours" value={data.summary.flightHours7d.toLocaleString()} note="Aggregated over the last 7 days" icon="wind" tone="rose" />
      </section>

      <section className="overview-grid">
        <article className="surface panel pei-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">POLLINATION EFFICACY INDEX</span><h2>Performance across your orchards</h2><p>Weighted daily score based on flight, mass, brood temperature, and weather utilization.</p></div>
            <span className={`score-chip ${averagePei >= 80 ? "score-good" : "score-warn"}`}>{averagePei}<small>/100</small></span>
          </div>
          <PeiChart readings={data.peiTrend} />
          <div className="pei-legend"><span><i className="legend-dot green-dot" /> Strong ≥ 80</span><span><i className="legend-dot amber-dot" /> Monitor 60–79</span><span><i className="legend-dot red-dot" /> Action &lt; 60</span></div>
        </article>
        <article className="surface panel coverage-panel">
          <div className="panel-heading compact-heading"><div><span className="eyebrow">LIVE SLA SNAPSHOT</span><h2>Coverage at a glance</h2><p>Grade-A hives across active contracts</p></div><span className="coverage-icon"><Icon name="shield" /></span></div>
          <div className="sla-number">{data.summary.gradeAHives}<span> / {data.summary.activeHives}</span></div>
          <div className="progress-track"><span style={{ width: `${data.summary.slaCompliancePercent}%` }} /></div>
          <div className="sla-foot"><span>{data.summary.slaCompliancePercent}% meeting grade target</span><span>Target ≥ 96%</span></div>
          <div className="sla-callout"><Icon name={data.summary.slaCompliancePercent >= 96 ? "check" : "alert"} size={16} /><span>{data.summary.slaCompliancePercent >= 96 ? "Fleet is within the Grade-A service target." : "A few colonies need a beekeeper review to reach the 96% SLA target."}</span></div>
          <button className="text-button" onClick={() => onNavigate("orchards")}>Review orchard coverage <Icon name="arrow" size={15} /></button>
        </article>
      </section>

      <section className="surface panel orchard-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">YOUR CONTRACTED BLOCKS</span><h2>Orchard performance</h2><p>Latest simulated telemetry summary by crop block.</p></div>
          <button className="text-button" onClick={() => onNavigate("orchards")}>All orchards <Icon name="arrow" size={15} /></button>
        </div>
        <OrchardTable orchards={data.orchards} onSelect={onSelect} onSpray={onSpray} compact />
      </section>

      <div className="bottom-grid">
        <section className="surface panel upcoming-panel">
          <div className="panel-heading"><div><span className="eyebrow">SPRAY COORDINATION</span><h2>Upcoming field activity</h2><p>Planned applications and bee-safety reviews.</p></div><button className="icon-button" aria-label="Open spray calendar" onClick={() => onNavigate("sprays")}><Icon name="arrow" /></button></div>
          <SprayList sprays={data.sprays.slice(0, 3)} />
        </section>
        <section className="quote-card">
          <div className="quote-card-art"><span className="quote-sun" /><span className="quote-hill hill-back" /><span className="quote-hill hill-front" /><span className="quote-bee">✳</span></div>
          <div className="quote-card-copy"><span className="eyebrow">PLAN YOUR NEXT BLOOM</span><h2>Right hives.<br />Right when it matters.</h2><p>Get a crop-specific hive recommendation and seasonal service quote.</p><button className="button button-light" onClick={onBook}>Build a pollination plan <Icon name="arrow" size={15} /></button></div>
        </section>
      </div>
      <footer className="page-footer"><span>Hive &amp; Harvest Grower Portal</span><span>PRD MVP <i /> Simulated sensor and spray data</span></footer>
    </>
  );
}

function MetricCard({
  label,
  value,
  note,
  icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: IconName;
  tone: string;
}) {
  return (
    <article className="metric-card surface">
      <span className={`metric-icon ${tone}`}><Icon name={icon} size={18} /></span>
      <p className="metric-label">{label}</p>
      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

function PeiChart({ readings }: { readings: DashboardData["peiTrend"] }) {
  const points = readings.map((reading, index) => {
    const x = readings.length > 1 ? 28 + (index * 450) / (readings.length - 1) : 253;
    return `${x},${116 - reading.score * 0.88}`;
  }).join(" ");
  return (
    <div className="chart-wrap">
      <svg aria-label="Simulated pollination efficacy trend over seven days" className="pei-chart" role="img" viewBox="0 0 490 150">
        <defs><linearGradient id="pei-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#578764" stopOpacity=".2" /><stop offset="100%" stopColor="#578764" stopOpacity="0" /></linearGradient></defs>
        {[30, 70, 110].map((y) => <line key={y} x1="25" x2="478" y1={y} y2={y} stroke="#edf0eb" strokeDasharray={y === 70 ? "0" : "4 5"} />)}
        <polygon points={`28,132 ${points} 478,132`} fill="url(#pei-fill)" />
        <polyline points={points} fill="none" stroke="#568365" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {readings.map((reading, index) => {
          const x = readings.length > 1 ? 28 + (index * 450) / (readings.length - 1) : 253;
          return <circle key={reading.date} cx={x} cy={116 - reading.score * 0.88} r="3.5" fill="#fff" stroke="#568365" strokeWidth="2" />;
        })}
        {readings.map((reading, index) => {
          const x = readings.length > 1 ? 28 + (index * 450) / (readings.length - 1) : 253;
          return <text key={reading.date} x={x} y="148" textAnchor="middle" fill="#96a096" fontSize="8">{formatShortDate(reading.date)}</text>;
        })}
      </svg>
      <div className="chart-summary"><span><strong>{readings[0]?.score ?? 0}</strong> starting score</span><span><Icon name="arrow" size={13} /> {readings.at(-1)?.score ?? 0} latest</span></div>
    </div>
  );
}

function OrchardTable({
  orchards,
  onSelect,
  onSpray,
  compact = false,
}: {
  orchards: DashboardData["orchards"];
  onSelect: (orchard: Orchard) => void;
  onSpray: (orchardId: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={`orchard-table ${compact ? "compact-table" : ""}`}>
      <div className="table-header"><span>ORCHARD / BLOCK</span><span>CROP</span><span>AREA</span><span>ACTIVE HIVES</span><span>PEI</span><span>SERVICE LEVEL</span><span /></div>
      {orchards.map((orchard, index) => (
        <div className="table-row" key={orchard.id}>
          <button className="orchard-name-cell" onClick={() => onSelect(orchard)}>
            <span className={`orchard-initials orchard-tone-${index % 3}`}>{orchard.name.slice(0, 1)}</span>
            <span><strong>{orchard.name}</strong><small><Icon name="pin" size={12} />{orchard.location}</small></span>
          </button>
          <span className={`crop-pill crop-${orchard.cropType.toLowerCase()}`}>{cropName[orchard.cropType]}</span>
          <span className="table-plain">{orchard.areaHectares.toFixed(1)} ha</span>
          <span className="table-hives"><Icon name="hive" size={15} />{orchard.activeHives}<small>{orchard.gradeAHives} Grade-A</small></span>
          <span className={`pei-score ${scoreTone(orchard.pei ?? 0)}`}>{orchard.pei ?? "—"}<small>/100</small></span>
          <SlaBadge good={orchard.activeHives > 0 && orchard.gradeAHives / orchard.activeHives >= 0.96} />
          <div className="row-actions">
            <button className="icon-button" aria-label={`Add spray plan for ${orchard.name}`} title="Plan spray event" onClick={() => onSpray(orchard.id)}><Icon name="spray" size={16} /></button>
            <button className="icon-button" aria-label={`View ${orchard.name} details`} onClick={() => onSelect(orchard)}><Icon name="chevron" size={16} /></button>
          </div>
        </div>
      ))}
      {!orchards.length && <div className="empty-table">No orchards match this filter.</div>}
    </div>
  );
}

function SlaBadge({ good }: { good: boolean }) {
  return <span className={`sla-badge ${good ? "sla-good" : "sla-warn"}`}><i />{good ? "Grade-A ready" : "Review needed"}</span>;
}

function OrchardsPage({
  orchards,
  onBook,
  onSelect,
  onSpray,
}: {
  orchards: DashboardData["orchards"];
  onBook: () => void;
  onSelect: (orchard: Orchard) => void;
  onSpray: (orchardId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [crop, setCrop] = useState("ALL");
  const filtered = orchards.filter((orchard) => {
    const matchesSearch = `${orchard.name} ${orchard.location}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (crop === "ALL" || orchard.cropType === crop);
  });
  return (
    <>
      <PageHeading eyebrow="GROWER FIELD NETWORK" title="Orchards & coverage" description="Review contracted blocks, hive activity, and pollination performance." action={<button className="button button-primary" onClick={onBook}><Icon name="plus" size={17} /> New pollination quote</button>} />
      <section className="surface panel orchard-list-panel">
        <div className="list-toolbar"><div><h2>{filtered.length} orchard blocks</h2><p>Coverage and service-level status from the latest demo telemetry.</p></div><div className="table-filters"><label className="search-field"><span>⌕</span><input aria-label="Search orchards" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search blocks" /></label><select aria-label="Filter by crop" value={crop} onChange={(event) => setCrop(event.target.value)}><option value="ALL">All crops</option><option value="APPLE">Apple</option><option value="ALMOND">Almond</option><option value="MUSTARD">Mustard</option></select></div></div>
        <OrchardTable orchards={filtered} onSelect={onSelect} onSpray={onSpray} />
      </section>
      <div className="info-strip"><span className="info-strip-icon"><Icon name="map" size={17} /></span><span><strong>PRD density ranges:</strong> Almond 5–8, apple 3–5, and mustard 2–4 colonies per hectare. Quote recommendations use a midpoint baseline, adjusted for orchard conditions.</span></div>
    </>
  );
}

function ContractsPage({ contracts, onBook }: { contracts: DashboardData["contracts"]; onBook: () => void }) {
  return (
    <>
      <PageHeading eyebrow="SEASONAL POLLINATION-AS-A-SERVICE" title="Contracts & quotes" description="Create crop-specific hive plans and review your active service commitments." action={<button className="button button-primary" onClick={onBook}><Icon name="plus" size={17} /> Build a quote</button>} />
      <section className="contract-summary-grid">
        <div className="surface contract-summary"><span>Active contracts</span><strong>{contracts.filter((contract) => contract.status === "ACTIVE").length}</strong><small>Across apple, almond, and mustard blocks</small></div>
        <div className="surface contract-summary"><span>Pending quotes</span><strong>{contracts.filter((contract) => contract.status === "QUOTE_READY").length}</strong><small>Ready for grower review</small></div>
        <div className="surface contract-summary"><span>Reserved hive capacity</span><strong>{contracts.reduce((total, contract) => total + contract.contractedHives, 0)}</strong><small>Hives contracted or requested</small></div>
      </section>
      <section className="surface panel contracts-panel">
        <div className="panel-heading"><div><span className="eyebrow">SERVICE AGREEMENTS</span><h2>Pollination contracts</h2><p>Hive count is calculated from crop density and orchard conditions.</p></div></div>
        <div className="contract-list">
          {contracts.map((contract) => (
            <article className="contract-row" key={contract.id}>
              <span className={`contract-crop-icon crop-${contract.cropType.toLowerCase()}`}><Icon name={contract.cropType === "MUSTARD" ? "leaf" : "hive"} size={18} /></span>
              <div className="contract-main"><strong>{contract.orchardName}</strong><span>{cropName[contract.cropType]} · {contract.areaHectares.toFixed(2)} hectares · {contract.slaGrade.replace("_", " ")}</span></div>
              <div className="contract-period"><span>Bloom window</span><strong>{formatShortDate(contract.bloomStartDate)} – {formatShortDate(contract.bloomEndDate)}</strong></div>
              <div className="contract-hive-count"><strong>{contract.contractedHives}</strong><span>hives</span></div>
              <div className="contract-quote"><span>{contract.status === "ACTIVE" ? "Seasonal service" : "Commercial pricing"}</span><strong>Rate card pending</strong></div>
              <span className={`contract-status ${contract.status === "ACTIVE" ? "status-active" : "status-quote"}`}>{contract.status === "ACTIVE" ? "Active" : "Quote ready"}</span>
            </article>
          ))}
          {!contracts.length && <div className="empty-table">No contracts yet. Create a quote to get started.</div>}
        </div>
        <p className="rate-card-note"><Icon name="alert" size={15} /> The PRD leaves seasonal pricing and deposits open. This prototype does not invent fees; configure the approved rate card before issuing a commercial quote.</p>
      </section>
    </>
  );
}

function SpraysPage({
  sprays,
  orchards,
  onCreate,
}: {
  sprays: SprayEvent[];
  orchards: DashboardData["orchards"];
  onCreate: (orchardId: string) => void;
}) {
  const [filter, setFilter] = useState("ALL");
  const visible = sprays.filter((spray) => filter === "ALL" || spray.status === filter);
  return (
    <>
      <PageHeading eyebrow="POLLINATOR-SAFE FIELD OPERATIONS" title="Spray calendar" description="Coordinate application windows with your beekeeper and flag pollinator risk early." action={<button className="button button-primary" onClick={() => onCreate(orchards[0]?.id ?? "")} disabled={orchards.length === 0}><Icon name="plus" size={17} /> Plan spray event</button>} />
      <div className="spray-warning"><span className="warning-icon"><Icon name="shield" size={19} /></span><span><strong>Protect the bloom.</strong> Submit spray plans at least 24 hours ahead. Always confirm toxicity and re-entry requirements against the applicable local product label and registry.</span></div>
      <section className="surface panel spray-panel">
        <div className="list-toolbar"><div><h2>Application plans</h2><p>{sprays.length} events recorded across your contracted blocks.</p></div><select aria-label="Filter spray events" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">All events</option><option value="REVIEW_REQUIRED">Review required</option><option value="ALERT_QUEUED">Alert queued</option><option value="SCHEDULED">Scheduled</option></select></div>
        <SprayList sprays={visible} expanded />
        {!visible.length && <div className="empty-table">No spray events in this view.</div>}
      </section>
      <div className="info-strip"><span className="info-strip-icon"><Icon name="alert" size={17} /></span><span><strong>Notification integration is simulated.</strong> SMS, WhatsApp, and push delivery require configured provider credentials and an approved toxicity registry. Low-flight timing is typically post-sunset to pre-dawn and must be confirmed by local flight-counter readings.</span></div>
    </>
  );
}

function SprayList({ sprays, expanded = false }: { sprays: SprayEvent[]; expanded?: boolean }) {
  return (
    <div className={`spray-list ${expanded ? "spray-list-expanded" : ""}`}>
      {sprays.map((spray) => (
        <article className="spray-row" key={spray.id}>
          <span className={`spray-status-icon toxicity-${spray.toxicityClass.toLowerCase()}`}><Icon name={spray.toxicityClass === "LOW" ? "check" : "alert"} size={17} /></span>
          <div className="spray-main"><strong>{spray.chemicalName}</strong><span>{spray.activeIngredient} · {spray.orchardName}</span>{expanded && <p>{spray.recommendation}</p>}</div>
          <div className="spray-time"><strong>{formatShortDateTime(spray.scheduledStart)}</strong><span>to {formatTime(spray.scheduledEnd)}</span></div>
          <span className={`toxicity-tag toxicity-tag-${spray.toxicityClass.toLowerCase()}`}>{spray.toxicityClass === "UNKNOWN" ? "Unverified" : `${spray.toxicityClass.toLowerCase()} risk`}</span>
          <span className={`event-status event-${spray.status.toLowerCase()}`}>{formatStatus(spray.status)}</span>
        </article>
      ))}
      {!sprays.length && <div className="empty-spray"><Icon name="check" size={20} /><span>No application plans recorded.</span></div>}
    </div>
  );
}

function OperationsPage({
  data,
  orchards,
  isLoading,
  error,
  onRefresh,
  onUpdateHive,
  onAcknowledgeAlert,
}: {
  data: OperationsDashboard | null;
  orchards: Orchard[];
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
  onUpdateHive: (id: string, input: { status: HiveStatus; orchardId: string | null }) => Promise<void>;
  onAcknowledgeAlert: (id: string) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const filteredHives = (data?.hives ?? []).filter((hive) => {
    const matchesText = `${hive.serialNumber} ${hive.orchardName ?? ""} ${hive.location}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesText && (statusFilter === "ALL" || hive.status === statusFilter);
  });

  return (
    <>
      <PageHeading
        eyebrow="FLEET HEALTH AND FIELD LOGISTICS"
        title="Operations console"
        description="Monitor hive deployments, migratory routes, gateways, and field security alerts."
        action={<button className="button button-outline" onClick={onRefresh}><Icon name="refresh" size={16} /> Refresh fleet</button>}
      />
      {error && <div className="error-banner" role="alert"><Icon name="alert" /><span><strong>Couldn’t load operations data.</strong> {error}</span><button className="button button-outline" onClick={onRefresh}>Retry</button></div>}
      {isLoading && !data && <div className="detail-loading"><span className="loader" /> Loading operations fleet</div>}
      {data && (
        <>
          <div className="demo-notice"><span className="demo-notice-icon"><Icon name="alert" size={17} /></span><span><strong>Simulated fleet.</strong> Hive serials, gateway health, alerts, and migration routes are sample records; no physical devices or dispatch service are connected.</span></div>
          <section className="metric-grid operations-metrics" aria-label="Fleet operations summary">
            <MetricCard label="Registered hive nodes" value={String(data.summary.totalHives)} note="Serialized inventory records" icon="hive" tone="green" />
            <MetricCard label="Deployed colonies" value={String(data.summary.deployedHives)} note="Across active orchard blocks" icon="map" tone="blue" />
            <MetricCard label="Ready at apiary" value={String(data.summary.readyHives)} note={`${data.summary.inTransitHives} currently in transit`} icon="check" tone="gold" />
            <MetricCard label="Open security alerts" value={String(data.summary.openAlerts)} note={`${data.summary.criticalAlerts} critical · ${data.summary.onlineGateways}/${data.summary.totalGateways} gateways online`} icon="alert" tone="rose" />
          </section>

          <section className="operations-grid">
            <article className="surface panel operations-alert-panel">
              <div className="panel-heading"><div><span className="eyebrow">SECURITY &amp; COLONY HEALTH</span><h2>Active alerts</h2><p>Tamper, connectivity, and colony-strength signals.</p></div><span className="operations-count">{data.summary.openAlerts} open</span></div>
              <div className="operations-alert-list">
                {data.alerts.map((alert) => (
                  <article className={`operations-alert alert-${alert.severity.toLowerCase()} ${alert.status === "ACKNOWLEDGED" ? "alert-acknowledged" : ""}`} key={alert.id}>
                    <span className="operations-alert-icon"><Icon name={alert.severity === "CRITICAL" ? "alert" : alert.kind === "QUEENLESS_WARNING" ? "bee" : "shield"} size={17} /></span>
                    <div className="operations-alert-copy">
                      <div><strong>{formatStatus(alert.kind.replace(/_/g, " "))}</strong><span>{alert.serialNumber} · {alert.orchardName}</span></div>
                      <p>{alert.message}</p>
                      <small>{formatShortDateTime(alert.detectedAt)} · {alert.severity.toLowerCase()} priority</small>
                    </div>
                    {alert.status === "OPEN"
                      ? <AcknowledgeButton alert={alert} onAcknowledge={onAcknowledgeAlert} />
                      : <span className="alert-acknowledged-label"><Icon name="check" size={13} /> Acknowledged</span>}
                  </article>
                ))}
                {!data.alerts.length && <div className="empty-table">No security alerts are recorded.</div>}
              </div>
            </article>

            <article className="surface panel migration-panel">
              <div className="panel-heading"><div><span className="eyebrow">NOCTURNAL FIELD LOGISTICS</span><h2>Migration schedule</h2><p>Plan transport after dusk and place hives before dawn.</p></div></div>
              <div className="migration-list">
                {data.migrations.map((migration) => (
                  <article className="migration-row" key={migration.id}>
                    <span className="migration-icon"><Icon name="truck" size={17} /></span>
                    <div className="migration-copy"><strong>{migration.orchardName}</strong><span>{migration.origin} → destination</span><small>{migration.technician} · {migration.vehicle}</small></div>
                    <div className="migration-meta"><strong>{migration.hiveCount} hives</strong><span>{formatShortDateTime(migration.scheduledAt)}</span><em className={`migration-status migration-${migration.status.toLowerCase()}`}>{formatStatus(migration.status)}</em></div>
                  </article>
                ))}
                {!data.migrations.length && <div className="empty-table">No migration routes are scheduled.</div>}
              </div>
            </article>
          </section>

          <section className="surface panel gateway-panel">
            <div className="panel-heading"><div><span className="eyebrow">SOLAR ORCHARD EDGE</span><h2>Gateway health</h2><p>Connectivity and power state from simulated gateway check-ins.</p></div></div>
            <div className="gateway-grid">
              {data.gateways.map((gateway) => (
                <article className="gateway-card" key={gateway.id}>
                  <span className={`gateway-indicator ${gateway.status === "ONLINE" ? "gateway-online" : "gateway-offline"}`} />
                  <div><strong>{gateway.serialNumber}</strong><span>{gateway.orchardName} · {gateway.location}</span></div>
                  <div className="gateway-health"><strong>{gateway.batteryPercent}%</strong><span>Battery</span></div>
                  <span className={`gateway-status ${gateway.status === "ONLINE" ? "status-online" : "status-offline"}`}>{gateway.status === "ONLINE" ? "Online" : "Offline"}</span>
                  <small>Last seen {formatShortDateTime(gateway.lastSeenAt)}</small>
                </article>
              ))}
            </div>
          </section>

          <section className="surface panel hive-inventory-panel">
            <div className="list-toolbar">
              <div><span className="eyebrow">SERIALIZED COLONY FLEET</span><h2>Hive inventory</h2><p>{filteredHives.length} of {data.hives.length} nodes · Update lifecycle state and orchard assignment.</p></div>
              <div className="table-filters"><label className="search-field"><span>⌕</span><input aria-label="Search hive inventory" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search serial or orchard" /></label><select aria-label="Filter hive lifecycle" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All lifecycle states</option><option value="IN_APIARY">In apiary</option><option value="IN_TRANSIT">In transit</option><option value="DEPLOYED">Deployed</option><option value="QUARANTINE">Quarantine</option><option value="MAINTENANCE">Maintenance</option></select></div>
            </div>
            <div className="hive-inventory-table">
              <div className="hive-inventory-heading"><span>HIVE SERIAL</span><span>ORCHARD / LOCATION</span><span>COLONY</span><span>BATTERY</span><span>LAST CHECK-IN</span><span>LIFECYCLE / ASSIGNMENT</span></div>
              {filteredHives.map((hive) => <HiveInventoryRow key={hive.id} hive={hive} orchards={orchards} onSave={onUpdateHive} />)}
              {!filteredHives.length && <div className="empty-table">No hive nodes match this filter.</div>}
            </div>
          </section>
          <div className="info-strip"><span className="info-strip-icon"><Icon name="alert" size={17} /></span><span><strong>Operational safeguards:</strong> Tamper response, automated replacement dispatch within 48 hours, driver routing, and alert delivery require live device data and configured field-service integrations.</span></div>
        </>
      )}
    </>
  );
}

function AcknowledgeButton({
  alert,
  onAcknowledge,
}: {
  alert: OperationsDashboard["alerts"][number];
  onAcknowledge: (id: string) => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setIsSaving(true);
    setError("");
    try {
      await onAcknowledge(alert.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not acknowledge this alert.");
    } finally {
      setIsSaving(false);
    }
  }

  return <div className="alert-action"><button className="button button-outline" disabled={isSaving} onClick={submit}>{isSaving ? "Saving…" : "Acknowledge"}</button>{error && <small role="alert">{error}</small>}</div>;
}

function HiveInventoryRow({
  hive,
  orchards,
  onSave,
}: {
  hive: OperationsDashboard["hives"][number];
  orchards: Orchard[];
  onSave: (id: string, input: { status: HiveStatus; orchardId: string | null }) => Promise<void>;
}) {
  const [status, setStatus] = useState<HiveStatus>(hive.status);
  const [orchardId, setOrchardId] = useState(hive.orchardId ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const isDirty = status !== hive.status || orchardId !== (hive.orchardId ?? "");

  useEffect(() => {
    setStatus(hive.status);
    setOrchardId(hive.orchardId ?? "");
  }, [hive.status, hive.orchardId, hive.lastSeenAt]);

  async function submit() {
    setError("");
    setIsSaving(true);
    try {
      await onSave(hive.id, { status, orchardId: status === "DEPLOYED" ? orchardId || null : null });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this hive.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="hive-inventory-row">
      <div className="hive-serial"><Icon name="hive" size={16} /><strong>{hive.serialNumber}</strong></div>
      <div className="hive-location"><strong>{hive.orchardName ?? "Unassigned"}</strong><span>{hive.location}</span></div>
      <span className={`hive-grade ${hive.gradeA ? "grade-ready" : "grade-review"}`}>{hive.gradeA ? "Grade-A" : "Review needed"}</span>
      <div className="hive-battery"><strong>{hive.batteryPercent}%</strong><span><i style={{ width: `${hive.batteryPercent}%` }} /></span></div>
      <span className="hive-last-seen">{formatShortDateTime(hive.lastSeenAt)}</span>
      <div className="hive-edit-controls">
        <select aria-label={`Lifecycle state for ${hive.serialNumber}`} value={status} onChange={(event) => setStatus(event.target.value as HiveStatus)}>
          <option value="IN_APIARY">In apiary</option><option value="IN_TRANSIT">In transit</option><option value="DEPLOYED">Deployed</option><option value="QUARANTINE">Quarantine</option><option value="MAINTENANCE">Maintenance</option>
        </select>
        <select aria-label={`Orchard assignment for ${hive.serialNumber}`} disabled={status !== "DEPLOYED"} value={orchardId} onChange={(event) => setOrchardId(event.target.value)}>
          <option value="">Select orchard</option>{orchards.map((orchard) => <option key={orchard.id} value={orchard.id}>{orchard.name}</option>)}
        </select>
        <button className="button button-outline" disabled={!isDirty || isSaving || (status === "DEPLOYED" && !orchardId)} onClick={submit}>{isSaving ? "Saving…" : "Save"}</button>
        {error && <small className="hive-edit-error" role="alert">{error}</small>}
      </div>
    </div>
  );
}

function OrchardDetails({ orchard, onClose }: { orchard: Orchard; onClose: () => void }) {
  const [detail, setDetail] = useState<PeiResponse | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.pei(orchard.id)
      .then((response) => { if (active) setDetail(response); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load orchard readings."); });
    return () => { active = false; };
  }, [orchard.id]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section aria-labelledby="orchard-detail-title" aria-modal="true" className="detail-modal" role="dialog">
        <div className="modal-heading"><div><span className="eyebrow">{cropName[orchard.cropType].toUpperCase()} · ORCHARD BLOCK</span><h2 id="orchard-detail-title">{orchard.name}</h2><p><Icon name="pin" size={14} /> {orchard.location} · {orchard.areaHectares.toFixed(1)} ha</p></div><button aria-label="Close orchard details" className="icon-button" onClick={onClose}><Icon name="close" /></button></div>
        {error && <div className="error-inline" role="alert">{error}</div>}
        {!detail && !error && <div className="detail-loading"><span className="loader" /> Loading PEI and coverage readings</div>}
        {detail && (
          <>
            <div className="detail-stat-grid"><div><span>Pollination Efficacy Index</span><strong>{detail.readings.at(-1)?.score ?? "—"}<small>/100</small></strong></div><div><span>Grade-A colonies</span><strong>{orchard.gradeAHives}<small> / {orchard.activeHives}</small></strong></div><div><span>Foraging activity</span><strong>{detail.readings.at(-1)?.flightHours.toFixed(1) ?? "—"}<small> hrs/day</small></strong></div></div>
            <div className="detail-section"><div className="detail-section-title"><div><h3>Daily PEI components</h3><span>Latest sample reading · {formatShortDate(detail.readings.at(-1)?.date ?? "")}</span></div><span className="sample-badge small-sample"><span /> SAMPLE</span></div>
              <div className="component-list">
                {([
                  ["Foraging flights", detail.readings.at(-1)?.components.flight ?? 0, "35%"],
                  ["Daytime mass excursion", detail.readings.at(-1)?.components.mass ?? 0, "25%"],
                  ["Brood temperature stability", detail.readings.at(-1)?.components.thermal ?? 0, "20%"],
                  ["Weather utilization", detail.readings.at(-1)?.components.weather ?? 0, "20%"],
                ] as const).map(([label, score, weight]) => <div className="component-row" key={label}><span>{label}<small>{weight} weight</small></span><div className="mini-progress"><i style={{ width: `${score}%` }} /></div><strong>{score}</strong></div>)}
              </div>
            </div>
            <div className="detail-section coverage-detail"><div className="detail-section-title"><div><h3>Micro-zone coverage grid</h3><span>Relative PEI estimate · illustrative, not GIS-derived</span></div></div><div className="coverage-grid">{detail.coverageGrid.map((zone) => <div className={`coverage-cell ${scoreTone(zone.score)}`} key={zone.zone}><small>{zone.zone}</small><strong>{zone.score}</strong></div>)}</div></div>
            <div className="modal-footnote"><Icon name="alert" size={15} /> Sample telemetry only. Connect hive nodes and orchard geometry before using for agronomic decisions.</div>
          </>
        )}
      </section>
    </div>
  );
}

function ContractWizard({ onClose, onCreate }: { onClose: () => void; onCreate: (input: ContractRequest) => Promise<void> }) {
  const [orchardName, setOrchardName] = useState("");
  const [cropType, setCropType] = useState<CropType>("APPLE");
  const [location, setLocation] = useState("");
  const [area, setArea] = useState("5");
  const [cultivarRatioLow, setCultivarRatioLow] = useState(false);
  const [competingFlora, setCompetingFlora] = useState(false);
  const [slaGrade, setSlaGrade] = useState<SlaGrade>("GRADE_A");
  const [bloomStartDate, setBloomStartDate] = useState(dateOffset(14));
  const [bloomEndDate, setBloomEndDate] = useState(dateOffset(28));
  const [boundaryGeoJson, setBoundaryGeoJson] = useState<unknown>();
  const [boundaryName, setBoundaryName] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hectares = Number(area);
  const estimate = Number.isFinite(hectares) && hectares > 0
    ? estimateContract(cropType, hectares, cultivarRatioLow, competingFlora, slaGrade)
    : null;

  function changeCrop(value: CropType) {
    setCropType(value);
    if (value !== "MUSTARD") setSlaGrade("GRADE_A");
  }

  async function loadBoundary(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const computedArea = geoJsonAreaHectares(parsed);
      setBoundaryGeoJson(parsed);
      setBoundaryName(file.name);
      setArea(computedArea.toFixed(2));
      setFormError("");
    } catch (error) {
      setBoundaryGeoJson(undefined);
      setBoundaryName("");
      setFormError(error instanceof Error ? error.message : "Could not read the GeoJSON boundary.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!estimate) {
      setFormError("Enter a valid orchard area greater than zero.");
      return;
    }
    if (bloomEndDate < bloomStartDate) {
      setFormError("Bloom end date must be on or after bloom start date.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);
    try {
      await onCreate({
        orchardName,
        cropType,
        location,
        areaHectares: hectares,
        cultivarRatioLow,
        competingFlora,
        bloomStartDate,
        bloomEndDate,
        slaGrade,
        boundaryGeoJson,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not create the pollination quote.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSubmitting) onClose(); }}>
      <section aria-labelledby="contract-title" aria-modal="true" className="contract-modal" role="dialog">
        <div className="modal-heading"><div><span className="eyebrow">CONTRACT & BLOOM BOOKING · APP-G01</span><h2 id="contract-title">Build a pollination quote</h2><p>Crop-based hive count follows the PRD density model.</p></div><button aria-label="Close quote form" className="icon-button" onClick={onClose} disabled={isSubmitting}><Icon name="close" /></button></div>
        <form className="contract-form" onSubmit={submit}>
          <div className="form-section-label">ORCHARD DETAILS</div>
          <label>Orchard or block name<input autoFocus maxLength={120} required value={orchardName} onChange={(event) => setOrchardName(event.target.value)} placeholder="e.g. Cedar Ridge Orchards" /></label>
          <div className="form-two-col"><label>Crop type<select value={cropType} onChange={(event) => changeCrop(event.target.value as CropType)}><option value="APPLE">Apple orchard</option><option value="ALMOND">Almond orchard</option><option value="MUSTARD">Mustard field</option></select></label><label>Location<input maxLength={120} required value={location} onChange={(event) => setLocation(event.target.value)} placeholder="District, State / Union Territory" /></label></div>
          <div className="form-two-col"><label>Net area (hectares)<input type="number" min="0.01" max="100000" step="0.01" required value={area} onChange={(event) => { setArea(event.target.value); setBoundaryGeoJson(undefined); setBoundaryName(""); }} /><small>Upload a GeoJSON polygon below to calculate area.</small></label><label>Service grade<select value={slaGrade} onChange={(event) => setSlaGrade(event.target.value as SlaGrade)}><option value="GRADE_A">Grade-A · commercial</option>{cropType === "MUSTARD" && <option value="GRADE_B">Grade-B · mustard only</option>}</select></label></div>
          <label className="file-upload"><span className="upload-symbol"><Icon name="upload" size={16} /></span><span><strong>{boundaryName || "Upload orchard boundary"}</strong><small>GeoJSON Polygon or MultiPolygon · optional</small></span><input accept=".json,.geojson,application/geo+json,application/json" onChange={loadBoundary} type="file" /></label>

          <div className="form-section-label form-section-spaced">AGRONOMIC FACTORS</div>
          <label className="check-option"><input checked={cultivarRatioLow} onChange={(event) => setCultivarRatioLow(event.target.checked)} type="checkbox" /><span><strong>Low pollinizer row ratio (&lt; 1:4)</strong><small>Applies cultivar factor ×1.25</small></span></label>
          <label className="check-option"><input checked={competingFlora} onChange={(event) => setCompetingFlora(event.target.checked)} type="checkbox" /><span><strong>Competing understory flora present</strong><small>Applies competing flora factor ×1.15</small></span></label>
          <div className="form-two-col bloom-fields"><label>Expected bloom start<input required type="date" value={bloomStartDate} onChange={(event) => setBloomStartDate(event.target.value)} /></label><label>Expected bloom end<input required type="date" value={bloomEndDate} onChange={(event) => setBloomEndDate(event.target.value)} /></label></div>

          {estimate && <div className="quote-estimate"><div><span>RECOMMENDED HIVE COUNT</span><strong>{estimate.recommendedHives}<small> colonies</small></strong><p>ceil({hectares.toFixed(2)} ha × {estimate.baseColoniesPerHectare} midpoint baseline × {estimate.cultivarFactor} pollinizer factor × {estimate.competingFloraFactor} flora factor)</p><p>Clusters of {estimate.clusterSize.minimum}–{estimate.clusterSize.maximum}; {estimate.clusterSpacingMeters} m spacing.</p></div><div className="estimate-price"><span>SEASONAL SERVICE FEE</span><strong>Pending</strong><small>Commercial rate card not yet approved</small></div></div>}
          <div className="quote-disclaimer"><Icon name="alert" size={14} /> Seasonal pricing and deposit rules are open business decisions in the PRD. No commercial fee is shown until an approved rate card is configured.</div>
          <div className="grade-standard-note"><Icon name="shield" size={15} /><span><strong>Minimum colony standards:</strong> Grade-A requires at least 8 adult-bee frames, 5 brood frames, and an active queen. Grade-B is mustard-only and requires at least 6 bee frames and 3.5 brood frames. Target brood-core temperature is 34.0–35.5°C.</span></div>
          {formError && <div className="form-error" role="alert">{formError}</div>}
          <div className="modal-actions"><button className="button button-outline" onClick={onClose} type="button" disabled={isSubmitting}>Cancel</button><button className="button button-primary" type="submit" disabled={isSubmitting || !estimate}>{isSubmitting ? "Creating quote…" : "Create quote"} <Icon name="arrow" size={15} /></button></div>
        </form>
      </section>
    </div>
  );
}

function SprayForm({
  orchards,
  initialOrchardId,
  onClose,
  onCreate,
}: {
  orchards: DashboardData["orchards"];
  initialOrchardId: string;
  onClose: () => void;
  onCreate: (orchardId: string, input: { chemicalName: string; activeIngredient: string; toxicityClass: ToxicityClass; scheduledStart: string; scheduledEnd: string }) => Promise<void>;
}) {
  const [orchardId, setOrchardId] = useState(initialOrchardId);
  const [chemicalName, setChemicalName] = useState("");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [toxicityClass, setToxicityClass] = useState<ToxicityClass>("UNKNOWN");
  const [scheduledStart, setScheduledStart] = useState(localDateTimeOffset(2, 21));
  const [scheduledEnd, setScheduledEnd] = useState(localDateTimeOffset(2, 23));
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    try {
      await onCreate(orchardId, {
        chemicalName,
        activeIngredient,
        toxicityClass,
        scheduledStart: new Date(scheduledStart).toISOString(),
        scheduledEnd: new Date(scheduledEnd).toISOString(),
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save this spray plan.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSubmitting) onClose(); }}>
      <section aria-labelledby="spray-form-title" aria-modal="true" className="form-modal" role="dialog">
        <div className="modal-heading"><div><span className="eyebrow">BEE-SAFE ADVISORY · APP-G03</span><h2 id="spray-form-title">Plan a spray event</h2><p>Submitting 24 hours ahead gives the field team time to coordinate.</p></div><button aria-label="Close spray form" className="icon-button" onClick={onClose} disabled={isSubmitting}><Icon name="close" /></button></div>
        <form className="contract-form" onSubmit={submit}>
          <label>Orchard block<select required value={orchardId} onChange={(event) => setOrchardId(event.target.value)}>{orchards.map((orchard) => <option key={orchard.id} value={orchard.id}>{orchard.name}</option>)}</select></label>
          <label>Product name<input required maxLength={120} value={chemicalName} onChange={(event) => setChemicalName(event.target.value)} placeholder="Product / trade name" /></label>
          <div className="form-two-col"><label>Active ingredient<input required maxLength={120} value={activeIngredient} onChange={(event) => setActiveIngredient(event.target.value)} placeholder="As shown on product label" /></label><label>Registry classification<select value={toxicityClass} onChange={(event) => setToxicityClass(event.target.value as ToxicityClass)}><option value="UNKNOWN">Not verified · review required</option><option value="HIGH">High toxicity</option><option value="MODERATE">Moderate toxicity</option><option value="LOW">Low toxicity</option></select></label></div>
          <div className="form-two-col"><label>Scheduled start<input required type="datetime-local" value={scheduledStart} onChange={(event) => setScheduledStart(event.target.value)} /></label><label>Scheduled end<input required type="datetime-local" value={scheduledEnd} onChange={(event) => setScheduledEnd(event.target.value)} /></label></div>
          <div className="quote-disclaimer"><Icon name="alert" size={14} /> Classification is manually selected in this demo, not looked up in an authoritative EPA/CIBRC registry. Verify product labels and local rules.</div>
          {formError && <div className="form-error" role="alert">{formError}</div>}
          <div className="modal-actions"><button className="button button-outline" onClick={onClose} type="button" disabled={isSubmitting}>Cancel</button><button className="button button-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving plan…" : "Save spray plan"} <Icon name="arrow" size={15} /></button></div>
        </form>
      </section>
    </div>
  );
}

function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date).toUpperCase();
}

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function localDateTimeOffset(days: number, hour: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatShortDate(value: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" }).format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

function formatShortDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unscheduled";
  return new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(date);
}

function formatStatus(value: string): string {
  return value.split("_").map((part) => part[0] + part.slice(1).toLowerCase()).join(" ");
}

function scoreTone(score: number): string {
  return score >= 80 ? "tone-good" : score >= 60 ? "tone-watch" : "tone-risk";
}

export default App;
