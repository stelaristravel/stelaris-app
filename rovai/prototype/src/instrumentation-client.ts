// Runs in the browser before React hydrates (Next.js instrumentation-client).
// Puts the saved app brand on <html> early, without a <script> tag inside the React tree.
import { bootBrand } from "@/lib/brand";

bootBrand();
