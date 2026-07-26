import { signIn } from "@/auth";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export const metadata = {
  title: "Sign In — The State of Compute",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/admin");

  const { error } = await searchParams;
  const isDev = process.env.NODE_ENV === "development";

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: "var(--color-bg)" }}>

      {/* Masthead */}
      <div className="text-center mb-12">
        <p className="font-mono text-xs uppercase tracking-widest mb-3"
          style={{ color: "var(--color-muted)" }}>
          A publication · Est. 2026
        </p>
        <h1 className="font-display text-4xl font-bold mb-2"
          style={{ color: "var(--color-text)" }}>
          The State of Compute
        </h1>
        <p className="font-mono text-xs uppercase tracking-widest"
          style={{ color: "var(--color-muted)" }}>
          Written by humans
        </p>
        <div className="mt-4 h-px w-48 mx-auto" style={{ backgroundColor: "var(--color-border)" }} />
      </div>

      {/* Login card */}
      <div className="w-full max-w-sm rounded border p-8"
        style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>

        <p className="font-mono text-xs uppercase tracking-widest text-center mb-6"
          style={{ color: "var(--color-muted)" }}>
          Author access
        </p>

        {error && (
          <p className="font-mono text-xs text-center mb-4 p-3 rounded border"
            style={{ color: "#C49090", borderColor: "#CCA0A0", backgroundColor: "#F5EBEB" }}>
            Access denied. This area is restricted to the author.
          </p>
        )}

        {/* Google sign-in */}
        <form action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/admin" });
        }}>
          <button
            type="submit"
            className="w-full py-3 px-4 rounded border font-mono text-sm uppercase tracking-wide transition-colors cursor-pointer"
            style={{
              backgroundColor: "var(--color-bg)",
              borderColor: "var(--color-border)",
              color: "var(--color-text)",
            }}
          >
            Sign in with Google
          </button>
        </form>

        {/* Dev bypass */}
        {isDev && (
          <form className="mt-4"
            action={async (formData: FormData) => {
              "use server";
              const bypass = formData.get("bypass") as string;
              await signIn("dev-bypass", { bypass, redirectTo: "/admin" });
            }}>
            <div className="mt-4 pt-4" style={{ borderTop: "1px solid var(--color-border)" }}>
              <p className="font-mono text-xs mb-2" style={{ color: "var(--color-muted)" }}>
                Dev bypass
              </p>
              <input
                name="bypass"
                type="text"
                placeholder="bypass key"
                className="w-full px-3 py-2 rounded border font-mono text-sm mb-2 outline-none"
                style={{
                  backgroundColor: "var(--color-bg)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text)",
                }}
              />
              <button
                type="submit"
                className="w-full py-2 px-4 rounded border font-mono text-xs uppercase tracking-wide cursor-pointer"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-secondary)",
                }}
              >
                Bypass (dev only)
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
