import Link from "next/link";
import { authHeaders, requireAdmin } from "../../../lib/session";
import { getData } from "../../../lib/api";
import { ApiError } from "../../states";
import styles from "../editor.module.css";
import Users, { type Account } from "./Users";

export const metadata = { title: "Пользователи" };

export default async function UsersPage() {
  await requireAdmin();
  const users = await getData<Account[]>("users", await authHeaders());
  if (!users) return <ApiError />;

  return (
    <div className={styles.panel}>
      <Link href="/backoffice">Бэкофис</Link>
      <div className={styles.heading}><h1>Пользователи</h1></div>
      <Users users={users} />
    </div>
  );
}
