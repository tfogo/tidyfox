import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

interface SidebarSection {
  title: string;
  items: { label: string; page: string }[];
}

const sections: SidebarSection[] = [
  {
    title: 'Getting Started',
    items: [
      { label: 'Introduction', page: 'introduction' },
    ],
  },
  {
    title: 'Foundations',
    items: [
      { label: 'Colors', page: 'colors' },
      { label: 'Typography', page: 'typography' },
      { label: 'Icons', page: 'icons' },
      { label: 'Spacing', page: 'spacing' },
      { label: 'Shadows', page: 'shadows' },
      { label: 'Animations', page: 'animations' },
    ],
  },
  {
    title: 'Components',
    items: [
      { label: 'Badge', page: 'badge' },
      { label: 'Banner', page: 'banner' },
      { label: 'Breadcrumb', page: 'breadcrumb' },
      { label: 'Button', page: 'button' },
      { label: 'Card', page: 'card' },
      { label: 'Checkbox', page: 'checkbox' },
      { label: 'Dropdown', page: 'dropdown' },
      { label: 'EmptyState', page: 'emptystate' },
      { label: 'FileRow', page: 'filerow' },
      { label: 'IconButton', page: 'iconbutton' },
      { label: 'Input', page: 'input' },
      { label: 'Modal', page: 'modal' },
      { label: 'ProgressBar', page: 'progressbar' },
      { label: 'Select', page: 'select' },
      { label: 'SplitButton', page: 'splitbutton' },
      { label: 'Spinner', page: 'spinner' },
      { label: 'Toggle', page: 'toggle' },
      { label: 'Tooltip', page: 'tooltip' },
    ],
  },
];

export function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggle = (title: string) => {
    setCollapsed(prev => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <nav className="docs-sidebar">
      {sections.map(section => {
        const isCollapsed = collapsed[section.title] ?? false;

        return (
          <div key={section.title} className="docs-sidebar__section">
            <button
              className="docs-sidebar__section-title"
              onClick={() => toggle(section.title)}
            >
              {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              {section.title}
            </button>
            {!isCollapsed && (
              <ul className="docs-sidebar__list">
                {section.items.map(item => (
                  <li key={item.page}>
                    <button
                      className={`docs-sidebar__item ${currentPage === item.page ? 'docs-sidebar__item--active' : ''}`}
                      onClick={() => onNavigate(item.page)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
