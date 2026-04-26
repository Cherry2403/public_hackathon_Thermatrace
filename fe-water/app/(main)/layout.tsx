import { NavBar } from "@/components/layout/NavBar";
import { ToastProvider } from "@/components/ui/Toast";
import { AlertCountProvider } from "@/components/ui/AlertCountContext";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AlertCountProvider>
      <ToastProvider>
        <NavBar />
        <main className="flex flex-1 flex-col">{children}</main>
      </ToastProvider>
    </AlertCountProvider>
  );
}
