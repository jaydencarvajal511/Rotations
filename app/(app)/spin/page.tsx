import type { Metadata } from "next";

import { SpinnerView } from "@/components/spinner/spinner-view";
import { listEntries } from "@/lib/supabase/entries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Spin",
};

export default async function SpinPage() {
  const supabase = await createClient();
  const [wantToListen, listened] = await Promise.all([
    listEntries(supabase, "want_to_listen"),
    listEntries(supabase, "listened"),
  ]);
  return <SpinnerView entries={[...wantToListen, ...listened]} />;
}
