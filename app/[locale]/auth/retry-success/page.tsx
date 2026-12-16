import type { Metadata } from "next";

import AuthRetrySuccess from "@/components/sign/auth-retry-success";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthRetrySuccessPage() {
  return <AuthRetrySuccess />;
}
