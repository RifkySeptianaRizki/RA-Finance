import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";

export default function AuthErrorPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <Logo />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Tautan tidak valid</h1>
        <p className="max-w-sm text-muted-foreground">
          Maaf, tautan verifikasi tidak valid atau sudah kedaluwarsa. Silakan
          coba masuk atau daftar ulang.
        </p>
      </div>
      <Button asChild>
        <Link href="/login">Kembali ke halaman masuk</Link>
      </Button>
    </main>
  );
}
