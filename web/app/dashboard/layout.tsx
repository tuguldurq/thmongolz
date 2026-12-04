import { DashboardShell } from '@/components/dashboard-shell';
import './dashboard.css';

export const metadata = { title: 'Dashboard', robots: { index: false, follow: false } };
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
