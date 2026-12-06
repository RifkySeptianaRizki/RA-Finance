import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Calendar, Loader2, Tags, User } from "lucide-react";
import {
  useCategories,
  useProfile,
  useUpdateProfile,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import { computeCycleWindow, formatPeriodRange } from "@/lib/format";
import { CategoriesView } from "@/components/categories/categories-view";
import { InstallPWAButton } from "@/components/pwa/install-pwa-button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type SettingsTab = "profile" | "categories";

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: SettingsTab =
    searchParams.get("tab") === "categories" ? "categories" : "profile";
  const [activeTab, setActiveTab] = React.useState<SettingsTab>(initialTab);

  React.useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "categories" || paramTab === "profile") {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const { data: profile, isLoading: profileLoading } = useProfile();
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError,
    error,
    refetch,
  } = useCategories();
  const updateProfile = useUpdateProfile();
  const submitGuard = useSubmitGuard();

  const [fullName, setFullName] = React.useState("");
  const [cycleStartDay, setCycleStartDay] = React.useState<number>(1);

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setCycleStartDay(profile.cycle_start_day ?? 1);
    }
  }, [profile]);

  const previewWindow = React.useMemo(
    () => computeCycleWindow(cycleStartDay),
    [cycleStartDay],
  );
  const previewLabel = React.useMemo(
    () =>
      formatPeriodRange(previewWindow.start, previewWindow.end, cycleStartDay),
    [previewWindow.start, previewWindow.end, cycleStartDay],
  );

  function onTabChange(next: string) {
    const tab: SettingsTab = next === "categories" ? "categories" : "profile";
    setActiveTab(tab);
    setSearchParams(tab === "profile" ? {} : { tab }, { replace: true });
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!submitGuard.canAttempt()) return;
    await submitGuard.run(async () => {
      try {
        await updateProfile.mutateAsync({
          full_name: fullName.trim() || null,
          cycle_start_day: cycleStartDay,
        });
        toast.success("Profil Diperbarui", {
          ...submitGuard.toastProps("profile-form-toast"),
          description: `Profil & reset tanggal ${cycleStartDay} disimpan.`,
        });
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Memperbarui", {
          ...submitGuard.toastProps("profile-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
          Kelola profil akun, siklus bulanan, dan kategori transaksi Anda
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto h-10 items-center rounded-full border border-white/15 bg-white/[0.06] p-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
          <TabsTrigger
            value="profile"
            className="justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white/70 transition-all data-[state=active]:bg-primary data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_4px_12px_rgba(194,241,60,0.3)]"
          >
            <User className="h-3.5 w-3.5" />
            Profil
          </TabsTrigger>
          <TabsTrigger
            value="categories"
            className="justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white/70 transition-all data-[state=active]:bg-primary data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_4px_12px_rgba(194,241,60,0.3)]"
          >
            <Tags className="h-3.5 w-3.5" />
            Kategori
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-white/[0.02] p-4 sm:p-6 backdrop-blur-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.16)] space-y-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/15 text-primary">
                <User className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-foreground">
                  Profil Akun
                </h2>
                <p className="truncate text-xs sm:text-[13px] text-muted-foreground">
                  {profile?.email ?? "Memuat akun..."}
                </p>
              </div>
            </div>

            {profileLoading ? (
              <Skeleton className="h-11 w-full rounded-2xl" />
            ) : (
              <form
                onSubmit={(e) => void saveProfile(e)}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email">Alamat Email</Label>
                    <Input
                      id="profile-email"
                      value={profile?.email ?? ""}
                      disabled
                      readOnly
                      className="border-white/10 bg-white/[0.03]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-fullname">Nama Lengkap</Label>
                    <Input
                      id="profile-fullname"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      maxLength={100}
                    />
                  </div>
                </div>

                <div className="border-t border-white/10 pt-5 space-y-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <div className="min-w-0 flex-1 space-y-1">
                      <Label
                        htmlFor="profile-cycle-day"
                        className="flex items-center gap-2 text-sm font-semibold text-foreground"
                      >
                        <Calendar className="h-4 w-4 shrink-0 text-primary" />
                        Tanggal Reset Siklus Bulanan
                      </Label>
                      <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                        Mengatur tanggal mulai perhitungan pemasukan,
                        pengeluaran, dan anggaran (misalnya sesuai tanggal
                        gajian).
                      </p>
                    </div>
                    <div className="w-full shrink-0 sm:w-52">
                      <Select
                        value={String(cycleStartDay)}
                        onValueChange={(value) =>
                          setCycleStartDay(Number(value))
                        }
                      >
                        <SelectTrigger
                          id="profile-cycle-day"
                          className="bg-white/[0.05]"
                        >
                          <SelectValue placeholder="Pilih tanggal reset" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(
                            (day) => (
                              <SelectItem key={day} value={String(day)}>
                                {day === 1
                                  ? "Tanggal 1 (Awal bulan)"
                                  : `Setiap tanggal ${day}`}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-xs sm:text-[13px]">
                    <span className="whitespace-nowrap text-white/75">
                      Periode aktif
                    </span>
                    <span className="whitespace-nowrap font-semibold text-primary tabular-nums">
                      {previewLabel}
                    </span>
                  </div>

                  {cycleStartDay > 28 && (
                    <p className="text-xs text-muted-foreground">
                      Pada bulan yang lebih pendek, pergantian siklus otomatis
                      menyesuaikan tanggal terakhir bulan tersebut.
                    </p>
                  )}
                </div>

                <div className="flex justify-end border-t border-white/10 pt-4">
                  <Button
                    type="submit"
                    disabled={updateProfile.isPending || submitGuard.locked}
                    className="w-full sm:w-auto sm:px-6"
                  >
                    {updateProfile.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {submitGuard.cooldownSec > 0
                      ? `Tunggu ${submitGuard.cooldownSec} dtk...`
                      : "Simpan profil"}
                  </Button>
                </div>
              </form>
            )}
          </div>
          <InstallPWAButton variant="card" className="mt-4" />
        </TabsContent>

        <TabsContent value="categories" className="mt-5">
          {categoriesLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-40" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Skeleton className="h-20 rounded-2xl" />
                <Skeleton className="h-20 rounded-2xl" />
              </div>
            </div>
          ) : isError ? (
            <Card className="p-6 text-center space-y-3">
              <p className="font-semibold text-destructive">
                Gagal memuat kategori
              </p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "Terjadi kesalahan."}
              </p>
              <Button onClick={() => void refetch()} size="sm">
                Coba lagi
              </Button>
            </Card>
          ) : (
            <CategoriesView categories={categories} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
