import { useState } from 'react';
import { CONTACT_URL } from '../utils/constants';
import { getMessages } from '../utils/i18n';

const HamburgerMenu = ({ showGameMenuItems, onReplay, onPhotoSelect }) => {
  const [open, setOpen] = useState(false);
  const t = getMessages();

  const handleMenuClick = () => setOpen(!open);
  const handleClose = () => setOpen(false);

  return (
    <>
      <button
        className={`hamburger-icon${open ? ' open' : ''}`}
        onClick={handleMenuClick}
        aria-label={t.menuAriaLabel}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
      <div className={`side-menu${open ? ' open' : ''}`}>
        <nav>
          <ul>
            {showGameMenuItems && (
              <>
                <li>
                  <button className="menu-btn" onClick={() => { onPhotoSelect(); handleClose(); }}>
                    {t.menuSelectPhoto}
                  </button>
                </li>
                <li>
                  <button className="menu-btn" onClick={() => { onReplay(); handleClose(); }}>
                    {t.menuReplay}
                  </button>
                </li>
              </>
            )}
            <li>
              <a
                className="menu-btn"
                href={CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleClose}
              >
                {t.menuContact}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      {open && <div className="menu-backdrop" onClick={handleClose}></div>}
    </>
  );
};

export default HamburgerMenu;