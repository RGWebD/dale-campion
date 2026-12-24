import { Suspense } from "react";
import { ComposeView } from "@/components/ComposeView";

export default function ComposePage() {
  return (
    <Suspense fallback={<p className="lede">Opening the writing desk…</p>}>
      <ComposeView />
    </Suspense>
  );
}
