(() => {
  const form = document.getElementById("message-form");
  const input = document.getElementById("message");
  const status = document.getElementById("form-status");
  const submit = document.getElementById("submit-button");
  const total = document.getElementById("total-count");
  const approvedCount = document.getElementById("approved-count");
  const list = document.getElementById("message-list");
  const charCount = document.getElementById("char-count");
  const config = window.ANTIH_CONFIG || {};
  let client = null;

  input.addEventListener("input", () => {
    charCount.textContent = `${input.value.length}/500`;
  });

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? "#b42318" : "#187044";
  }

  function renderMessages(rows) {
    list.replaceChildren();
    if (!rows || rows.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Todavía no hay mensajes publicados. ¡Puedes ser el primero!";
      list.appendChild(empty);
      return;
    }
    rows.forEach((row) => {
      const card = document.createElement("article");
      card.className = "message-card";
      const label = document.createElement("small");
      label.textContent = "APOYO A LA CAMPAÑA";
      const paragraph = document.createElement("p");
      paragraph.textContent = row.message; // textContent evita interpretar HTML enviado por visitantes.
      card.append(label, paragraph);
      list.appendChild(card);
    });
  }

  async function loadMessages() {
    if (!client) {
      total.textContent = "—";
      approvedCount.textContent = "0";
      renderMessages([]);
      showStatus("La web está preparada. Falta conectar la base de datos siguiendo el archivo LEEME.");
      return;
    }
    const { data, error } = await client
      .from("public_messages")
      .select("id, message, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      renderMessages([]);
      showStatus("No se pudieron cargar los mensajes. Revisa la configuración de Supabase.", true);
      return;
    }
    renderMessages(data || []);
    const { count, error: countError } = await client
      .from("public_messages")
      .select("*", { count: "exact", head: true });
    if (!countError) {
      total.textContent = String(count ?? 0);
      approvedCount.textContent = String(count ?? 0);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (message.length < 5 || message.length > 500) {
      showStatus("Escribe un mensaje de entre 5 y 500 caracteres.", true);
      return;
    }
    if (!client) {
      showStatus("La base de datos todavía no está conectada. Sigue las instrucciones del archivo LEEME.", true);
      return;
    }
    submit.disabled = true;
    submit.textContent = "ENVIANDO...";
    const { error } = await client.from("messages").insert({ message });
    submit.disabled = false;
    submit.textContent = "ENVIAR MENSAJE ↗";
    if (error) {
      showStatus("No se pudo enviar. Inténtalo más tarde.", true);
      return;
    }
    input.value = "";
    charCount.textContent = "0/500";
    showStatus("¡Gracias! Tu mensaje queda pendiente de revisión antes de publicarse.");
  });

  const configured = config.supabaseUrl &&
    config.supabaseAnonKey &&
    !config.supabaseUrl.includes("PEGA_AQUI") &&
    !config.supabaseAnonKey.includes("PEGA_AQUI") &&
    window.supabase;

  if (configured) {
    client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
  }
  loadMessages();
})();
