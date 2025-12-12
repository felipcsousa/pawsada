import { redirect } from "next/navigation";

export default function PublicPage() {
  redirect("/settings/public-page");
}
