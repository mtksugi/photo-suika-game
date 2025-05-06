import { useState } from 'react';
import { CONTACT_URL } from '../utils/constants';

const HamburgerMenu = ({ showGameMenuItems, onReplay, onPhotoSelect }) => {
  const [open, setOpen] = useState(false);

  const handleMenuClick = () => setOpen(!open);
  const handleClose = () => setOpen(false);

  return (
    <>
      <button
        className={`hamburger-icon${open ? ' open' : ''}`}
        onClick={handleMenuClick}
        aria-label="メニューを開く"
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
                    写真選択
                  </button>
                </li>
                <li>
                  <button className="menu-btn" onClick={() => { onReplay(); handleClose(); }}>
                    リプレイ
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
                お問い合わせ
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