"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

/** Shape returned to the client form (undefined return = redirected away). */
export type AuthResult = { error?: string; message?: string };

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

/** Map Supabase's English auth errors to friendly Indonesian copy. */
function translate(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "Email atau kata sandi salah.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Email ini sudah terdaftar. Silakan masuk.";
  if (m.includes("email not confirmed"))
    return "Email belum diverifikasi. Cek kotak masuk kamu.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  if (m.includes("password")) return "Kata sandi tidak valid (minimal 6 karakter).";
  return msg;
}

export async function login(values: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = values.email?.trim();
  const password = values.password;
  if (!email || !password)
    return { error: "Email dan kata sandi wajib diisi." };

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: translate(error.message) };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(values: {
  email: string;
  password: string;
  confirm: string;
}): Promise<AuthResult> {
  const email = values.email?.trim();
  const { password, confirm } = values;

  if (!email || !password)
    return { error: "Email dan kata sandi wajib diisi." };
  if (password.length < 6) return { error: "Kata sandi minimal 6 karakter." };
  if (password !== confirm)
    return { error: "Konfirmasi kata sandi tidak cocok." };

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm` },
  });
  if (error) return { error: translate(error.message) };

  // When email confirmation is enabled, no session is returned yet.
  if (!data.session) {
    return {
      message:
        "Akun berhasil dibuat! Cek email kamu untuk verifikasi, lalu masuk.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
