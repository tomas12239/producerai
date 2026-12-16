import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import SignForm from "@/components/sign/form";
import { sanitizeAuthCallbackPath } from "@/lib/auth-callback-sanitizer";

const DEFAULT_BASE_ORIGIN = "https://www.producerai.art";

function sanitizeServerCallbackUrl(raw?: string): string | undefined {
  let allowedOrigin = DEFAULT_BASE_ORIGIN;
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    try {
      allowedOrigin = new URL(process.env.NEXT_PUBLIC_BASE_URL).origin;
    } catch {
      allowedOrigin = DEFAULT_BASE_ORIGIN;
    }
  }
  return (
    sanitizeAuthCallbackPath(raw, allowedOrigin, {
      allowAbsoluteUrl: Boolean(process.env.NEXT_PUBLIC_BASE_URL),
    }) ?? undefined
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl: string | undefined }>;
}) {
  const { callbackUrl } = await searchParams;
  const safeCallbackUrl = sanitizeServerCallbackUrl(callbackUrl);
  const session = await auth();
  if (session) {
    return redirect(safeCallbackUrl || "/");
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <a href="/" className="flex items-center gap-2 self-center font-medium">
          <div className="flex h-6 w-6 items-center justify-center rounded-md border text-primary-foreground overflow-hidden">
            <Image src="/logo.svg" alt="Producer AI logo" width={16} height={16} loading="lazy" />
          </div>
          {process.env.NEXT_PUBLIC_PROJECT_NAME || "Producer AI"}
        </a>
        <SignForm callbackUrl={safeCallbackUrl} />
      </div>
    </div>
  );
}
