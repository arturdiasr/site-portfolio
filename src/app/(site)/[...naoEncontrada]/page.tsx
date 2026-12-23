import { notFound } from "next/navigation";

// Qualquer endereço inexistente mostra a página de erro com o visual do site
export default function NaoEncontrada() {
  notFound();
}
