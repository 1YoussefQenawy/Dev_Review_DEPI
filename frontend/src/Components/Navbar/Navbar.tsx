import { Navbar as BsNavbar, Nav, Container } from "react-bootstrap";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth-context";
import { useState, useCallback, useEffect } from "react";

const SunIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

const MoonIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const MenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

export default function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [light, setLight] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("light-mode", light);
    document.documentElement.setAttribute("data-bs-theme", light ? "light" : "dark");
  }, [light]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const toggleTheme = useCallback(() => {
    setLight((v) => !v);
  }, []);

  return (
    <BsNavbar expand="lg" className="app-navbar">
      <Container>
        <BsNavbar.Brand as={NavLink} to="/main_page" className="navbar-brand-styled">
          DevReview <span className="navbar-brand-accent">AI</span>
        </BsNavbar.Brand>

        <BsNavbar.Toggle aria-controls="main-nav" className="custom-navbar-toggler">
          <MenuIcon />
        </BsNavbar.Toggle>

        <BsNavbar.Collapse id="main-nav">
          <Nav className="ms-auto align-items-lg-center gap-1">
            {isAuthenticated ? (
              <>
                <Nav.Link as={NavLink} to="/dashboard" className="nav-item-colored">
                  Dashboard
                </Nav.Link>
                <Nav.Link as={NavLink} to="/upload" className="nav-item-colored">
                  Upload
                </Nav.Link>
                <Nav.Link as={NavLink} to="/snippets" className="nav-item-colored">
                  Snippets
                </Nav.Link>
                <Nav.Link onClick={handleLogout} className="nav-item-colored nav-logout">
                  Logout
                </Nav.Link>
              </>
            ) : (
              <>
                <Nav.Link as={NavLink} to="/login" className="nav-item-colored nav-auth-link">
                  Login
                </Nav.Link>
                <Nav.Link as={NavLink} to="/register" className="nav-item-colored nav-auth-link">
                  Register
                </Nav.Link>
              </>
            )}
            <button
              type="button"
              className="theme-toggle-nav ms-lg-2"
              onClick={toggleTheme}
              aria-label="Toggle light/dark mode"
              title={light ? "Switch to Dark Mode" : "Switch to Light Mode"}
            >
              {light ? <MoonIcon /> : <SunIcon />}
            </button>
          </Nav>
        </BsNavbar.Collapse>
      </Container>
    </BsNavbar>
  );
}
