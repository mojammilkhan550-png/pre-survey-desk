
const participantSelect = document.getElementById("participant");
const fillButton = document.getElementById("fill");
const statusText = document.getElementById("status");

// Load saved participants
chrome.storage.local.get(["participants"], (result) => {
  const participants = result.participants || [];

  participants.forEach((person, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = person.name || `Participant ${index + 1}`;
    participantSelect.appendChild(option);
  });
});

fillButton.addEventListener("click", async () => {
  const index = participantSelect.value;

  if (index === "") {
    statusText.textContent = "Please select a participant.";
    return;
  }

  const result = await chrome.storage.local.get(["participants"]);
  const person = result.participants[index];

  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!tab || !tab.url?.startsWith("https://docs.google.com/forms/")) {
    statusText.textContent = "Please open a Google Form first.";
    return;
  }

  chrome.tabs.sendMessage(tab.id, {
    action: "FILL_FORM",
    participant: person
  }, () => {
    if (chrome.runtime.lastError) {
      statusText.textContent = "Please reload the Google Form.";
    } else {
      statusText.textContent = "Autofill request sent.";
    }
  });
});
