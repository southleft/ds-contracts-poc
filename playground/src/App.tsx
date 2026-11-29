import { useState } from "react";
import { Link, useRoute } from "./router";
import { ThemeProvider, useTheme } from "./theme";
import { useChunkFailure } from "./engine/chunk-guard";
import { HelpDrawer } from "./components/HelpDrawer";
import { Landing } from "./pages/Landing";
import { Examples } from "./pages/Examples";
import { Flow } from "./pages/Flow";
import { Playground } from "./pages/Playground";
import { Sources } from "./pages/Sources";
import { Start } from "./pages/Start";
import { System } from "./pages/System";
import { PreparedLibraryNative } from './pages/PreparedLibraryNative';
import { ComponentReview } from './pages/ComponentReview';

export const REPO_URL = "https://github.com/southleft/ds-contracts-poc";

function TopBar() {
  const { pathname } = useRoute();
  const { theme, toggle } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);
  const navClass = (path: string) =>
    `topbar__link${pathname === path ? " is-active" : ""}`;
  return (
    <header className="topbar">
      <Link to="/" className="topbar__brand" aria-label="Contract Playground home">
        <svg
          viewBox="0 0 437.1666 264.4827"
          className="topbar__glyph"
          aria-hidden
        >
          <path
            d="M212.9201,240.6041l-102.7592-102.6577c-3.1659-3.1628-3.1666-8.2939-.0014-11.4574L212.8578,23.842c3.1626-3.1611,8.2887-3.1608,11.451.0007l102.6993,102.6716c3.1635,3.1626,3.1638,8.2911.0006,11.4541l-102.6384,102.6331c-3.1616,3.1615-8.2871,3.1627-11.4502.0027Z"
            fill="#5aa1f2"
          />
          <path
            d="M282.2417,234.7913l97.5292-97.6266c2.7326-2.7353,2.7331-7.1671.001-9.9031l-97.3973-97.5358c-2.7227-2.7266-2.7329-7.1399-.0228-9.879l17.5796-17.7681c2.7318-2.7611,7.1883-2.7731,9.935-.0269l125.2475,125.226c2.7365,2.736,2.7369,7.1723.001,9.9089l-125.1874,125.2174c-2.7326,2.7332-7.1622,2.7377-9.9003.0099l-17.7737-17.7067c-2.7442-2.7338-2.7495-7.1756-.0118-9.9159Z"
            fill="currentColor"
          />
          <path
            d="M57.4354,137.1591l97.5065,97.6701c2.7355,2.7401,2.7301,7.1796-.0122,9.9129l-17.7541,17.6964c-2.7377,2.7288-7.1681,2.7251-9.9012-.0083L2.052,137.1944c-2.7364-2.7367-2.7359-7.1735.001-9.9096L127.2578,2.1195c2.7309-2.73,7.1558-2.736,9.894-.0134l17.7701,17.6684c2.7491,2.7334,2.7562,7.1796.0158,9.9217L57.438,127.2557c-2.7333,2.7349-2.7344,7.167-.0026,9.9034Z"
            fill="currentColor"
          />
        </svg>
        <span className="topbar__brand-name">Contract Playground</span>
      </Link>
      <nav className="topbar__nav" aria-label="Main navigation">
        <Link to="/compare" className={navClass("/compare")} aria-current={pathname === "/compare" ? "page" : undefined}>Workspace</Link>
        <Link to="/start" className={navClass("/start")} aria-current={pathname === "/start" ? "page" : undefined}>Guide</Link>
        <details className="topbar__tools" key={pathname}>
          <summary className="topbar__link">Tools</summary>
          <div className="topbar__menu">
            {[["/sources", "Source validation"], ["/playground", "Contract playground"], ["/examples", "Examples"], ["/system", "The whole loop"], ["/flow", "How it flows"]].map(([path, label]) =>
              <Link key={path} to={path} className={navClass(path)} aria-current={pathname === path ? "page" : undefined}>{label}</Link>)}
            <a href={REPO_URL} className="topbar__link" target="_blank" rel="noreferrer">GitHub</a>
            <button type="button" className="topbar__link topbar__help" onClick={() => setHelpOpen(true)}>How do I use this?</button>
          </div>
        </details>
      </nav>
      <HelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} />
      <button
        type="button"
        className="topbar__theme"
        onClick={toggle}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
      >
        {theme === "light" ? "Dark" : "Light"}
      </button>
    </header>
  );
}

function Routes() {
  const { pathname } = useRoute();
  if (pathname === "/compare") return <ComponentReview />;
  const library = /^\/prepared-library\/([a-f0-9]{64})$/.exec(pathname);
  if (library) return <PreparedLibraryNative key={library[1]} artifactId={library[1]} />;
  if (pathname === "/start") return <Start />;
  if (pathname === "/system") return <System />;
  if (pathname === "/sources") return <Sources />;
  if (pathname === "/playground") return <Playground />;
  if (pathname === "/examples") return <Examples />;
  if (pathname === "/flow") return <Flow />;
  return <Landing />;
}

/** One calm strip for the one recoverable infrastructure failure: a lazy
 *  chunk 404ing because the site was redeployed under this tab. */
/** Keep current capabilities distinct from the unfinished product loop. */
function PivotBanner() {
  const { pathname } = useRoute();
  if (pathname === "/compare") return null;
  if (pathname === "/sources")
    return (
      <div className="pivot-banner" role="note">
        Validate live source, then create and inspect a Figma candidate with the
        local development plugin. Native exports are diagnostic; the complete
        round-trip workflow is still unqualified.{" "}
        <Link to="/system">See the whole loop and remaining work.</Link>
      </div>
    );
  return (
    <div className="pivot-banner" role="note">
      <span>
        Current engine, incomplete product integration. The contract demo's
        canvas preview is HTML, not a live Figma export. Autonomous v1 is not
        complete. <Link to="/system">The whole loop and remaining work</Link>
      </span>
    </div>
  );
}

function ChunkBanner() {
  const failed = useChunkFailure();
  if (!failed) return null;
  return (
    <div className="chunk-banner" role="alert">
      <span>
        The playground was updated since this tab loaded — reload to continue.
      </span>
      <button
        type="button"
        className="btn--small"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <div className="app">
        <a href="#main-content" className="workspace-skip">Skip to content</a>
        <TopBar />
        <PivotBanner />
        <ChunkBanner />
        <main className="app__main" id="main-content" tabIndex={-1}>
          <Routes />
        </main>
      </div>
    </ThemeProvider>
  );
}
