"use client";

import { useEffect } from "react";

export function VipContactScript() {
  useEffect(() => {
    const options = document.querySelector(".opts");
    const custom = document.getElementById("custom");
    const other = document.querySelector<HTMLInputElement>("#other");
    const link = document.querySelector<HTMLAnchorElement>("#vip-contact");
    if (!options || !custom || !other || !link) return;

    function update() {
      const choice = options!.querySelector<HTMLInputElement>("input:checked")?.value;
      custom!.hidden = choice !== "Autre matière";
      const material = custom!.hidden ? choice : other!.value.trim();
      const message = "Bonjour SENOU Solutions, je souhaite une carte VIP personnalisable à partir de 39 900 F CFA."
        + (material ? " Matière souhaitée : " + material + "." : "") + " Pouvez-vous me proposer un devis ?";
      link!.href = "mailto:contact@senousolutions.com?" + new URLSearchParams({
        subject: "Demande de carte VIP personnalisable", body: message,
      }).toString().replaceAll("+", "%20");
    }

    function selectMaterial() {
      update();
      if (!custom!.hidden) other!.focus();
    }
    update();
    options.addEventListener("change", selectMaterial);
    other.addEventListener("input", update);
    return () => {
      options.removeEventListener("change", selectMaterial);
      other.removeEventListener("input", update);
    };
  }, []);
  return null;
}
