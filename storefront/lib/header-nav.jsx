'use client';
import { useEffect, useRef, useState } from 'react';
import { categoryUrl } from './ui';

export function HeaderNav({ categories }) {
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const root = useRef(null);
  const menuButton = useRef(null);
  const categoryButton = useRef(null);

  useEffect(() => {
    if (!menu && !expanded) return;
    function outside(event) {
      if (!root.current.contains(event.target)) {
        setMenu(false);
        setExpanded(false);
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [menu, expanded]);

  function escape(event) {
    if (event.key !== 'Escape') return;
    if (expanded) {
      setExpanded(false);
      categoryButton.current.focus();
    } else if (menu) {
      setMenu(false);
      menuButton.current.focus();
    }
  }

  return <div className="nav-shell" ref={root} onKeyDown={escape}>
    <button className="menu-toggle" ref={menuButton} aria-expanded={menu} aria-controls="primary-links"
      onClick={() => { setMenu(!menu); setExpanded(false); }}>Menu</button>
    <nav id="primary-links" aria-label="Main navigation" data-open={menu}>
      <a href="/">Home</a>
      <a href="/shop">Shop All</a>
      <div className="category-picker">
        <button ref={categoryButton} aria-expanded={expanded} aria-controls="category-links"
          onClick={() => setExpanded(!expanded)}>Categories <span aria-hidden="true">⌄</span></button>
        <div id="category-links" hidden={!expanded}>
          <a href="/categories">All categories</a>
          {categories.map(category => <a key={category} href={categoryUrl(category)}>{category}</a>)}
        </div>
      </div>
      <a href="/collections">Collections</a>
      <a href="/custom">Custom Outfits</a>
    </nav>
  </div>;
}
