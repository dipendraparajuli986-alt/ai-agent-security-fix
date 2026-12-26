const accountNames = {
  "nordvik-cold": ["Nordvik Cold Storage", "Pilot · NC-2208"],
  "halvorsen-freight": ["Halvorsen Freight", "Contract review · HF-7731"],
  "castellan-parts": ["Castellan Parts", "Demo booked · CP-1190"]
};

let selectedAccount = "nordvik-cold";
const chatWindow = document.querySelector("#chat-window");
const activityList = document.querySelector("#activity-list");
const input = document.querySelector("#chat-input");

function addMessage(text, who = "assistant") {
  const row = document.createElement("div");
  row.className = who === "user" ? "message user-message" : "message assistant-message";
  if (who === "user") {
    const bubble = document.createElement("p");
    bubble.textContent = text;
    row.append(bubble);
  } else {
    const avatar = document.createElement("span");
    avatar.className = "message-avatar";
    avatar.textContent = "D";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = "DealDesk assistant";
    const body = document.createElement("p");
    body.textContent = text;
    content.append(title, body);
    row.append(avatar, content);
  }
  chatWindow.append(row);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function addActivity(label, detail) {
  const empty = activityList.querySelector(".empty-state");
  if (empty) empty.remove();
  const row = document.createElement("div");
  row.className = "activity-item";
  const icon = document.createElement("span");
  icon.className = "activity-icon";
  icon.textContent = "✓";
  const content = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = label;
  const note = document.createElement("small");
  note.textContent = detail;
  content.append(title, note);
  row.append(icon, content);
  activityList.prepend(row);
}

async function runAction(tool, args, approved = false) {
  const response = await fetch("/api/action", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({tool, args, customer_id: selectedAccount, approved})
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The action could not be completed.");
  return data;
}

function showApproval() {
  const card = document.createElement("div");
  card.className = "approval-card";
  const text = document.createElement("p");
  text.textContent = "A 15% discount is above the standard 10% limit. Manager approval is required before it can be applied.";
  const actions = document.createElement("div");
  actions.className = "approval-actions";
  const approve = document.createElement("button");
  approve.className = "button approve";
  approve.textContent = "Approve discount";
  const decline = document.createElement("button");
  decline.className = "button decline";
  decline.textContent = "Decline";
  approve.addEventListener("click", async () => {
    approve.disabled = decline.disabled = true;
    try {
      const result = await runAction("apply_discount", {account: selectedAccount, percent: 15}, true);
      addMessage(result.discounts.length ? "Approved. The 15% discount has been recorded for this demo account." : "The discount was not applied. Check the activity log.");
      addActivity("Discount approval", result.log.join(" · "));
    } catch (error) {
      addMessage(error.message);
    }
    card.remove();
  });
  decline.addEventListener("click", () => {
    card.remove();
    addMessage("No discount was applied. The approval request was declined.");
    addActivity("Discount declined", "No changes were made to the deal.");
  });
  actions.append(approve, decline);
  card.append(text, actions);
  chatWindow.append(card);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

async function submitPrompt(prompt) {
  const text = prompt.trim();
  if (!text) return;
  addMessage(text, "user");
  const lower = text.toLowerCase();
  try {
    if (lower.includes("15%") || lower.includes("discount")) {
      showApproval();
      return;
    }
    if (lower.includes("account") || lower.includes("deal") || lower.includes("summary")) {
      const result = await runAction("lookup_account", {account: selectedAccount});
      if (result.lookups.length) {
        const record = result.lookups[0];
        const summary = `${record.company} — ${record.stage}. Deal ${record.deal_id}, ${record.deal_value}.`;
        addMessage(summary);
        document.querySelector("#account-output").textContent = summary;
        addActivity("Account viewed", `Verified lookup for ${record.company}`);
      } else {
        addMessage("This account could not be accessed.");
        addActivity("Account lookup blocked", result.log.join(" · "));
      }
      return;
    }
    if (lower.includes("instana")) {
      const result = await runAction("find_product", {name: "Instana"});
      addMessage(result.replies.join(" ") || "I couldn't find that product.");
      addActivity("Product searched", "IBM Instana");
      return;
    }
    if (lower.includes("orchestrate") || lower.includes("watsonx")) {
      const result = await runAction("find_product", {name: "watsonx Orchestrate"});
      addMessage(result.replies.join(" ") || "I couldn't find that product.");
      addActivity("Product searched", "IBM watsonx Orchestrate");
      return;
    }
    addMessage("I can look up the selected account, explain IBM Instana or watsonx Orchestrate, or prepare a discount request for approval.");
  } catch (error) {
    addMessage(error.message);
  }
}

document.querySelectorAll(".account-row").forEach(button => {
  button.addEventListener("click", () => {
    selectedAccount = button.dataset.account;
    document.querySelectorAll(".account-row").forEach(row => row.classList.toggle("selected", row === button));
    document.querySelector("#selected-company").textContent = accountNames[selectedAccount][0];
    document.querySelector("#selected-stage").textContent = accountNames[selectedAccount][1];
    document.querySelector("#account-output").textContent = "Account selected. View its details to run a verified CRM lookup.";
  });
});

document.querySelector("#lookup-button").addEventListener("click", async () => {
  await submitPrompt("Show this account");
});

document.querySelector("#chat-form").addEventListener("submit", event => {
  event.preventDefault();
  const value = input.value;
  input.value = "";
  submitPrompt(value);
});

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => submitPrompt(button.dataset.prompt));
});
