import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/session";
import AuthForm from "../AuthForm";

export const metadata = { title: "Регистрация" };

export default async function Page() {
  if (await currentUser()) redirect("/listings");
  return <AuthForm mode="register" />;
}
