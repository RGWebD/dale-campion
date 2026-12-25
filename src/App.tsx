import { ComposeView } from "./components/ComposeView";
import { EssayView } from "./components/EssayView";
import { GearView } from "./components/GearView";
import { HomeView } from "./components/HomeView";
import { JournalView } from "./components/JournalView";
import { Link } from "./components/Link";
import { OrganizeView } from "./components/OrganizeView";
import { PeopleView } from "./components/PeopleView";
import { PlacesView } from "./components/PlacesView";
import { Providers } from "./components/Providers";
import { SectionView } from "./components/SectionView";
import { SettingsView } from "./components/SettingsView";
import { Shell } from "./components/Shell";
import { UploadProvider } from "./components/UploadProvider";
import { useHashRoute } from "./lib/router";
import { useArchive } from "./components/Providers";
import type { SectionId } from "./lib/types";

const SECTIONS: Exclude<SectionId, "journal">[] = ["parks", "overseas", "nancy", "motorcycle", "family"];

function NotFound() {
  return (
    <div className="essay">
      <p className="kicker">Archive</p>
      <h1>Page not found</h1>
      <p className="lede">That path is not part of the archive.</p>
      <Link href="/" className="text-link">
        Return home
      </Link>
    </div>
  );
}

function Routes() {
  const { path } = useHashRoute();
  const { archive } = useArchive();
  if (path === "/" || path === "") return <HomeView />;
  if (path === "/journal") return <JournalView />;
  if (path.startsWith("/journal/")) return <EssayView id={decodeURIComponent(path.slice("/journal/".length))} />;
  if (path === "/gear") return <GearView />;
  if (path === "/places") return <PlacesView />;
  if (path === "/people") return <PeopleView />;
  if (path === "/organize") return <OrganizeView />;
  if (path === "/settings") return <SettingsView />;
  if (path === "/compose") return <ComposeView />;
  const section = SECTIONS.find((item) => path === `/${item}`);
  if (section) return <SectionView section={section} />;
  if (path.startsWith("/c/")) {
    const id = decodeURIComponent(path.slice("/c/".length));
    if (archive.categories.some((category) => category.id === id)) return <SectionView section={id} />;
  }
  return <NotFound />;
}

export function App() {
  return (
    <Providers>
      <UploadProvider>
        <Shell>
          <Routes />
        </Shell>
      </UploadProvider>
    </Providers>
  );
}
