const storageKey = "poker-accounting-session";

const state = loadSession();

const elements = {
  sessionName: document.querySelector("#sessionName"),
  resetSession: document.querySelector("#resetSession"),
  playerForm: document.querySelector("#playerForm"),
  playerName: document.querySelector("#playerName"),
  buyIn: document.querySelector("#buyIn"),
  cashOut: document.querySelector("#cashOut"),
  transferForm: document.querySelector("#transferForm"),
  sellerPlayer: document.querySelector("#sellerPlayer"),
  buyerPlayer: document.querySelector("#buyerPlayer"),
  transferAmount: document.querySelector("#transferAmount"),
  playersTable: document.querySelector("#playersTable"),
  emptyState: document.querySelector("#emptyState"),
  totalBuyIns: document.querySelector("#totalBuyIns"),
  totalCashOuts: document.querySelector("#totalCashOuts"),
  tableDifference: document.querySelector("#tableDifference"),
  playerCount: document.querySelector("#playerCount"),
  exportCsv: document.querySelector("#exportCsv"),
  ledgerTitle: document.querySelector("#ledgerTitle"),
};

elements.sessionName.value = state.sessionName;
migratePlayers();

elements.playerForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = elements.playerName.value.trim();
  const buyIn = readMoney(elements.buyIn.value);
  const cashOut = readMoney(elements.cashOut.value);

  if (!name || buyIn < 0 || cashOut < 0 || (buyIn === 0 && cashOut === 0)) {
    return;
  }

  const existingPlayer = findPlayerByName(name);

  if (existingPlayer) {
    if (buyIn > 0) {
      addTransaction(existingPlayer, "buy-in", buyIn);
    }

    if (cashOut > 0) {
      setCashOut(existingPlayer, cashOut);
    }
  } else {
    const player = {
      id: crypto.randomUUID(),
      name,
      transactions: [],
    };

    if (buyIn > 0) {
      addTransaction(player, "buy-in", buyIn);
    }

    if (cashOut > 0) {
      setCashOut(player, cashOut);
    }

    state.players.push(player);
  }

  elements.playerForm.reset();
  elements.playerName.focus();
  persistAndRender();
});

elements.transferForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const seller = findPlayerById(elements.sellerPlayer.value);
  const buyer = findPlayerById(elements.buyerPlayer.value);
  const amount = readMoney(elements.transferAmount.value);

  if (!seller || !buyer || seller.id === buyer.id || amount <= 0) {
    return;
  }

  addTransfer(seller, buyer, amount);
  elements.transferAmount.value = "";
  persistAndRender();
});

elements.sellerPlayer.addEventListener("change", () => {
  if (elements.sellerPlayer.value !== elements.buyerPlayer.value) {
    return;
  }

  const nextBuyer = state.players.find((player) => player.id !== elements.sellerPlayer.value);
  elements.buyerPlayer.value = nextBuyer ? nextBuyer.id : "";
});

elements.sessionName.addEventListener("input", () => {
  state.sessionName = elements.sessionName.value.trim();
  saveSession();
});

elements.resetSession.addEventListener("click", () => {
  const shouldReset = confirm("Start a new poker session and clear this ledger?");
  if (!shouldReset) {
    return;
  }

  state.sessionName = "";
  state.players = [];
  elements.sessionName.value = "";
  persistAndRender();
});

elements.exportCsv.addEventListener("click", () => {
  const rows = [
    ["Session", state.sessionName || "Untitled session"],
    [],
    ["Player", "Total buy-ins", "Cash-out", "Net"],
    ...state.players.map((player) => {
      const totals = playerTotals(player);

      return [
        player.name,
        moneyValue(totals.buyIn),
        moneyValue(totals.cashOut),
        moneyValue(totals.net),
      ];
    }),
    [],
    ["Player", "Type", "Amount"],
    ...state.players.flatMap((player) =>
      player.transactions.map((transaction) => [
        player.name,
        transactionLabel(transaction),
        moneyValue(transaction.amount),
      ])
    ),
  ];

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${slugify(state.sessionName || "poker-accounting")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
});

elements.playersTable.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove]");
  const buyInButton = event.target.closest("[data-buy-in]");
  const cashOutButton = event.target.closest("[data-cash-out]");
  const editTransactionButton = event.target.closest("[data-transaction-index].edit-transaction");
  const removeTransactionButton = event.target.closest("[data-transaction-index].remove-transaction");

  if (removeButton) {
    state.players = state.players.filter((player) => player.id !== removeButton.dataset.remove);
    persistAndRender();
    return;
  }

  if (buyInButton) {
    const player = findPlayerById(buyInButton.dataset.buyIn);
    
    if (!player) {
      return;
    }

    const amount = promptForMoney(`Add buy-in for ${player.name}`);

    if (amount === null) {
      return;
    }

    addTransaction(player, "buy-in", amount);
    persistAndRender();
    return;
  }

  if (cashOutButton) {
    const player = findPlayerById(cashOutButton.dataset.cashOut);
    
    if (!player) {
      return;
    }

    const amount = promptForMoney(`Set cash-out for ${player.name}`, currentCashOut(player));

    if (amount === null) {
      return;
    }

    setCashOut(player, amount);
    persistAndRender();
    return;
  }

  if (editTransactionButton) {
    const player = findPlayerById(editTransactionButton.dataset.playerId);
    const transactionIndex = parseInt(editTransactionButton.dataset.transactionIndex, 10);
    const transaction = player.transactions[transactionIndex];

    if (!transaction) {
      return;
    }

    const newAmount = promptForMoney(`Edit ${transactionLabel(transaction).toLowerCase()}`, transaction.amount);

    if (newAmount === null || newAmount === transaction.amount) {
      return;
    }

    if (newAmount === 0) {
      player.transactions.splice(transactionIndex, 1);
    } else {
      transaction.amount = newAmount;
    }

    persistAndRender();
    return;
  }

  if (removeTransactionButton) {
    const player = findPlayerById(removeTransactionButton.dataset.playerId);
    const transactionIndex = parseInt(removeTransactionButton.dataset.transactionIndex, 10);

    if (player.transactions[transactionIndex]) {
      player.transactions.splice(transactionIndex, 1);
      persistAndRender();
    }
  }
});

function render() {
  migratePlayers();

  const totalBuyIns = state.players.reduce((total, player) => total + playerTotals(player).buyIn, 0);
  const totalCashOuts = state.players.reduce((total, player) => total + playerTotals(player).cashOut, 0);
  const difference = totalCashOuts - totalBuyIns;

  elements.totalBuyIns.textContent = formatMoney(totalBuyIns);
  elements.totalCashOuts.textContent = formatMoney(totalCashOuts);
  elements.tableDifference.textContent = formatMoney(difference);
  elements.playerCount.textContent = state.players.length.toString();
  elements.emptyState.hidden = state.players.length > 0;
  renderTransferOptions();

  elements.playersTable.innerHTML = state.players
    .map((player) => {
      const totals = playerTotals(player);
      const net = totals.net;
      const rowClass = net > 0 ? "row-win" : net < 0 ? "row-loss" : "row-even";
      const netClass = net >= 0 ? "net-win" : "net-loss";
      const cashOutLabel = totals.cashOut > 0 ? "Update cash-out" : "Cash out";

      return `
        <tr class="${rowClass}">
          <td>${escapeHtml(player.name)}</td>
          <td>${formatMoney(totals.buyIn)}</td>
          <td>${formatMoney(totals.cashOut)}</td>
          <td class="${netClass}">${formatMoney(net)}</td>
          <td>
            <div class="row-actions">
              <button class="secondary small" type="button" data-buy-in="${player.id}">Buy in more</button>
              <button class="secondary small" type="button" data-cash-out="${player.id}">${cashOutLabel}</button>
              <button class="remove small" type="button" data-remove="${player.id}">Remove</button>
            </div>
          </td>
        </tr>
        <tr class="history-row">
          <td colspan="5">
            <div class="history-list" aria-label="${escapeHtml(player.name)} transactions">
              ${renderTransactions(player)}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function persistAndRender() {
  saveSession();
  render();
}

function loadSession() {
  const fallback = { sessionName: "", players: [] };
  const raw = localStorage.getItem(storageKey);

  if (!raw) {
    return fallback;
  }

  try {
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function saveSession() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function migratePlayers() {
  state.players = state.players.map((player) => {
    if (Array.isArray(player.transactions)) {
      return player;
    }

    const transactions = [];
    const buyIn = Number(player.buyIn) || 0;
    const cashOut = Number(player.cashOut) || 0;

    if (buyIn > 0) {
      transactions.push(createTransaction("buy-in", buyIn));
    }

    if (cashOut > 0) {
      transactions.push(createTransaction("cash-out", cashOut));
    }

    return {
      id: player.id || crypto.randomUUID(),
      name: player.name || "Unnamed player",
      transactions,
    };
  });
}

function addTransaction(player, type, amount) {
  player.transactions.push(createTransaction(type, amount));
}

function addTransfer(seller, buyer, amount) {
  addTransaction(seller, "transfer-out", amount, buyer.name);
  addTransaction(buyer, "transfer-in", amount, seller.name);
}

function createTransaction(type, amount, relatedPlayer = "") {
  return {
    id: crypto.randomUUID(),
    type,
    amount,
    relatedPlayer,
  };
}

function setCashOut(player, amount) {
  player.transactions = player.transactions.filter((transaction) => transaction.type !== "cash-out");

  if (amount > 0) {
    addTransaction(player, "cash-out", amount);
  }
}

function playerTotals(player) {
  const buyIn = player.transactions
    .reduce((total, transaction) => total + buyInAmount(transaction), 0);
  const cashOut = currentCashOut(player);

  return {
    buyIn,
    cashOut,
    net: cashOut - buyIn,
  };
}

function buyInAmount(transaction) {
  if (transaction.type === "buy-in" || transaction.type === "transfer-in") {
    return transaction.amount;
  }

  if (transaction.type === "transfer-out") {
    return -transaction.amount;
  }

  return 0;
}

function currentCashOut(player) {
  return player.transactions
    .filter((transaction) => transaction.type === "cash-out")
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function renderTransactions(player) {
  if (player.transactions.length === 0) {
    return `<span class="history-empty">No transactions recorded.</span>`;
  }

  let buyInCount = 0;

  return player.transactions
    .map((transaction, index) => {
      const label = transaction.type === "buy-in" ? `Buy-in ${++buyInCount}` : transactionLabel(transaction);
      const playerId = player.id;
      const canEdit = transaction.type === "buy-in" || transaction.type === "cash-out";

      return `
        <span class="history-pill ${transaction.type}">
          <div class="pill-content">
            <div>
              ${escapeHtml(label)}
              <strong>${formatMoney(transaction.amount)}</strong>
            </div>
            <div class="pill-actions">
              ${canEdit ? `<button class="edit-transaction" type="button" data-player-id="${playerId}" data-transaction-index="${index}" title="Edit">✎</button>` : ''}
              <button class="remove-transaction" type="button" data-player-id="${playerId}" data-transaction-index="${index}" title="Remove">×</button>
            </div>
          </div>
        </span>
      `;
    })
    .join("");
}

function renderTransferOptions() {
  const selectedSeller = elements.sellerPlayer.value;
  const selectedBuyer = elements.buyerPlayer.value;
  const options = state.players
    .map((player) => `<option value="${player.id}">${escapeHtml(player.name)}</option>`)
    .join("");
  const hasEnoughPlayers = state.players.length >= 2;

  elements.sellerPlayer.innerHTML = options;
  elements.buyerPlayer.innerHTML = options;
  elements.sellerPlayer.disabled = !hasEnoughPlayers;
  elements.buyerPlayer.disabled = !hasEnoughPlayers;
  elements.transferAmount.disabled = !hasEnoughPlayers;

  if (state.players.some((player) => player.id === selectedSeller)) {
    elements.sellerPlayer.value = selectedSeller;
  }

  if (state.players.some((player) => player.id === selectedBuyer)) {
    elements.buyerPlayer.value = selectedBuyer;
  } else if (state.players[1]) {
    elements.buyerPlayer.value = state.players[1].id;
  }

  if (elements.sellerPlayer.value === elements.buyerPlayer.value) {
    const nextBuyer = state.players.find((player) => player.id !== elements.sellerPlayer.value);
    elements.buyerPlayer.value = nextBuyer ? nextBuyer.id : "";
  }
}

function transactionLabel(transaction) {
  if (transaction.type === "buy-in") {
    return "Buy-in";
  }

  if (transaction.type === "cash-out") {
    return "Cash-out";
  }

  if (transaction.type === "transfer-in") {
    return `Bought from ${transaction.relatedPlayer}`;
  }

  if (transaction.type === "transfer-out") {
    return `Sold to ${transaction.relatedPlayer}`;
  }

  return "Transaction";
}

function findPlayerById(id) {
  return state.players.find((player) => player.id === id);
}

function findPlayerByName(name) {
  return state.players.find((player) => player.name.toLowerCase() === name.toLowerCase());
}

function promptForMoney(label, currentValue = 0) {
  const value = prompt(`${label}:`, currentValue > 0 ? moneyValue(currentValue) : "");

  if (value === null) {
    return null;
  }

  const amount = readMoney(value);

  if (amount <= 0) {
    alert("Enter an amount greater than 0.");
    return null;
  }

  return amount;
}

function readMoney(value) {
  const amount = Number.parseFloat(value || "0");
  return Number.isFinite(amount) ? amount : 0;
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function moneyValue(amount) {
  return amount.toFixed(2);
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

render();
