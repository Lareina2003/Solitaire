
const SUITS = ["hearts", "diamonds", "clubs", "spades"];
const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

let timer = 0;
let timerInterval = null;

let history = [];

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60); //seconds by 60 to get how many whole minutes.
  const secs = seconds % 60; // remainder gives the seconds left after removing whole minutes.
  return `${mins}:${secs.toString().padStart(2,"0")}`; //Turns the seconds into a string.Ensures it’s always 2 digits by adding a leading 0 if needed.
}






SUITS.forEach(suit => {
  const fDiv = document.getElementById("foundation-" + suit); //"foundation-hearts","foundation-diamonds","foundation-clubs","foundation-spades"
  fDiv.addEventListener("dragover", e => {
    if (canDropOnFoundation(selection, suit)) {//if true then e.preventDefault
      e.preventDefault();//tells the browser: “Yes, dropping is allowed here.”
    }
  });
  fDiv.addEventListener("dragenter", e => { //Triggered when the dragged card first enters the foundation area.
    if (canDropOnFoundation(selection, suit)) {
      fDiv.classList.add("highlight");
    }
  });
  fDiv.addEventListener("dragleave", e => {//Triggered when the dragged card leaves the foundation pile area.
    fDiv.classList.remove("highlight");
  });
  fDiv.addEventListener("drop", e => {//Triggered when you actually drop the card.
    fDiv.classList.remove("highlight");
    dropOnFoundation(e, suit);//moves the card to the foundation pile (if rules allow it).
  });
});

function canDropOnFoundation(selection, suit) {
  if (!selection || selection.cards.length !== 1) return false; // Checks A card is actually being dragged (selection exists).Only one card is being dragged (can’t drag a stack into foundations).
  const card = selection.cards[0];//Gets the dragged card
  const fPile = foundations[suit];//Gets the current pile for the foundation suit
  if (card.suit !== suit) return false;//Foundation piles are suit-specific.(you can only drop ♥ cards on the hearts pile.)
  if (fPile.length === 0) return card.value === 1; // must be Ace
  return fPile[fPile.length-1].value === card.value - 1; //Check if the dragged card is exactly 1 higher than the top card.
}

function saveState() {
  const snapshot = {
    //stock, waste, foundations, and tableau are arrays of objects (cards).
    //If you just stored them directly, later changes would also change your history
    //JSON.stringify turns the array/object into a string, and JSON.parse turns it back into a new object/array
    stock: JSON.parse(JSON.stringify(stock)),
    waste: JSON.parse(JSON.stringify(waste)),
    foundations: JSON.parse(JSON.stringify(foundations)),
    tableau: JSON.parse(JSON.stringify(tableau)),
    score: score,
    timer: timer
  };
  history.push(snapshot);//Adds this snapshot at the end of the history array so that undoMove() can look at history.pop() and restore the last saved state.
}
function undoMove() {
  if (history.length === 0) return;

  const last = history.pop();//.pop() removes the most recent snapshot from the history array and returns it.

  stock = last.stock;
  waste = last.waste;
  foundations = last.foundations;
  tableau = last.tableau;
  score = last.score;

  document.getElementById("score").innerText = score;//update score
  document.getElementById("timer").innerText = formatTime(timer);//update time

  render();//Calls the rendering function so the piles, cards, etc., visually match the restored game state.

  // Penalty for undo (optional)
  updateScore(-2);
}





let stock = [];
let waste = [];
let foundations = { hearts: [], diamonds: [], clubs: [], spades: [] };
let tableau = [[],[],[],[],[],[],[]];
let selection = null;


function newGame() {
  const deck = shuffle(makeDeck());
  stock = [];
  waste = [];
  foundations = { hearts: [], diamonds: [], clubs: [], spades: [] };
  tableau = [[],[],[],[],[],[],[]];
  selection = null;

  //Reset Score
  score = 0;
  document.getElementById("score").innerText = score;

  // Deal tableau
  let index = 0;
  for (let pile = 0; pile < 7; pile++) {
    for (let c = 0; c <= pile; c++) {
      const card = deck[index++];
      tableau[pile].push({ ...card, faceUp: c === pile });//Only the last card in each pile is faceUp (visible)
    }
  }

  // Remaining cards go to stock
  stock = deck.slice(index).map(c => ({ ...c, faceUp: false }));

   timer = 0;
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timer++;
    document.getElementById("timer").innerText = formatTime(timer);
  }, 1000);

  render();
}
let score = 0;

function updateScore(points) {
  score += points;
  document.getElementById("score").innerText = score;
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2,"0")}`;
}


function makeDeck() {
  const deck = [];
  for (let s of SUITS) {
    for (let i = 0; i < RANKS.length; i++) {
      deck.push({ suit: s, rank: RANKS[i], value: i+1 });
    }
  }
  return deck;
}

function shuffle(deck) {
  let a = deck.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}


function drawFromStock() {
  saveState();
  if (stock.length > 0) {
    const card = { ...stock.shift(), faceUp: true };
    waste.unshift(card);
     updateScore(-1); 
  } else {
    stock = waste.reverse().map(c => ({ ...c, faceUp: false }));
    waste = [];
  }
  render();
}


function render() {
  renderPile(document.getElementById("stock"), stock, "stock");
  renderPile(document.getElementById("waste"), waste, "waste");

  for (let s of SUITS) {
    renderPile(document.getElementById("foundation-" + s), foundations[s], "foundation");
  }

  renderTableau();
  checkWin();
}

function renderPile(container, cards, type) {
  container.innerHTML = "";

  if (type === "stock") {
    if (cards.length > 0) container.appendChild(makeCardDiv({ faceUp: false }));
    return;
  }

  if (type === "waste") {
    if (cards.length > 0) {
      const topCard = cards[0];
      const div = makeCardDiv(topCard);
      div.draggable = true;
      div.addEventListener("dragstart", e => startDragFromWaste(e));
      div.addEventListener("dblclick", () => autoMoveWasteToFoundation());
      container.appendChild(div);
    }
    return;
  }

  if (type === "foundation") {
    if (cards.length > 0) container.appendChild(makeCardDiv(cards[cards.length-1]));
    return;
  }
}

function renderTableau() {
  const tableauDiv = document.getElementById("tableau");
  tableauDiv.innerHTML = "";

  tableau.forEach((pile, pileIdx) => {
    const pileDiv = document.createElement("div");
    pileDiv.className = "pile";

    pile.forEach((card, cardIdx) => {
      const div = makeCardDiv(card);
      div.style.top = (cardIdx * 25) + "px";
      div.style.zIndex = cardIdx;

      // Click top face-down card to flip
      div.addEventListener("click", () => {
        if (!card.faceUp && cardIdx === pile.length - 1) {
          card.faceUp = true;
          render();
        }
      });

      // Make all face-up cards draggable as a stack
  if (card.faceUp) {
    div.draggable = true;
    div.addEventListener("dragstart", e => startDrag(e, pileIdx, cardIdx));
  }

      pileDiv.appendChild(div);
    });

    pileDiv.addEventListener("dragover", e => {
  if (canDropOnTableau(selection, pileIdx)) {
    e.preventDefault(); // allow drop
  }
});

pileDiv.addEventListener("dragenter", e => {
  if (canDropOnTableau(selection, pileIdx)) {
    pileDiv.classList.add("highlight");
  }
});

pileDiv.addEventListener("dragleave", e => {
  pileDiv.classList.remove("highlight");
});

pileDiv.addEventListener("drop", e => {
  pileDiv.classList.remove("highlight");
  dropOnTableau(e, pileIdx);
});

    tableauDiv.appendChild(pileDiv);
  });
}

function canDropOnTableau(selection, destPileIdx) {
  if (!selection) return false;
  const destPile = tableau[destPileIdx];
  const movingCard = selection.cards[0];
  const topDest = destPile[destPile.length - 1];

  if (destPile.length === 0) return movingCard.value === 13; // only King
  return topDest.faceUp &&
         topDest.value === movingCard.value + 1 &&
         isOppositeColor(topDest.suit, movingCard.suit);
}



function makeCardDiv(card) {
  const div = document.createElement("div");
  div.className = "card " + (card.faceUp ? "" : "back");

  if (card.faceUp && card.suit) {
    div.innerText = "";

    // Top-left
    const topLeft = document.createElement("div");
    topLeft.className = "corner top-left";
    topLeft.innerText = card.rank + symbol(card.suit);
    div.appendChild(topLeft);

    // Bottom-right
    const bottomRight = document.createElement("div");
    bottomRight.className = "corner bottom-right";
    bottomRight.innerText = card.rank + symbol(card.suit);
    div.appendChild(bottomRight);

    if (card.suit === "hearts" || card.suit === "diamonds") div.classList.add("red");
  }

  return div;
}

function symbol(suit) {
  return { hearts:"♥", diamonds:"♦", clubs:"♣", spades:"♠" }[suit];
}


function startDrag(e, pileIdx, cardIdx) {
  selection = {
    from: "tableau",
    pileIdx,
    cardIdx,
    cards: tableau[pileIdx].slice(cardIdx) // all cards from this one down
  };
  e.dataTransfer.setData("text/plain", "drag");
}

function startDragFromWaste(e) {
  if (waste.length === 0) return;
  selection = { from: "waste", cards: [waste[0]] };
  e.dataTransfer.setData("text/plain", "drag");
}

function dropOnTableau(e, destPileIdx) {
  saveState();//Saves the current game state
  if (!selection) return;//If no card or stack is selected to move, exit the function.

  const destPile = tableau[destPileIdx];
  const movingCards = selection.cards;
  const topDest = destPile[destPile.length - 1];

  // Empty pile: only King allowed
  if (destPile.length === 0 && movingCards[0].value === 13) {
    tableau[destPileIdx] = movingCards;
    if (selection.from === "tableau") {
      tableau[selection.pileIdx] = tableau[selection.pileIdx].slice(0, selection.cardIdx);
      flipTop(selection.pileIdx);
    } else if (selection.from === "waste") waste.shift();
    updateScore(5);
  } else if (destPile.length > 0) {
    const movingCard = movingCards[0];
    if (topDest.faceUp && topDest.value === movingCard.value + 1 && isOppositeColor(topDest.suit, movingCard.suit)) {
      tableau[destPileIdx] = destPile.concat(movingCards);
      if (selection.from === "tableau") {
        tableau[selection.pileIdx] = tableau[selection.pileIdx].slice(0, selection.cardIdx);
        flipTop(selection.pileIdx);
      } else if (selection.from === "waste") waste.shift();
      updateScore(5);
    }
  }

  selection = null;
  render();
}



function dropOnFoundation(e, suit) {
  saveState();//saves the current state of the game
  if (!selection || selection.cards.length !== 1) return; // only single card allowed
  const card = selection.cards[0];//the card being dragged.
  const fPile = foundations[suit];//the target foundation pile

  // Must match suit
  if (card.suit !== suit) return;

  // Must be Ace if empty, otherwise next higher value
  if ((fPile.length === 0 && card.value === 1) ||
      (fPile.length > 0 && fPile[fPile.length-1].value === card.value - 1)) {
    
    foundations[suit].push(card);//Add the card to the end (top) of the correct foundation pile

    // remove from source
    if (selection.from === "tableau") {
      tableau[selection.pileIdx] = tableau[selection.pileIdx].slice(0, selection.cardIdx);
      flipTop(selection.pileIdx);
    } else if (selection.from === "waste") {
      waste.shift();
      updateScore(10);  
    }

    selection = null; //clears the memory of dragging
    render();//refreshes the entire game board,Shows cards in their new positions.
  }
}


function flipTop(pileIdx) {
  const pile = tableau[pileIdx];
  if (pile.length && !pile[pile.length-1].faceUp) pile[pile.length-1].faceUp = true;
}

//Cards must alternate colors when stacking.
function isOppositeColor(suitA, suitB) {
  const red = ["hearts","diamonds"];
  return (red.includes(suitA) && !red.includes(suitB)) || (!red.includes(suitA) && red.includes(suitB));
}


function checkWin() {
  const total = SUITS.reduce((sum,s) => sum + foundations[s].length,0);
  //foundations[s].length gives the number of cards in that suit’s foundation pile ; reduce- sums all foundation pile lengths into total.
  if (total === 52) {
    // Show overlay
      document.getElementById("final-score").innerText = score;
    document.getElementById("final-time").innerText = formatTime(timer);
    document.getElementById("win-overlay").classList.remove("hidden"); //foundations[s].length gives the number of cards in that suit’s foundation pile.

  }
}



document.getElementById("hint").addEventListener("click", showHint);

function showHint() {
  clearHints();

  // 1. Waste → Foundation
  if (waste.length > 0) {
    const card = waste[0];
    const fPile = foundations[card.suit];
    if ((fPile.length === 0 && card.value === 1) ||
        (fPile.length > 0 && fPile[fPile.length-1].value === card.value-1)) {
      highlightCard(card);
      highlightFoundation(card.suit);
      return;
    }
  }

  // 2. Waste → Tableau
  if (waste.length > 0) {
    const card = waste[0];
    for (let i = 0; i < tableau.length; i++) {
      const pile = tableau[i];
      const top = pile[pile.length - 1];
      if ((pile.length === 0 && card.value === 13) ||
          (top && top.faceUp && top.value === card.value + 1 && isOppositeColor(top.suit, card.suit))) {
        highlightCard(card);
        highlightTableau(i);
        return;
      }
    }
  }

  // 3. Tableau → Foundation
  for (let i = 0; i < tableau.length; i++) {
    const pile = tableau[i];
    if (pile.length === 0) continue;
    const card = pile[pile.length - 1];
    if (!card.faceUp) continue;
    const fPile = foundations[card.suit];
    if ((fPile.length === 0 && card.value === 1) ||
        (fPile.length > 0 && fPile[fPile.length-1].value === card.value-1)) {
      highlightCard(card);
      highlightFoundation(card.suit);
      return;
    }
  }

  // 4. Tableau → Tableau
  for (let i = 0; i < tableau.length; i++) {
    const pile = tableau[i];
    for (let j = 0; j < pile.length; j++) {
      const card = pile[j];
      if (!card.faceUp) continue;
      for (let k = 0; k < tableau.length; k++) {
        if (i === k) continue;
        const destPile = tableau[k];
        const top = destPile[destPile.length - 1];
        if ((destPile.length === 0 && card.value === 13) ||
            (top && top.faceUp && top.value === card.value + 1 && isOppositeColor(top.suit, card.suit))) {
          highlightCard(card);
          highlightTableau(k);
          updateScore(-2)
          return;
        }
      }
    }
  }

  alert("No moves available!");
}

// --- Helpers ---
function highlightCard(card) {
  const allDivs = document.querySelectorAll(".card");
  allDivs.forEach(div => {
    if (div.innerText.includes(card.rank + symbol(card.suit))) {
      div.classList.add("hint");
    }
  });
}

function highlightFoundation(suit) {
  const fDiv = document.getElementById("foundation-" + suit);
  if (fDiv) fDiv.classList.add("hint-target");
}

function highlightTableau(idx) {
  const tDiv = document.querySelectorAll("#tableau .pile")[idx];
  if (tDiv) tDiv.classList.add("hint-target");
}

function clearHints() {
  document.querySelectorAll(".card").forEach(div => div.classList.remove("hint"));
  document.querySelectorAll(".pile").forEach(div => div.classList.remove("hint-target"));
}


document.getElementById("stock").addEventListener("click", drawFromStock);
document.getElementById("new-game").addEventListener("click", newGame);

document.getElementById("undo").addEventListener("click", undoMove);

document.getElementById("play-again").addEventListener("click", () => {
  document.getElementById("win-overlay").classList.add("hidden"); // hide overlay
  newGame(); // start a fresh game
});

