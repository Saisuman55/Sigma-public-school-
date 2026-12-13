import { redirect } from "next/navigation";

export default function AdmissionsApplyRedirectPage() {
  redirect("/admissions#admission-form");
}
