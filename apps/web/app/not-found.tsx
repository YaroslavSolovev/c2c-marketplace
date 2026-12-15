import { BackLink } from "./states";

export default function NotFound() {
  return <section className="empty"><h1>Страница не найдена</h1><BackLink /></section>;
}
