import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 3 Design System & Frontend Architecture Suite', () => {
  it('1. Verifies Tailwind color config strictly defines Navy, Purple, Brown, and Neutral palettes', async () => {
    const tailwindConfigPath = path.join(frontendRoot, 'tailwind.config.js');
    assert.ok(fs.existsSync(tailwindConfigPath), 'tailwind.config.js must exist');
    const content = fs.readFileSync(tailwindConfigPath, 'utf-8');

    // Navy palette (now Cobalt with backward-compatible alias)
    assert.ok(content.includes('#17233F'), 'Navy 950 present');
    assert.ok(content.includes('#243B64'), 'Navy 900 present');
    assert.ok(content.includes('#356AE6'), 'Navy 800 present');
    assert.ok(content.includes('#527FEA'), 'Navy 700 present');
    assert.ok(content.includes('#F0F4FF'), 'Navy 400 present');

    // Purple palette (now Tangerine with backward-compatible alias)
    assert.ok(content.includes('#2E1912'), 'Purple 950 present');
    assert.ok(content.includes('#3D1F17'), 'Purple 900 present');
    assert.ok(content.includes('#F08A4B'), 'Purple 600 present');
    assert.ok(content.includes('#FFF0E5'), 'Purple 400 present');
    assert.ok(content.includes('#FFE8D0'), 'Purple 200 present');

    // Warm Brown palette (now Warning/Tangerine with backward-compatible alias)
    assert.ok(content.includes('#2E1912'), 'Brown 950 present');
    assert.ok(content.includes('#3D1F17'), 'Brown 900 present');
    assert.ok(content.includes('#E47738'), 'Brown 800 present');
    assert.ok(content.includes('#F08A4B'), 'Brown 600 present');

    // Surfaces & Content (Cloud palette)
    assert.ok(content.includes('#F3F5F8'), 'Surface background present');
    assert.ok(content.includes('#FFFFFF'), 'Card background present');
    assert.ok(content.includes('#E1E6EF'), 'Border color present');
    assert.ok(content.includes('#202938'), 'Content primary present');
    assert.ok(content.includes('#687386'), 'Content secondary present');
  });

  it('2. Enforces design system prohibition: No green theme colors allowed', () => {
    const tailwindConfigPath = path.join(frontendRoot, 'tailwind.config.js');
    const content = fs.readFileSync(tailwindConfigPath, 'utf-8');
    assert.ok(!content.includes('green'), 'Green theme color must not be declared in tailwind.config.js');
  });

  it('3. Verifies CSS variables and tokens defined in styles/index.css', () => {
    const cssPath = path.join(frontendRoot, 'src', 'styles', 'index.css');
    assert.ok(fs.existsSync(cssPath), 'index.css must exist');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    assert.ok(cssContent.includes('--color-navy-950'), 'Navy 950 CSS variable declared');
    assert.ok(cssContent.includes('--color-purple-600'), 'Purple 600 CSS variable declared');
    assert.ok(cssContent.includes('--color-brown-600'), 'Warm brown CSS variable declared');
    assert.ok(cssContent.includes('--sidebar-width'), 'Sidebar width CSS variable declared');
    assert.ok(cssContent.includes('skip-nav'), 'Skip-nav accessibility class defined');
  });

  it('4. Verifies all required UI components exist in components/ui', () => {
    const uiDir = path.join(frontendRoot, 'src', 'components', 'ui');
    const expectedComponents = [
      'Button.jsx',
      'Card.jsx',
      'Badge.jsx',
      'Input.jsx',
      'Modal.jsx',
      'Alert.jsx',
      'Spinner.jsx',
      'EmptyState.jsx',
      'Tabs.jsx',
      'index.js',
    ];

    for (const comp of expectedComponents) {
      const fullPath = path.join(uiDir, comp);
      assert.ok(fs.existsSync(fullPath), `UI component ${comp} must exist`);
    }
  });

  it('5. Verifies UI barrel export file exposes all components cleanly', () => {
    const indexPath = path.join(frontendRoot, 'src', 'components', 'ui', 'index.js');
    const content = fs.readFileSync(indexPath, 'utf-8');

    assert.ok(content.includes("export { Button } from './Button';"));
    assert.ok(content.includes("export { Card, CardHeader, CardTitle, CardContent } from './Card';"));
    assert.ok(content.includes("export { Badge } from './Badge';"));
    assert.ok(content.includes("export { Input } from './Input';"));
    assert.ok(content.includes("export { Modal } from './Modal';"));
    assert.ok(content.includes("export { Alert } from './Alert';"));
    assert.ok(content.includes("export { Spinner, PageSpinner } from './Spinner';"));
    assert.ok(content.includes("export { EmptyState } from './EmptyState';"));
    assert.ok(content.includes("export { Tabs } from './Tabs';"));
  });

  it('6. Verifies authenticated DashboardLayout and Sidebar layout existence', () => {
    const layoutDir = path.join(frontendRoot, 'src', 'layouts');
    const sidebarPath = path.join(layoutDir, 'Sidebar.jsx');
    const dashboardLayoutPath = path.join(layoutDir, 'DashboardLayout.jsx');

    assert.ok(fs.existsSync(sidebarPath), 'Sidebar.jsx must exist');
    assert.ok(fs.existsSync(dashboardLayoutPath), 'DashboardLayout.jsx must exist');

    const sidebarContent = fs.readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarContent.includes('/dashboard'), 'Sidebar links to /dashboard');
    assert.ok(sidebarContent.includes('/exam-rescue'), 'Sidebar links to /exam-rescue');
    assert.ok(sidebarContent.includes('/lecture-to-learning'), 'Sidebar links to /lecture-to-learning');
    assert.ok(sidebarContent.includes('/subjects'), 'Sidebar links to /subjects');
    assert.ok(sidebarContent.includes('/settings'), 'Sidebar links to /settings');
  });

  it('7. Verifies all Phase 3 required pages exist with valid content', () => {
    const pagesDir = path.join(frontendRoot, 'src', 'pages');
    const expectedPages = [
      'DashboardPage.jsx',
      'ExamRescuePage.jsx',
      'LectureToLearningPage.jsx',
      'SubjectsPage.jsx',
      'SettingsPage.jsx',
      'LoginPage.jsx',
      'RegisterPage.jsx',
      'NotFoundPage.jsx',
      'HomePage.jsx',
    ];

    for (const page of expectedPages) {
      const fullPath = path.join(pagesDir, page);
      assert.ok(fs.existsSync(fullPath), `Page ${page} must exist`);
    }
  });

  it('8. Verifies AppRoutes protects authenticated dashboard routes', () => {
    const routesPath = path.join(frontendRoot, 'src', 'routes', 'AppRoutes.jsx');
    const content = fs.readFileSync(routesPath, 'utf-8');

    assert.ok(content.includes('ProtectedRoute'), 'ProtectedRoute must be used in AppRoutes');
    assert.ok(content.includes('DashboardLayout'), 'DashboardLayout must wrap authenticated views');
    assert.ok(content.includes('path="dashboard"'), 'Dashboard route configured');
    assert.ok(content.includes('path="exam-rescue"'), 'Exam rescue route configured');
    assert.ok(content.includes('path="lecture-to-learning"'), 'Lecture to learning route configured');
    assert.ok(content.includes('path="subjects"'), 'Subjects route configured');
    assert.ok(content.includes('path="settings"'), 'Settings route configured');
  });

  it('9. Verifies production build output is generated and non-empty', () => {
    const distPath = path.join(frontendRoot, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    assert.ok(fs.existsSync(indexPath), 'dist/index.html must exist');
    const indexHtml = fs.readFileSync(indexPath, 'utf-8');
    assert.ok(indexHtml.includes('<div id="root"></div>'), 'root div present in production index.html');
  });
});

