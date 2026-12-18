import { BookOpen, LayoutDashboard, LibraryBig } from 'lucide-react';

const COPY = {
  el: { overview: 'Σύνοψη', plan: 'Πλάνο', courses: 'Μαθήματα', label: 'Κύρια πλοήγηση' },
  en: { overview: 'Overview', plan: 'Plan', courses: 'Courses', label: 'Primary navigation' }
};

const ITEMS = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'plan', icon: BookOpen },
  { id: 'courses', icon: LibraryBig }
];

export function AppNavigation({ activeView = 'overview', onChange, lang = 'el' }) {
  const copy = COPY[lang] || COPY.el;

  return (
    <nav className="premium-nav" aria-label={copy.label} data-premium-navigation>
      <div className="premium-nav__inner">
        {ITEMS.map(({ id, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              className={`premium-nav__item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange?.(id)}
              data-view={id}
            >
              <span className="premium-nav__icon" aria-hidden="true"><Icon size={20} /></span>
              <span>{copy[id]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default AppNavigation;
