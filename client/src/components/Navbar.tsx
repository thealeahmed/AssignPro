import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

export const Navbar = () => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const closeAdminDropdown = () => setAdminDropdownOpen(false);

  return (
    <nav className={`site-nav ${menuOpen ? "is-open" : ""}`}>
      <Link to="/" className="logo" onClick={closeMenu}>
        <span className="logo-icon">📚</span>
        Assign<span className="logo-pro">Pro</span>
      </Link>

      <button
        className="menu-toggle"
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <ul className="nav-links">
        <li>
          <Link
            to="/"
            className="nav-link-item"
            onClick={closeMenu}
          >
            📚 Services
          </Link>
        </li>

        <li>
          <Link
            to="/cart"
            className="nav-link-item"
            onClick={closeMenu}
          >
            🛒 Cart
          </Link>
        </li>

        <li>
          <Link
            to="/wishlist"
            className="nav-link-item"
            onClick={closeMenu}
          >
            ❤ Wishlist
          </Link>
        </li>

        <li>
          <Link
            to="/orders"
            className="nav-link-item"
            onClick={closeMenu}
          >
            📋 Orders
          </Link>
        </li>

        <li>
          <Link
            to="/about"
            className="nav-link-item"
            onClick={closeMenu}
          >
            🏢 About
          </Link>
        </li>

        <li>
          <Link
            to="/contact"
            className="nav-link-item"
            onClick={closeMenu}
          >
            📩 Contact
          </Link>
        </li>

        {user?.role === "ADMIN" ? (
          <li className="nav-dropdown">
            <button
              className="nav-link-item admin-link dropdown-toggle"
              onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
            >
              <span className="nav-icon">⚙️</span>
              Admin
              <span className="dropdown-caret">▾</span>
            </button>

            <div className={`dropdown-menu ${adminDropdownOpen ? "open" : ""}`}>
              <Link
                to="/admin/products"
                className="dropdown-item"
                onClick={() => {
                  closeMenu();
                  closeAdminDropdown();
                }}
              >
                ⚙️ Products
              </Link>

              <Link
                to="/admin/users"
                className="dropdown-item"
                onClick={() => {
                  closeMenu();
                  closeAdminDropdown();
                }}
              >
                👥 Users
              </Link>

              <Link
                to="/admin/orders"
                className="dropdown-item"
                onClick={() => {
                  closeMenu();
                  closeAdminDropdown();
                }}
              >
                📦 Orders
              </Link>

              <Link
                to="/admin/analytics"
                className="dropdown-item"
                onClick={() => {
                  closeMenu();
                  closeAdminDropdown();
                }}
              >
                📊 Analytics
              </Link>
            </div>
          </li>
        ) : null}
      </ul>

      <div className="nav-right">
        {!user ? (
          <>
            <Link
              to="/login"
              className="btn btn-outline btn-sm"
              onClick={closeMenu}
            >
              Sign In
            </Link>

            <Link
              to="/register"
              className="btn btn-accent btn-sm"
              onClick={closeMenu}
            >
              Order Now →
            </Link>
          </>
        ) : (
          <>
            <span className="user-greeting">{user.name}</span>

            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                closeMenu();
                logout();
              }}
            >
              Sign Out
            </button>
          </>
        )}
      </div>
    </nav>
  );
};