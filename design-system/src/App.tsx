import { useState, useEffect } from 'react';
import { ThemeProvider } from './lib/components/ThemeProvider';
import { DocsLayout } from './docs/layout/DocsLayout';

// Foundation pages
import { IntroductionPage } from './docs/pages/IntroductionPage';
import { ColorsPage } from './docs/pages/ColorsPage';
import { TypographyPage } from './docs/pages/TypographyPage';
import { IconsPage } from './docs/pages/IconsPage';
import { SpacingPage } from './docs/pages/SpacingPage';
import { ShadowsPage } from './docs/pages/ShadowsPage';
import { AnimationsPage } from './docs/pages/AnimationsPage';

// Component pages
import { ButtonPage } from './docs/pages/ButtonPage';
import { CardPage } from './docs/pages/CardPage';
import { BadgePage } from './docs/pages/BadgePage';
import { CheckboxPage } from './docs/pages/CheckboxPage';
import { TogglePage } from './docs/pages/TogglePage';
import { InputPage } from './docs/pages/InputPage';
import { SelectPage } from './docs/pages/SelectPage';
import { SpinnerPage } from './docs/pages/SpinnerPage';
import { ModalPage } from './docs/pages/ModalPage';
import { BannerPage } from './docs/pages/BannerPage';
import { ProgressBarPage } from './docs/pages/ProgressBarPage';
import { DropdownPage } from './docs/pages/DropdownPage';
import { BreadcrumbPage } from './docs/pages/BreadcrumbPage';
import { TooltipPage } from './docs/pages/TooltipPage';
import { FileRowPage } from './docs/pages/FileRowPage';
import { EmptyStatePage } from './docs/pages/EmptyStatePage';
import { IconButtonPage } from './docs/pages/IconButtonPage';
import { SplitButtonPage } from './docs/pages/SplitButtonPage';

function getPage(): string {
  return window.location.hash.slice(1) || 'introduction';
}

export default function App() {
  const [page, setPage] = useState(getPage);

  useEffect(() => {
    const handler = () => setPage(getPage());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const navigate = (p: string) => {
    window.location.hash = p;
  };

  const renderPage = () => {
    switch (page) {
      // Foundations
      case 'introduction': return <IntroductionPage />;
      case 'colors': return <ColorsPage />;
      case 'typography': return <TypographyPage />;
      case 'icons': return <IconsPage />;
      case 'spacing': return <SpacingPage />;
      case 'shadows': return <ShadowsPage />;
      case 'animations': return <AnimationsPage />;
      // Components
      case 'button': return <ButtonPage />;
      case 'card': return <CardPage />;
      case 'badge': return <BadgePage />;
      case 'checkbox': return <CheckboxPage />;
      case 'toggle': return <TogglePage />;
      case 'input': return <InputPage />;
      case 'select': return <SelectPage />;
      case 'spinner': return <SpinnerPage />;
      case 'modal': return <ModalPage />;
      case 'banner': return <BannerPage />;
      case 'progressbar': return <ProgressBarPage />;
      case 'dropdown': return <DropdownPage />;
      case 'breadcrumb': return <BreadcrumbPage />;
      case 'tooltip': return <TooltipPage />;
      case 'filerow': return <FileRowPage />;
      case 'emptystate': return <EmptyStatePage />;
      case 'iconbutton': return <IconButtonPage />;
      case 'splitbutton': return <SplitButtonPage />;
      default: return <IntroductionPage />;
    }
  };

  return (
    <ThemeProvider>
      <DocsLayout currentPage={page} onNavigate={navigate}>
        {renderPage()}
      </DocsLayout>
    </ThemeProvider>
  );
}
