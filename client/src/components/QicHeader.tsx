import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowUpRight,
  ChevronDown,
  FilePenLine,
  Menu,
  Trophy,
  X,
} from "lucide-react";
import { official, products } from "@/lib/qic-data";

const claims = [
  ["Make a claim", "/claims"],
  ["Motor claims", "/claims/motor"],
  ["Travel claims", "/insurance-claim/travel"],
  ["Home claims", "/claims/home-claim"],
  ["Track a claim", "/claims/track"],
];

export default function QicHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 500);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`qic-header ${scrolled ? "is-scrolled" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="qic-header-inner page-shell">
        <div className="qic-header-brand">
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <button
                className="icon-button menu-trigger"
                aria-label="Open navigation menu"
              >
                <Menu size={25} strokeWidth={1.6} />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="menu-overlay" />
              <Dialog.Content className="navigation-drawer">
                <div className="drawer-top">
                  <img src="/qic-logo.svg" alt="QIC" width="64" height="30" />
                  <Dialog.Close className="icon-button" aria-label="Close menu">
                    <X size={25} />
                  </Dialog.Close>
                </div>
                <Dialog.Title>Insurance for every part of life</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Explore QIC insurance, city services and support.
                </Dialog.Description>
                <nav aria-label="Main navigation">
                  <p className="drawer-label">Insurance</p>
                  <a
                    href={official("/car-insurance")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Car insurance <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/visitors")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Mandatory visitors' insurance <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/travel-insurance")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Travel outbound insurance <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/life-health-protection")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Life & health insurance <ArrowUpRight size={18} />
                  </a>
                  <div className="drawer-products">
                    {products.map(p => (
                      <a
                        key={p.label}
                        href={official(p.path)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {p.label}
                      </a>
                    ))}
                  </div>
                  <p className="drawer-label">Claims</p>
                  {claims.map(([name, href]) => (
                    <a
                      key={name}
                      href={official(href)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {name}
                      <ArrowUpRight size={18} />
                    </a>
                  ))}
                  <p className="drawer-label">City services</p>
                  <a
                    href={official("/market")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    QIC Market <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/travel/hotels")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Hotels <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/travel/experiences")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Events <ArrowUpRight size={18} />
                  </a>
                  <a
                    href={official("/blog")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    QIC Reads <ArrowUpRight size={18} />
                  </a>
                  <p className="drawer-label">We're here to help</p>
                  <a href="#get-in-touch" onClick={() => setMenuOpen(false)}>
                    Contact us
                  </a>
                  <a
                    href={official("/insurance-renewal")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Renew policy
                  </a>
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <a className="qic-logo" href="/" aria-label="QIC homepage">
            <img src="/qic-logo.svg" alt="QIC" width="64" height="30" />
          </a>
          {scrolled && (
            <span className="header-award">
              <Trophy size={18} /> Insurer of The Year in Qatar 2026
            </span>
          )}
        </div>
        <nav className="qic-header-actions" aria-label="Quick actions">
          {scrolled ? (
            <a className="qic-button primary" href="#insurance">
              Buy insurance
            </a>
          ) : (
            <a
              className="qic-button primary renew-button"
              href={official("/insurance-renewal")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Renew policy
            </a>
          )}
          {!scrolled && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="qic-button outline claims-trigger">
                <FilePenLine size={20} strokeWidth={1.7} />
                <span>Claims</span>
                <ChevronDown size={18} />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="claims-dropdown"
                  sideOffset={9}
                  align="end"
                >
                  {claims.map(([name, href]) => (
                    <DropdownMenu.Item asChild key={name}>
                      <a
                        href={official(href)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {name}
                        <ArrowUpRight size={15} />
                      </a>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
          <a
            className="qic-button outline login-button"
            href={official("/account/login")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Login
          </a>
          {!scrolled && (
            <a
              className="qic-button outline language-button"
              href="https://qic.online/ar"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Switch to Arabic"
            >
              <span>ع</span>
              <span>A</span>
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
